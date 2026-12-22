import { randomBytes, createHash } from 'node:crypto';
import { DomainError, freshness, digitalTwin, preferences } from '../domain/journeys.mjs';
import { protectChatInput } from '../domain/conversationPlanner.mjs';
import { createConversation, listConversations, workspaceSnapshot } from '../domain/tripWorkspace.mjs';
import { submitConversationExecution } from '../domain/conversationExecution.mjs';
import { enqueueJob } from '../jobs.mjs';
import { isNotificationAllowed, isQuietHour, notificationContent } from '../domain/notificationPolicy.mjs';
import { boundedText, composeWorkspace, conversationLink, resultLabel } from './composer.mjs';
import { journeyGuidance } from './guidance.mjs';
import { nextCommuteDeparture } from '../domain/commutes.mjs';
import { interpretRules } from '../domain/workspaceInterpreter.mjs';

const DAY=86400000,hash=v=>createHash('sha256').update(v).digest('hex');
const terminal=e=>['completed','failed','cancelled'].includes(e?.state);
const phoneValid=v=>/^\+[1-9]\d{7,14}$/.test(v??'');
const update=(store,row,patch)=>store.messagingPut(row.kind,{...row,...patch},{id:row.id,expectedVersion:row.version,expiresAt:row.expiresAt});
function bindingFor(store,userId) {return store.messagingFind('binding',{userId});}
function usable(binding) {return binding && binding.consent && binding.verifiedUntil>Date.now();}
export function assertSmsActive(store,execution) {
  const binding=store.messagingGet(execution.bindingId);
  if(!usable(binding) || binding.generation!==execution.generation || binding.conversationId!==execution.conversationId)throw new DomainError('Texting context changed. Open Wayline to relink or choose your conversation.',403,'SMS_CONTEXT_CHANGED');
}
export function bindingView(store,userId,config) {
  const b=bindingFor(store,userId);
  return {enabled:config.enabled,number:config.enabled?config.number:null,binding:b?{id:b.id,version:b.version,phone:'***'+b.phone.slice(-4),consent:b.consent,verifiedUntil:b.verifiedUntil,conversationId:b.conversationId,alerts:b.alerts,details:b.details,journeyIds:b.journeyIds??null,majorOnly:b.majorOnly??false}:null,deliveries:store.messagingList(userId,'outbound').slice(-10).reverse().map(o=>({id:o.id,status:o.status,createdAt:o.createdAt,expiresAt:o.sendExpiresAt??o.expiresAt}))};
}
function requireAccount(store,userId) {if(!store.user(userId)?.registered)throw new DomainError('Sign in to a registered account to link texting.',403);}
function mutation(store,userId,b,key,action,fn) {
  requireAccount(store,userId);
  if(typeof key!=='string'||!key||key.length>100)throw new DomainError('An idempotency key is required.');
  const uniqueKey='mutation:'+userId+':'+key,requestHash=hash(JSON.stringify([action,b]));
  return store.transaction(()=>{
    const previous=store.messagingFind('mutation',{uniqueKey});
    if(previous){if(previous.requestHash!==requestHash)throw new DomainError('Idempotency key already used for a different request.',409);return previous.result;}
    const binding=bindingFor(store,userId);
    if(!Number.isInteger(b.version)||b.version!==(binding?.version??0))throw new DomainError('Messaging state changed. Refresh and retry.',409,'VERSION_CONFLICT');
    const result=fn(binding);
    store.messagingPut('mutation',{requestHash,result},{userId,uniqueKey});return result;
  });
}
export function createLinkChallenge(store,userId,body,key,config) {
  if(!config.enabled)throw new DomainError('SMS is not configured.',503);
  const token=randomBytes(24).toString('base64url');
  // The token is returned only once. Idempotent retries do not issue new authority
  // or persist a recoverable copy of the token.
  const result=mutation(store,userId,body,key,'link',binding=>{
    const challenge=store.messagingPut('challenge',{tokenHash:hash(token),bindingVersion:binding?.version??0},{userId,uniqueKey:'challenge:'+hash(token),expiresAt:Date.now()+600000});
    return {id:challenge.id,expiresAt:challenge.expiresAt,number:config.number};
  });
  const challenge=store.messagingGet(result.id);
  return {...result,token:challenge?.tokenHash===hash(token)?token:null};
}
export function revokeBindingCapabilities(store,binding) {
  for(const row of store.messagingList(binding.userId)) {
    if(['tracking','location-request'].includes(row.kind) && row.bindingId===binding.id)store.messagingRemove(row.id);
    if(row.kind==='outbound' && row.bindingId===binding.id && ['pending','sending'].includes(row.status))update(store,row,{status:row.status==='sending'?'unknown':'cancelled'});
  }
}
export function changeBinding(store,userId,body,key,config,remove=false) {
  return mutation(store,userId,body,key,remove?'unlink':'settings',binding=>{
    if(!binding)throw new DomainError('Link a phone first.',404);
    revokeBindingCapabilities(store,binding);
    if(remove){store.messagingRemove(binding.id);return bindingView(store,userId,config);}
    if(body.conversationId!==undefined&&body.conversationId!==null)store.get(userId,body.conversationId,'conversation');
    if(body.alerts===true&&!usable(binding))throw new DomainError('Text START and reverify your phone before enabling journey alerts.');
    for(const name of ['alerts','details','majorOnly'])if(body[name]!==undefined&&typeof body[name]!=='boolean')throw new DomainError('Invalid messaging preference.');
    if(body.journeyIds!==undefined&&body.journeyIds!==null){
      if(!Array.isArray(body.journeyIds)||body.journeyIds.length>100||new Set(body.journeyIds).size!==body.journeyIds.length)throw new DomainError('Choose distinct journeys to monitor.');
      for(const id of body.journeyIds)store.get(userId,id,'journey');
    }
    update(store,binding,{...Object.fromEntries(['conversationId','alerts','details','journeyIds','majorOnly'].filter(k=>body[k]!==undefined).map(k=>[k,body[k]])),generation:binding.generation+1,lastReference:null});
    return bindingView(store,userId,config);
  });
}
function queueReply(store,input,text,config,{reference=null,alertId=null,expiresAt=Date.now()+15*60000}={}) {
  const uniqueKey='reply:'+input.id;
  const old=store.messagingFind('outbound',{uniqueKey});if(old)return old;
  const row=store.messagingPut('outbound',{phone:input.phone,bindingId:input.bindingId??null,generation:input.generation??null,conversationId:input.conversationId??null,compliance:['[STOP]','[START]','[HELP]'].includes(input.input),text:boundedText(text,config.origin+'/#profile'),reference,alertId,status:'pending',sendExpiresAt:expiresAt}, {userId:input.userId,phoneHash:input.phoneHash,uniqueKey});
  enqueueJob(store,'sms-deliver',{messageId:row.id},{userId:row.userId,id:'sms-deliver:'+row.id,maxAttempts:3});return row;
}
function linkPhone(store,token,phone,phoneHash) {
  const challenge=store.messagingFind('challenge',{uniqueKey:'challenge:'+hash(token)});
  if(!challenge||!store.user(challenge.userId)?.registered)return 'This link request is unavailable. Open Wayline to request another.';
  const current=bindingFor(store,challenge.userId),other=store.messagingFind('binding',{phoneHash});
  if(other&&other.userId!==challenge.userId)return 'This number cannot be linked. Review your texting settings in Wayline.';
  if((current?.version??0)!==challenge.bindingVersion)return 'Your texting settings changed. Request a new link in Wayline.';
  if(current){revokeBindingCapabilities(store,current);store.messagingRemove(current.id);}
  const consent=store.messagingFind('consent',{phoneHash});
  if(consent&&!consent.userId)store.messagingAdopt(consent.id,challenge.userId);
  // Account settings survive proof expiry so the app can show reverification.
  store.messagingPut('binding',{phone,consent:consent?.allowed!==false,verifiedUntil:Date.now()+30*DAY,conversationId:current?.conversationId??null,generation:(current?.generation??0)+1,alerts:false,details:false,journeyIds:[],majorOnly:false,referenceNumber:current?.referenceNumber??0,lastReference:null},{userId:challenge.userId,phoneHash,expiresAt:Number.MAX_SAFE_INTEGER});
  store.messagingRemove(challenge.id);
  return 'Phone linked. Choose Continue by text on a Wayline conversation, or text NEW for a new trip. Journey alerts are off. Reply STOP to opt out.';
}
function consentCommand(store,phoneHash,command,binding) {
  if(command==='HELP')return 'Wayline: Boston trips. NEW; TRIPS; NAME Work trip; RESUME Work trip; USUAL Work tomorrow by 9am; NEXT; STATUS; MISSED; HERE; MAP; MORE; DETAILS A1; COMPARE A1 A3; UNDO. Tickets and purchases open securely. STOP opts out; START enables replies only. Messages/data rates may apply.';
  const old=store.messagingFind('consent',{phoneHash});
  if(old)update(store,old,{allowed:command==='START'});
  else store.messagingPut('consent',{allowed:command==='START'},{userId:binding?.userId??null,phoneHash,uniqueKey:'consent:'+phoneHash,expiresAt:Number.MAX_SAFE_INTEGER});
  if(binding){revokeBindingCapabilities(store,binding);update(store,binding,{consent:command==='START',alerts:false,generation:binding.generation+1,lastReference:null});}
  return command==='STOP'?'Wayline texts stopped. Reply START to opt back in.':'Wayline replies enabled. Journey alerts are still off; enable them in Wayline.';
}
export function receiveInbound(store,params,config) {
  if(params.To!==config.number || !phoneValid(params.From) || !/^SM[\da-f]{32}$/i.test(params.MessageSid??'') || typeof params.Body!=='string')throw new DomainError('Invalid inbound message.');
  const uniqueKey='inbound:'+params.AccountSid+':'+params.MessageSid,phoneHash=store.messagingHash(params.From);
  return store.transaction(()=>{
    const duplicate=store.messagingFind('inbound',{uniqueKey});if(duplicate)return duplicate;
    const binding=store.messagingFind('binding',{phoneHash}),raw=params.Body.trim();
    const opt=params.OptOutType;
    const command=['STOP','START','HELP'].includes(opt)?opt:/^(?:STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT)$/i.test(raw)?'STOP':/^(?:START|UNSTOP)$/i.test(raw)?'START':/^(?:HELP|INFO)$/i.test(raw)?'HELP':null;
    const link=raw.match(/^LINK ([\w-]{32})$/);
    let input=raw,error=null;
    if(command||link)input='['+(command??'LINK')+']';
    else {try{protectChatInput(input);}catch{input='[protected input removed]';error='Use the authenticated Wayline app for personal, account or payment details.';}}
    if(Number(params.NumMedia??0)>0){input='[media omitted]';error='Media is not supported in the SMS pilot. Use the authenticated app to import documents.';}
    let draftVersion=null;
    if(binding?.conversationId){try{draftVersion=workspaceSnapshot(store,binding.userId,binding.conversationId).draft.version;}catch{ /* Expired conversation is clarified asynchronously. */ }}
    const row=store.messagingPut('inbound',{phone:params.From,bindingId:binding?.id??null,generation:binding?.generation??null,conversationId:binding?.conversationId??null,expectedDraftVersion:draftVersion,input,error,state:'queued'},{userId:binding?.userId??null,phoneHash,uniqueKey});
    if(command){const reply=consentCommand(store,phoneHash,command,binding);if(!opt)queueReply(store,{...row,bindingId:null},reply,config);return update(store,row,{state:'completed'});}
    if(link){const reply=linkPhone(store,link[1],params.From,phoneHash);const linked=store.messagingFind('binding',{phoneHash});const adopted=linked?store.messagingAdopt(row.id,linked.userId):row;queueReply(store,{...adopted,bindingId:null},reply,config);return update(store,adopted,{state:'completed'});}
    // Suppressed senders produce no model work or reply.
    if(binding?.consent===false || store.messagingFind('consent',{phoneHash})?.allowed===false)return update(store,row,{state:'suppressed'});
    enqueueJob(store,'sms-inbound',{messageId:row.id},{userId:row.userId,id:'sms-inbound:'+row.id,maxAttempts:20});return row;
  });
}

// "USUAL Work tomorrow by 9am" or "Usual trip to work tomorrow, arriving by nine".
// Only routes the traveler explicitly saved (commutes, then shortcuts) are reused.
const timeWord='tomorrow|today|tonight|this|next|on|at|by|before|after|arriv\\w*|leav\\w*|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|afternoon|evening';
function usualRequest(input) {
  const m=input.trim().match(/^(?:(?:(?:my|the)\s+)?usual\s+(?:trip|commute|journey|route)|my\s+commute|usual)\b(.*)$/i);
  if(!m)return null;
  const rest=m[1].trim(),target=rest.match(new RegExp('^(?:to\\s+)?(.*?)(?=\\s*[,.]|\\s+(?:'+timeWord+')\\b|$)','i'));
  const name=/^(?:tomorrow|today|tonight|this|next|on|at|by|before|after|arriv\w*|leav\w*)$/i.test(target[1].split(/\s+/)[0])?'':target[1].trim();
  return {name,when:(name?rest.slice(target[0].length):rest).replace(/^\s*[,.]?\s*/,'')};
}
function savedRoute(store,userId,name) {
  const routes=[...store.list(userId,'commute').filter(c=>c.enabled!==false).map(r=>({...r,kind:'commute'})),...store.list(userId,'favorite').map(r=>({...r,kind:'favorite'}))];
  const key=name.toLowerCase();
  if(!key){const commutes=routes.filter(r=>r.kind==='commute');return commutes.length===1?{route:commutes[0]}:{choices:routes};}
  const exact=routes.filter(r=>r.name.toLowerCase()===key);
  const partial=exact.length?exact:routes.filter(r=>new RegExp('\\b'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(r.name));
  return partial.length===1?{route:partial[0]}:{choices:partial.length?partial:routes};
}
const numberWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,noon:12};
function usualTiming(when,route,draft,now=Date.now()) {
  let text=when.replace(/\barriv(?:e|ing|al)\s+(?:by|before)\b/gi,'arrive by').replace(/\bleav(?:e|ing)\s+(?:at|after)\b/gi,'at')
    .replace(/\b(?:by|before|at|after)\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon)\b/gi,m=>m.replace(/\w+$/,w=>numberWords[w.toLowerCase()]));
  let assumed=null,missing=false;
  text=text.replace(/\b(by|before|at|after)\s+(\d{1,2})(:\d{2})?(?![\d:]|\s*[ap]\.?m\b)/gi,(all,word,h,m='')=>{
    if(Number(h)>12||Number(h)===0)return all;
    // A commute's saved clock time decides the half of the day; a shortcut has none.
    if(!route.time){missing=true;return all;}
    const meridiem=Number(route.time.slice(0,2))<12?'am':'pm';assumed=h+m+' '+meridiem;return `${word} ${h}${m} ${meridiem}`;
  });
  if(missing)return {error:'Add am or pm to the time, for example USUAL '+route.name+' tomorrow by 9am.'};
  const zone=route.timezone??draft.constraints.timezone;
  const explicit=new RegExp('\\b(?:at|by|before|after)\\s+\\d|\\b(?:morning|afternoon|evening)\\b','i').test(text);
  if(!explicit&&route.time){
    const day=/\b(?:tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(text);
    if(!day){const next=nextCommuteDeparture(route,now);if(next)return {departure:next,deadline:null,assumed:null};}
    text+=' at '+route.time;
  }
  if(!text.trim())return {departure:new Date(now+60000).toISOString(),deadline:null,assumed:null};
  let command;
  try{command=interpretRules(text,{...draft,constraints:{...draft.constraints,timezone:zone,departure:new Date(now+60000).toISOString()}},now);}catch(error){return {error:error.message};}
  const patch=command.patch??{};
  if(!patch.departure&&!patch.deadline)return {error:'I could not read that time. Try USUAL '+route.name+' tomorrow by 9am.'};
  // "Arrive by 9" alone would otherwise search from midnight; a commute leaves near its arrival.
  const deadlineOnly=patch.deadline&&!/\b(?:at|after|leave)\s+\d/i.test(text.replace(/\b(?:arrive\s+)?(?:by|before)\s+\d{1,2}(?::\d{2})?\s*[ap]m\b/gi,''));
  const departure=deadlineOnly?new Date(Math.max(now+60000,Date.parse(patch.deadline)-2*3600000)).toISOString():patch.departure??new Date(now+60000).toISOString();
  return {departure,deadline:patch.deadline??null,assumed};
}
const shortcuts={STATUS:'Check live trip status',BOARD:'Where do I board?',NEXT:'Check my next connection status',ALTERNATIVES:'Find alternatives for my disrupted journey',CHEAPER:'Compare the cheapest options',FASTER:'Compare the fastest options',DELAY:'Check live trip delays'};
const shortcutActions={STATUS:'trip_status',BOARD:'station_guidance',ALTERNATIVES:'prepare_recovery',CHEAPER:'compare_options',FASTER:'compare_options',DELAY:'trip_status'};
const protectedShortcuts={TICKET:'manage_tickets',REFUND:'refund_ticket',RECEIPT:'ticket_receipt',SHARE:'share_trip'};
export function processInbound(store,messageId,config) {
  let row=store.messagingGet(messageId);if(!row||row.state!=='queued')return;
  let binding=row.bindingId?store.messagingGet(row.bindingId):null;
  const complete=(text,reference=null)=>store.transaction(()=>{queueReply(store,row,text,config,{reference});update(store,row,{state:'completed'});});
  if(row.error)return complete(row.error+' '+(row.input==='[media omitted]'&&usable(binding)&&binding.conversationId?conversationLink(config.origin,binding.conversationId,'manage_tickets'):config.origin+'/#profile'));
  if(!usable(binding))return complete('Open Wayline and link or reverify your phone before requesting journey details. '+config.origin+'/#profile');
  if(binding.generation!==row.generation)return complete('Your texting context changed. Send a new message or select Continue by text in Wayline.');
  const head=store.messagingList(row.userId,'inbound').find(r=>r.bindingId===row.bindingId&&r.generation===row.generation&&['queued','executing'].includes(r.state));
  if(head&&head.id!==row.id)throw new Error('Previous SMS turn is pending.');
  if(binding.pendingInboundId && binding.pendingInboundId!==row.id) {
    const prior=store.messagingGet(binding.pendingInboundId);
    if(prior && !['completed','failed','suppressed'].includes(prior.state))throw new Error('Previous SMS turn is pending.');
  }
  const command=row.input.toUpperCase();
  if(/^(?:YES|CONFIRM|OK|OKAY)$/.test(command))return complete('Specify the exact current option label or action. A delayed yes does not select an itinerary or confirm a purchase.');
  if(command==='TRIPS')return complete(listConversations(store,row.userId).slice(0,5).map(c=>c.title).join('\n')+'\nText RESUME followed by the exact trip name, or NEW. '+config.origin+'/#assistant');
  const resume=row.input.match(/^RESUME\s+(.+)$/i)??row.input.match(/^show my (.+\btrip)$/i);
  if(resume){
    const normalize=s=>s.toLowerCase().replace(/^my\s+/,'').trim();
    const matches=listConversations(store,row.userId).filter(c=>normalize(c.title)===normalize(resume[1]));
    if(matches.length!==1)return complete('That name does not identify one available trip. Text TRIPS and use an exact name, or choose Continue by text in Wayline.');
    const chosen=workspaceSnapshot(store,row.userId,matches[0].id);
    if(chosen.execution&&!terminal(chosen.execution))throw new Error('Conversation turn is pending.');
    return store.transaction(()=>{
      revokeBindingCapabilities(store,binding);
      binding=update(store,binding,{conversationId:chosen.conversation.id,generation:binding.generation+1,lastReference:null,pendingInboundId:null});
      row=update(store,row,{conversationId:chosen.conversation.id,generation:binding.generation});
      complete('Resumed '+chosen.conversation.title+'. Your existing requirements are retained. '+conversationLink(config.origin,chosen.conversation.id));
    });
  }
  if(command==='NEW') {
    store.transaction(()=>{
      const c=createConversation(store,row.userId);
      binding=update(store,binding,{conversationId:c.conversation.id,generation:binding.generation+1,lastReference:null,pendingInboundId:null,recoveryIntake:null});
      row=update(store,row,{conversationId:c.conversation.id,generation:binding.generation});
      complete('New trip started. Text your Boston origin, destination and travel time.');
    });return;
  }
  const usual=usualRequest(row.input);
  if(usual){
    const {route,choices}=savedRoute(store,row.userId,usual.name);
    if(!route)return complete(choices.length?'Which saved route? '+choices.slice(0,5).map(r=>r.name).join('; ')+'. Text USUAL followed by its exact name.':'Save a commute or route shortcut in Wayline first; texting reuses only routes you saved. '+config.origin+'/#commute');
    const zone=route.timezone??preferences(store.user(row.userId).preferences).timezone??'America/New_York';
    const title=(route.name+' '+new Intl.DateTimeFormat('en-CA',{timeZone:zone,month:'2-digit',day:'2-digit'}).format(new Date())).slice(0,80);
    const existing=listConversations(store,row.userId).find(c=>c.title===title);
    let target=existing?workspaceSnapshot(store,row.userId,existing.id):null;
    if(target?.execution&&!terminal(target.execution))throw new Error('Conversation turn is pending.');
    const timing=usualTiming(usual.when,route,target?.draft??{constraints:{timezone:zone,mode:route.mode,travelers:1,preferences:preferences(store.user(row.userId).preferences)}});
    if(timing.error)return complete(timing.error);
    const provider=route.mode==='provider';
    const patch={mode:provider?'provider':'sample',from:provider?route.fromPlace:route.from,to:provider?route.toPlace:route.to,departure:timing.departure,deadline:timing.deadline};
    const endpoints=provider?`${route.fromPlace?.name??route.from} to ${route.toPlace?.name??route.to}`:`${route.from} to ${route.to}`;
    const note=`Using your saved ${route.kind==='commute'?'commute':'route'} ${route.name}: ${endpoints}${timing.assumed?'; assumed '+timing.assumed:''}.`;
    store.transaction(()=>{
      if(!target){
        const created=createConversation(store,row.userId),c=created.conversation;
        store.put(row.userId,'conversation',{...c,title,named:true},{id:c.id,expectedVersion:c.version});
        target=workspaceSnapshot(store,row.userId,c.id);
      }
      revokeBindingCapabilities(store,binding);
      binding=update(store,binding,{conversationId:target.conversation.id,generation:binding.generation+1,lastReference:null,recoveryIntake:null});
      const e=submitConversationExecution(store,row.userId,target.conversation.id,{input:row.input,clientTurnId:row.id,expectedVersion:target.draft.version},{channel:'sms',bindingId:binding.id,generation:binding.generation,trustedCommand:{op:'search_options',patch}});
      row=update(store,row,{state:'executing',conversationId:target.conversation.id,generation:binding.generation,executionId:e.id,note});
      binding=update(store,binding,{pendingInboundId:row.id});
      enqueueJob(store,'sms-finish',{messageId:row.id},{userId:row.userId,id:'sms-finish:'+row.id,maxAttempts:20});
    });
    return;
  }
  if(!binding.conversationId)return complete('Choose Continue by text on a Wayline conversation, or text NEW to start a new trip.');
  let snapshot;try{snapshot=workspaceSnapshot(store,row.userId,binding.conversationId);}catch{return complete('This conversation expired. Select a conversation in Wayline or text NEW.');}
  if(snapshot.execution&&!terminal(snapshot.execution))throw new Error('Conversation turn is pending.');
  if(row.expectedDraftVersion!==null && row.expectedDraftVersion!==snapshot.draft.version && !(snapshot.messages.at(-1)?.channel==='sms' && snapshot.execution?.bindingId===binding.id && snapshot.execution?.generation===binding.generation))return complete('Your app conversation changed after this text arrived. Review it and send a new message.');
  if(/^(?:change|replace|save|watch) (?:it|that)\b/i.test(row.input)&&listConversations(store,row.userId).length>1)return complete('Which trip do you mean? Current texting conversation: '+snapshot.conversation.title+'. Text RESUME followed by its exact trip name, then specify the change.');
  const name=row.input.match(/^(?:NAME\s+|save this as (?:my )?)(.{1,80})$/i);
  if(name){
    const title=name[1].trim();if(!title)return complete('Enter a trip name after NAME.');
    if(listConversations(store,row.userId).some(c=>c.id!==snapshot.conversation.id&&c.title.toLowerCase()===title.toLowerCase()))return complete('You already have a conversation with that name. Choose another name.');
    return store.transaction(()=>{
      store.put(row.userId,'conversation',{...snapshot.conversation,title,named:true},{id:snapshot.conversation.id,expectedVersion:snapshot.conversation.version});
      complete('Named this conversation '+title+'. Text RESUME '+title+' later. History retention still applies. To save or change a journey, confirm in Wayline: '+conversationLink(config.origin,snapshot.conversation.id));
    });
  }
  if(/^(?:watch|monitor) (?:this|my|the) (?:trip|journey|connections)/i.test(row.input))return complete('Choose this journey and opt in to proactive texts in Profile notifications: '+conversationLink(config.origin,binding.conversationId,'manage_notifications')+'. Reply START only enables replies.');
  if(command==='NEXT'||/what(?:'s| is| do i do) next|make it|make (?:my|the|this) connection/i.test(row.input))return complete(journeyGuidance(snapshot.journey??snapshot.draft.selected?.journey,row.input,store.user(row.userId).preferences));
  const missed=command==='MISSED'||/\bi missed (?:it|my|the|this)/i.test(row.input);
  const here=/^(?:AT\s+)?HERE$/i.test(row.input.trim());
  const reached=!here&&(binding.recoveryIntake||missed)?row.input.match(/(?:^AT\s+|\bi(?:'m| am) at\s+)(.+?)(?=\s+(?:max(?:imum)?|under|no more than)\b|\s*\$|[.!?]|$)/i):null;
  const cap=row.input.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  let recoveryCommand=null;
  if(here){
    const intake=binding.recoveryIntake;
    if(!intake?.point||intake.expiresAt<=Date.now()||intake.draftVersion!==snapshot.draft.version||snapshot.draft.constraints.mode==='flights')return complete('No current shared location is waiting. Text MISSED for a new location link, or reply AT with your station or address.');
    recoveryCommand={op:'prepare_recovery',reachedPlace:'coordinate:'+intake.point.lat.toFixed(5)+','+intake.point.lon.toFixed(5),...(intake.maxExtraCents!==undefined?{maxExtraCents:intake.maxExtraCents}:{})};
  }
  if(reached&&snapshot.draft.constraints.mode!=='flights'){
    const intake=binding.recoveryIntake;
    if(!missed&&(!intake||intake.expiresAt<=Date.now()||intake.draftVersion!==snapshot.draft.version))return complete('That recovery request expired or your draft changed. Text MISSED again and confirm your reached station.');
    const maxExtraCents=cap?Math.round(Number(cap[1])*100):intake?.maxExtraCents;
    if(maxExtraCents!==undefined&&maxExtraCents>100000)return complete('The recovery extra-cash limit must be at most USD 1,000.');
    recoveryCommand={op:'prepare_recovery',reachedPlace:reached[1].trim(),...(maxExtraCents!==undefined?{maxExtraCents}:{})};
  }
  if(missed&&!recoveryCommand){
    if(!snapshot.journey||snapshot.draft.constraints.mode==='flights')return complete('Link the affected saved journey, or review your supplier booking securely: '+conversationLink(config.origin,binding.conversationId,'prepare_recovery')+'. Confirm your reached station or airport; existing tickets remain unchanged.');
    return store.transaction(()=>{
      const expiresAt=Date.now()+600000,token=randomBytes(32).toString('base64url');
      update(store,binding,{recoveryIntake:{draftVersion:snapshot.draft.version,maxExtraCents:cap?Math.round(Number(cap[1])*100):undefined,expiresAt}});
      // One-time, ten-minute capability. The page asks the browser's own location permission.
      store.messagingPut('location-request',{bindingId:binding.id,generation:binding.generation,conversationId:binding.conversationId,draftVersion:snapshot.draft.version,tokenHash:hash(token)},{userId:row.userId,uniqueKey:'location:'+hash(token),expiresAt});
      complete('Where are you now? Reply AT with your station or address and budget, e.g. AT South Station max $30 extra, or share your location once, then reply HERE: '+config.origin+'/#text-location?token='+token+' SMS alone provides no GPS. Tickets stay unchanged; no seats are held.');
    });
  }
  if(protectedShortcuts[command])return complete('Continue securely: '+conversationLink(config.origin,binding.conversationId,protectedShortcuts[command]));
  if(command==='MAP') {
    if(!snapshot.journey)return complete('Save and link a journey in Wayline before requesting a tracking map.');
    return store.transaction(()=>{
      const token=randomBytes(32).toString('base64url');
      store.messagingPut('tracking',{bindingId:binding.id,generation:binding.generation,journeyId:snapshot.journey.id,tokenHash:hash(token)},{userId:row.userId,uniqueKey:'tracking:'+hash(token),expiresAt:Date.now()+900000});
      complete('Track your journey (expires in 15 minutes): '+config.origin+'/#text-map?token='+token);
    });
  }
  if(/when (?:should|do) i leave|^LEAVE$/i.test(row.input)&&snapshot.journey) {
    const twin=digitalTwin(snapshot.journey,{preferences:store.user(row.userId).preferences});
    return complete('Recorded leave time: '+new Date(twin.leave.leaveAt).toISOString()+'. Walk '+twin.leave.walkMinutes+' min; allow '+twin.leave.boardingBuffer+' min for boarding. Check current operator data.');
  }
  let input=shortcuts[command]??row.input,visibleSetId,trustedCommand=recoveryCommand??(shortcutActions[command]?{op:shortcutActions[command]}:null);
  if(command==='MORE'){
    const ref=binding.lastReference,set=snapshot.sets.find(s=>s.id===ref?.setId);
    if(!ref||!set||ref.expiresAt<=Date.now()||ref.draftVersion!==snapshot.draft.version)return complete('Those results changed or expired. Request current options.');
    const offset=Math.max(...(ref.positions??ref.optionIds.map((id)=>set.options.findIndex(o=>o.id===id)+1)));
    if(offset>=set.options.length)return complete('No additional options in this result set. '+conversationLink(config.origin,binding.conversationId));
    const composed=composeWorkspace({...snapshot,messages:[{setIds:[set.id]}]},config.origin,{label:ref.label??'A',offset});
    return complete(composed.text,composed.reference);
  }
  let references=[...row.input.toUpperCase().matchAll(/\b([A-Z]+)([1-9]\d*)\b/g)];
  const referenceAction=row.input.match(/^(choose|select|pick|use|details|compare)\b/i)?.[1]?.toLowerCase()??(/^[A-Z]+[1-9]\d*$/i.test(row.input)?'choose':null);
  if(!references.length&&['details','compare'].includes(referenceAction)&&binding.lastReference){
    references=[...row.input.toUpperCase().matchAll(/\b([ABC])\b/g)].map(m=>[m[0],binding.lastReference.label??'A',String(binding.lastReference.positions?.[m[1].charCodeAt(0)-65]??m[1].charCodeAt(0)-64)]);
  }
  if(references.length&&referenceAction){
    const sent=store.messagingList(row.userId,'outbound').filter(o=>o.bindingId===binding.id&&o.phoneHash===binding.phoneHash&&o.conversationId===binding.conversationId&&['sent','delivered'].includes(o.status)&&o.reference);
    const chosen=references.map(m=>{const message=sent.findLast(o=>o.reference.label===m[1]&&o.reference.positions?.includes(Number(m[2])));return message?{ref:message.reference,position:Number(m[2])}:null;});
    if(chosen.some(c=>!c)||new Set(chosen.map(c=>c.ref.setId)).size!==1)return complete('Use labels from one result set actually sent to you. Request current options if a label is unavailable.');
    const ref=chosen[0].ref,set=snapshot.sets.find(s=>s.id===ref.setId);
    if(!set||chosen.some(c=>c.ref.expiresAt<=Date.now()||c.ref.draftVersion!==snapshot.draft.version)||ref.setId!==snapshot.draft.activeSetId)return complete('Those labeled options changed or expired. They refer to their original results; request refreshed options before choosing.');
    const op=referenceAction==='compare'?'compare_options':referenceAction==='details'?'explain_option':'select_option';
    if(op!=='compare_options'&&chosen.length!==1)return complete('Use one label for details or selection.');
    visibleSetId=ref.setId;trustedCommand={op,setId:ref.setId,optionIds:chosen.map(c=>c.ref.optionIds[c.ref.positions.indexOf(c.position)])};
  }else if(/^\d+$/.test(input)||/^(?:choose|select|option|pick|use)\s+\d+$/i.test(input)){
    const ref=binding.lastReference,position=Number(input.match(/\d+/)[0]);
    if(!ref||ref.expiresAt<=Date.now()||ref.draftVersion!==snapshot.draft.version||ref.setId!==snapshot.draft.activeSetId||!ref.optionIds[position-1])return complete('Those numbered options changed or expired. Request current options before choosing.');
    visibleSetId=ref.setId;trustedCommand={op:'select_option',setId:ref.setId,optionIds:[ref.optionIds[position-1]]};
  }
  if(command==='UNDO')trustedCommand={op:'undo_draft_edit'};
  if(command==='DETAILS')return complete('Text DETAILS followed by an option label actually sent to you, such as DETAILS A1.');
  store.transaction(()=>{
    const e=submitConversationExecution(store,row.userId,binding.conversationId,{input,clientTurnId:row.id,expectedVersion:snapshot.draft.version,visibleSetId},{channel:'sms',bindingId:binding.id,generation:binding.generation,trustedCommand});
    row=update(store,row,{state:'executing',conversationId:binding.conversationId,executionId:e.id});
    update(store,binding,{pendingInboundId:row.id,...(recoveryCommand?{recoveryIntake:null}:{})});
    enqueueJob(store,'sms-finish',{messageId:row.id},{userId:row.userId,id:'sms-finish:'+row.id,maxAttempts:20});
  });
}
export function finishInbound(store,messageId,config) {
  const row=store.messagingGet(messageId);if(!row||row.state!=='executing')return;
  const binding=store.messagingGet(row.bindingId);
  if(!usable(binding)||binding.generation!==row.generation){update(store,row,{state:'suppressed'});return;}
  let e;try{e=store.get(row.userId,row.executionId,'conversation-execution');}catch{update(store,row,{state:'failed'});return;}
  if(!terminal(e))throw new Error('SMS conversation is still running.');
  const snapshot=workspaceSnapshot(store,row.userId,row.conversationId);
  const setId=snapshot.messages.at(-1)?.setIds?.at(-1);
  const previous=setId?store.messagingList(row.userId,'outbound').findLast(o=>o.conversationId===row.conversationId&&o.reference?.setId===setId):null;
  let label=previous?.reference?.label;
  if(setId&&!label){const current=store.messagingGet(binding.id);const number=(current.referenceNumber??0)+1;update(store,current,{referenceNumber:number});label=resultLabel(number);}
  const composed=e.state==='completed'?composeWorkspace(snapshot,config.origin,{label,prefix:row.note}):{text:(e.error??'Planning stopped.')+' '+conversationLink(config.origin,row.conversationId,e.protectedPanel)};
  store.transaction(()=>{queueReply(store,row,composed.text,config,{reference:composed.reference});update(store,row,{state:'completed'});const current=store.messagingGet(binding.id);if(current.pendingInboundId===row.id)update(store,current,{pendingInboundId:null});});
}
function recordReference(store,row,status) {
  if(!row.reference||!['sent','delivered'].includes(status))return;
  const binding=store.messagingGet(row.bindingId);
  // Durable receipt order resolves equal-millisecond timestamps and late callbacks.
  const messages=store.messagingList(row.userId,'outbound'),last=messages.findIndex(m=>m.id===binding?.lastReference?.messageId);
  if(last>=0&&messages.findIndex(m=>m.id===row.id)<last)return;
  if(usable(binding)&&binding.generation===row.generation&&binding.conversationId===row.conversationId&&(binding.lastReference?.messageCreatedAt??0)<=row.createdAt)update(store,binding,{lastReference:{...row.reference,messageCreatedAt:row.createdAt,messageId:row.id}});
}
export async function deliverSms(store,messageId,adapter) {
  let row=store.messagingGet(messageId);if(!row)return;
  if(row.status==='sending'){update(store,row,{status:'unknown'});return;}
  if(row.status!=='pending')return;
  if((row.sendExpiresAt??row.expiresAt)<=Date.now()){update(store,row,{status:'cancelled'});return;}
  const optedOut=store.messagingFind('consent',{phoneHash:row.phoneHash})?.allowed===false;
  if(optedOut&&!row.compliance){update(store,row,{status:'cancelled'});return;}
  const binding=row.bindingId?store.messagingGet(row.bindingId):null;
  if(row.bindingId&&(!usable(binding)||binding.generation!==row.generation)){update(store,row,{status:'cancelled'});return;}
  if(row.alertId){
    let alert;try{alert=store.get(row.userId,row.alertId,'alert');}catch{update(store,row,{status:'cancelled'});return;}
    const p=preferences(store.user(row.userId)?.preferences);
    if(!smsAlertAllowed(store,alert,binding,p)){update(store,row,{status:'cancelled'});return;}
    row=update(store,row,{text:alertText(store,alert,binding,p,adapter.config)});
  }
  row=update(store,row,{status:'sending'});
  try{
    const sent=await adapter.send(row.phone,row.text,adapter.config.origin+'/api/messaging/webhooks/twilio/status?message='+encodeURIComponent(row.id));
    const current=store.messagingGet(row.id);if(!current)return;
    // A callback can arrive before the API response. Preserve its later state.
    if(current.status==='sending')row=update(store,current,{sid:sent.sid,status:sent.status??'queued'});
    else if(!current.sid)row=update(store,current,{sid:sent.sid});else row=current;
    recordReference(store,row,row.status);
  }catch(error){
    const current=store.messagingGet(row.id);if(!current)return;
    // Definitive 4xx rejection is different from an unknown network outcome.
    if(current.status==='sending')update(store,current,{status:error.status>=400&&error.status<500?'failed':'unknown',errorCode:error.code?String(error.code):null});
  }
}
export function receiveStatus(store,params,id,config) {
  const row=store.messagingGet(id);
  if(!row)return;
  if(params.To!==row.phone||params.From!==config.number||!/^SM[\da-f]{32}$/i.test(params.MessageSid??'')||(row.sid&&row.sid!==params.MessageSid))throw new DomainError('Invalid message callback.',403);
  const ranks={accepted:0,queued:0,sending:1,sent:2,delivered:3,undelivered:3,failed:3};
  const next=params.MessageStatus;
  if(!(next in ranks))return;
  if(['cancelled','delivered','failed','undelivered'].includes(row.status))return;
  if((ranks[next]??-1)<(ranks[row.status]??-1))return;
  const updated=update(store,row,{sid:params.MessageSid,status:next,errorCode:params.ErrorCode??null});recordReference(store,updated,next);
}
export function trackingView(store,token) {
  const row=store.messagingFind('tracking',{uniqueKey:'tracking:'+hash(token)}),binding=row&&store.messagingGet(row.bindingId);
  if(!row||!usable(binding)||binding.generation!==row.generation)throw new DomainError('Tracking link expired or was revoked.',404);
  const j=store.get(row.userId,row.journeyId,'journey');
  return {from:j.from,to:j.to,state:j.state,arrival:j.arrival,dataMode:j.dataMode,expiresAt:row.expiresAt,legs:j.legs.filter(l=>l.mode!=='walk').map(l=>{const t=freshness(l.tracking??{source:'schedule',observedAt:null});return {operator:l.operator,service:l.service,departure:l.departure,arrival:l.arrival,tracking:{source:t.source,label:t.label,observedAt:t.observedAt,ageSeconds:t.ageSeconds,position:t.source==='live-gps'?t.position:null}};})};
}
// Consumes a MISSED location link. The point waits on the recovery intake until the
// traveler texts HERE, so sharing alone never starts a search or changes a trip.
export function shareLocation(store,token,b) {
  const request=typeof token==='string'&&token.length<=100?store.messagingFind('location-request',{uniqueKey:'location:'+hash(token)}):null;
  const binding=request&&store.messagingGet(request.bindingId),intake=binding?.recoveryIntake;
  if(!request||!usable(binding)||binding.generation!==request.generation||binding.conversationId!==request.conversationId||!intake||intake.expiresAt<=Date.now()||intake.draftVersion!==request.draftVersion)throw new DomainError('This location link expired or was replaced. Text MISSED to Wayline for a new one.',404);
  const {lat,lon,accuracy}=b??{};
  if(![lat,lon,accuracy].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||accuracy<0)throw new DomainError('Your browser did not provide a usable location.');
  if(accuracy>1000)throw new DomainError('Your location is only accurate to about '+Math.round(accuracy)+' m. Text AT with your station or address instead.');
  if(lat<41||lat>43.5||lon<-73.6||lon>-69)throw new DomainError('This location is outside the Boston / MBTA region. Text AT with your station or address instead.');
  return store.transaction(()=>{
    update(store,binding,{recoveryIntake:{...intake,point:{lat,lon,accuracy:Math.round(accuracy),observedAt:Date.now()}}});
    store.messagingRemove(request.id);
    return {received:true,accuracyMeters:Math.round(accuracy),expiresAt:intake.expiresAt};
  });
}
export function actionableAlert(alert) {
  const observed=Date.parse(alert.observedAt),fresh=Number.isFinite(observed)&&Date.now()-observed<=15*60000&&observed<=Date.now()+30000;
  return ['connection','leave','accessibility'].includes(alert.kind)||alert.kind==='supplier-status'&&fresh&&(/cancelled|canceled/i.test(alert.title)||alert.severity==='critical')||alert.kind==='boarding-change'&&Boolean(alert.sourceUrl)&&fresh;
}
function smsAlertAllowed(store,alert,binding,p) {
  if(!binding.alerts||!isNotificationAllowed(alert,p)||isQuietHour(p)||!actionableAlert(alert))return false;
  if(binding.journeyIds!==undefined&&binding.journeyIds!==null&&!binding.journeyIds.includes(alert.journeyId))return false;
  if(binding.majorOnly&&['leave','accessibility'].includes(alert.kind))return false;
  if(alert.journeyId){try{if(['ARRIVED','CANCELLED'].includes(store.get(binding.userId,alert.journeyId,'journey').state))return false;}catch{return false;}}
  return true;
}
function alertText(store,alert,binding,p,config) {
  const content=notificationContent(alert,{...p,pushDetails:binding.details});
  const c=alert.journeyId?listConversations(store,binding.userId).find(c=>c.journeyId===alert.journeyId):null;
  const name=binding.details&&c?' ['+c.title.slice(0,40)+']':'';
  return boundedText(content.title+name+': '+content.body+(binding.details?'\n'+(alert.observedAt??alert.at??''):'')+'\n'+(c?conversationLink(config.origin,c.id):config.origin+'/#inbox'),config.origin+'/#inbox');
}
export function fanOutSms(store,userId,alertId) {
  const binding=bindingFor(store,userId);if(!usable(binding)||!binding.alerts)return;
  const alert=store.get(userId,alertId,'alert'),p=preferences(store.user(userId).preferences);
  if(!smsAlertAllowed(store,alert,binding,p))return;
  // Deduplication lives in the outbox unique key and commits with the alert.
  const input={id:'alert:'+alertId+':'+binding.id,userId,phone:binding.phone,phoneHash:binding.phoneHash,bindingId:binding.id,generation:binding.generation,conversationId:binding.conversationId};
  queueReply(store,input,'Wayline journey update.',{origin:'',enabled:true},{alertId,expiresAt:Date.now()+15*60000});
}

export async function handleMessagingWebhook({req,res,url,store,adapter,rateLimit}) {
  const chunks=[];let length=0;
  for await(const chunk of req){length+=chunk.length;if(length>64000)throw new DomainError('Message webhook too large.',413,'BODY_TOO_LARGE');chunks.push(chunk);}
  if(!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))throw new DomainError('Expected a form webhook.',415);
  const form=new URLSearchParams(Buffer.concat(chunks).toString('utf8')),params=Object.create(null);
  for(const [key,value]of form){if(Object.hasOwn(params,key))throw new DomainError('Duplicate webhook parameter.');params[key]=value;}
  adapter.verify(req,params);
  if(url.pathname.endsWith('/inbound') && !params.OptOutType && !/^(STOP|START|HELP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT|UNSTOP|INFO)$/i.test(params.Body??''))await rateLimit?.('sms-phone:'+store.messagingHash(params.From??''),40,3600000);
  if(url.pathname.endsWith('/inbound'))receiveInbound(store,params,adapter.config);
  else receiveStatus(store,params,url.searchParams.get('message'),adapter.config);
  res.writeHead(200,{'content-type':'text/xml','cache-control':'no-store'});res.end('<Response/>');
}
export function messagingRoutes({req,res,url,b,store,session,send,messagingAdapter}) {
  const config=messagingAdapter?.config??{enabled:false},userId=session.userId,key=req.headers['idempotency-key'];
  if(url.pathname==='/api/messaging/link-challenges'&&req.method==='POST'){send(res,201,createLinkChallenge(store,userId,b,key,config));return true;}
  if(url.pathname==='/api/messaging/binding') {
    if(req.method==='GET')send(res,200,bindingView(store,userId,config));
    else if(['PATCH','DELETE'].includes(req.method))send(res,200,changeBinding(store,userId,b,key,config,req.method==='DELETE'));
    else throw new DomainError('Method not allowed.',405);return true;
  }
  return false;
}
