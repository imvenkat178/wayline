import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {randomUUID} from 'node:crypto';
import twilio from 'twilio';
import {Store} from '../server/store.mjs';
import {createApplication} from '../server/server.mjs';
import {createConversation,runWorkspaceTurn,workspaceSnapshot} from '../server/domain/tripWorkspace.mjs';
import {runConversationExecution} from '../server/domain/conversationExecution.mjs';
import {interpretRules} from '../server/domain/workspaceInterpreter.mjs';
import {assertChannelAuthority} from '../server/domain/channelAuthority.mjs';
import {FixtureMessagingAdapter} from '../server/messaging/fixture.mjs';
import {messagingConfig} from '../server/messaging/twilio.mjs';
import {smsSegments,boundedText,composeWorkspace} from '../server/messaging/composer.mjs';
import {journeyGuidance} from '../server/messaging/guidance.mjs';
import {sampleSearch,preferences} from '../server/domain/journeys.mjs';
import {createLinkChallenge,receiveInbound,bindingView,changeBinding,processInbound,finishInbound,deliverSms,receiveStatus,assertSmsActive,trackingView,fanOutSms,actionableAlert,shareLocation} from '../server/messaging/service.mjs';
import {nextCommuteDeparture} from '../server/domain/commutes.mjs';
const sid=n=>'SM'+String(n).padStart(32,'0');
async function fixture(t){
  mkdirSync('tmp',{recursive:true});const directory=mkdtempSync(join(resolve('tmp'),'sms-test-'));
  const store=new Store({directory,key:'12'.repeat(32),production:false}),user=store.createGuest();
  await store.register(user.id,{name:'Fixture traveler',email:randomUUID()+'@example.invalid',password:'FixturePassword123!'});
  const adapter=new FixtureMessagingAdapter(),config=adapter.config;
  t.after(()=>{store.close();assert.ok(resolve(directory).startsWith(resolve('tmp')+sep));rmSync(directory,{recursive:true,force:true});});
  let count=1;
  const receive=(input,extra={})=>receiveInbound(store,{AccountSid:config.accountSid,To:config.number,From:'+16175550101',MessageSid:sid(count++),Body:input,...extra},config);
  const challenge=createLinkChallenge(store,user.id,{version:0},randomUUID(),config);receive('LINK '+challenge.token);
  const conversation=createConversation(store,user.id);
  const b=bindingView(store,user.id,config).binding;
  changeBinding(store,user.id,{version:b.version,conversationId:conversation.conversation.id},randomUUID(),config);
  const u=store.user(user.id);store.updateUser(user.id,{preferences:{...u.preferences,timezone:'America/New_York',quietStart:'00:00',quietEnd:'00:00'}});
  const travel={status:{name:'Fixture travel',status:'not checked'},close:async()=>{},probe:async()=>[],call:async()=>{throw Error('Fixture provider unavailable');},assertSmsActive:e=>assertSmsActive(store,e)};
  return {directory,store,user,adapter,config,receive,conversation,travel};
}
async function executeText(f,input,provider={available:false}) {
  const row=f.receive(input);processInbound(f.store,row.id,f.config);
  const receipt=f.store.messagingGet(row.id);
  if(receipt.executionId){await runConversationExecution(f.store,f.user.id,receipt.executionId,f.travel,provider);finishInbound(f.store,row.id,f.config);}
  const out=f.store.messagingFind('outbound',{uniqueKey:'reply:'+row.id});
  if(out)await deliverSms(f.store,out.id,f.adapter);
  return {row:f.store.messagingGet(row.id),out:out&&f.store.messagingGet(out.id),snapshot:workspaceSnapshot(f.store,f.user.id,f.store.messagingFind('binding',{userId:f.user.id}).conversationId)};
}
function sentOptions(f,snapshot,label='A') {
  const composed=composeWorkspace(snapshot,f.config.origin,{label}),b=f.store.messagingFind('binding',{userId:f.user.id});
  assert.ok(composed.reference,composed.text);
  const message=f.store.messagingPut('outbound',{text:composed.text,reference:composed.reference,conversationId:b.conversationId,bindingId:b.id,generation:b.generation,status:'sent',phone:b.phone},{userId:f.user.id,phoneHash:b.phoneHash});
  f.store.messagingPut('binding',{...b,lastReference:composed.reference,referenceNumber:1},{id:b.id,expectedVersion:b.version,expiresAt:b.expiresAt});
  return {...composed,message};
}

test('named SMS trips resume exact owned conversations and survive later draft edits',async t=>{
  const f=await fixture(t);await seedJourney(f);
  await executeText(f,'Save this as my San Jose trip');
  const updated=await executeText(f,'No buses');assert.equal(updated.snapshot.conversation.title,'San Jose trip');
  const original=updated.snapshot.conversation.id;
  await executeText(f,'NEW');assert.notEqual(f.store.messagingFind('binding',{userId:f.user.id}).conversationId,original);
  const resumed=await executeText(f,'Show my San Jose trip');assert.equal(resumed.snapshot.conversation.id,original);assert.equal(resumed.snapshot.draft.constraints.preferences.avoidBus,true);
  const other=f.store.createGuest(),foreign=createConversation(f.store,other.id);const c=foreign.conversation;
  f.store.put(other.id,'conversation',{...c,title:'Foreign trip'},{id:c.id,expectedVersion:c.version});
  const rejected=await executeText(f,'RESUME Foreign trip');assert.match(rejected.out.text,/does not identify/);assert.equal(rejected.snapshot.conversation.id,original);
});

test('labeled selections bypass the model and use the delivered option ID',async t=>{
  const f=await fixture(t),{set,snapshot}=await seedJourney(f);sentOptions(f,snapshot);
  let modelCalls=0;const result=await executeText(f,'choose A2',{available:true,chat:async()=>{modelCalls++;throw Error('must not be called');}});
  assert.equal(modelCalls,0);assert.equal(result.snapshot.draft.selected.optionId,set.options[1].id);
  assert.equal(result.snapshot.messages.at(-1).channel,'sms');
});

test('delayed labeled choices never select a newer search, and unseen labels clarify',async t=>{
  const f=await fixture(t),{snapshot}=await seedJourney(f);sentOptions(f,snapshot);
  let w=await runWorkspaceTurn(f.store,f.user.id,snapshot.conversation.id,{input:'App refinement',command:{op:'update_constraints',patch:{departure:new Date(Date.parse(snapshot.draft.constraints.departure)+3600000).toISOString()}},clientTurnId:randomUUID(),expectedVersion:snapshot.draft.version},f.travel,{available:false});
  sentOptions(f,w,'B');const rejected=await executeText(f,'A2');assert.match(rejected.out.text,/original results/);assert.equal(rejected.snapshot.draft.selected,null);
  const unseen=await executeText(f,'choose Z9');assert.match(unseen.out.text,/actually sent/);assert.equal(unseen.snapshot.draft.selected,null);
});

test('MORE paginates actual options and compare/details resolve compact references',async t=>{
  const f=await fixture(t),{set,snapshot}=await seedJourney(f);
  // This pagination fixture has five separately identified provider result cards.
  set.options.push(...[0,1].map(i=>({...structuredClone(set.options[i]),id:randomUUID()})));
  f.store.put(f.user.id,'candidate-set',set,{id:set.id,expectedVersion:set.version});
  const current=workspaceSnapshot(f.store,f.user.id,snapshot.conversation.id),first=sentOptions(f,current);
  const more=await executeText(f,'MORE');assert.ok(more.out.reference,more.out.text+'; options '+set.options.length);assert.deepEqual(more.out.reference.optionIds,set.options.slice(3,6).map(o=>o.id));assert.ok(smsSegments(more.out.text)<=3);
  f.store.db.prepare('UPDATE messaging SET created_at=? WHERE id IN (?,?)').run(more.out.createdAt,first.message.id,more.out.id);
  receiveStatus(f.store,{To:first.message.phone,From:f.config.number,MessageSid:sid(555),MessageStatus:'delivered'},first.message.id,f.config);
  assert.equal(f.store.messagingFind('binding',{userId:f.user.id}).lastReference.messageId,more.out.id,'late callbacks cannot rewind the page when timestamps tie');
  // Compare uses labels from their original delivered cards, including an earlier page.
  const compared=await executeText(f,'compare A1 and A3');assert.deepEqual(compared.snapshot.draft.comparison.map(r=>r.optionId),[set.options[0].id,set.options[2].id]);
  const details=await executeText(f,'details A');assert.equal(details.snapshot.messages.at(-1).intent,'explain_option');assert.match(details.out.text,/verification|Unknown/);assert.ok(smsSegments(details.out.text)<=3);
});

test('NEXT and connection margins disclose schedule, hypothetical delay and no GPS',async t=>{
  const f=await fixture(t),{journey}=await seedJourney(f);
  const next=await executeText(f,'What do I do next?');assert.match(next.out.text,/Next recorded boarding/);assert.match(next.out.text,/no GPS/);
  const incoming=journey.legs.find(l=>l.mode==='train'),outgoing={...incoming,id:'fixture-connection',service:'Fixture transfer',departure:new Date(Date.parse(incoming.arrival)+45*60000).toISOString(),arrival:new Date(Date.parse(incoming.arrival)+75*60000).toISOString()};
  const assessment=journeyGuidance({...journey,legs:[incoming,outgoing]},'Will I make it? I am 40 minutes late',f.store.user(f.user.id).preferences);
  assert.match(assessment,/reported 40 min delay/);assert.match(assessment,/not an operator update/);assert.match(assessment,/No guarantee/);assert.doesNotMatch(assessment,/\d+%/);
});

test('MISSED collects reported location and an extra-cash cap without changing tickets',async t=>{
  const f=await fixture(t);await seedJourney(f);
  const ticket=f.store.put(f.user.id,'ticket',{name:'Fixture retained ticket',paidCents:1000,currency:'USD'});
  const ask=await executeText(f,'I missed it, no more than $30 extra');assert.match(ask.out.text,/station or address/);
  const result=await executeText(f,'AT bos max $30 extra');
  const e=f.store.get(f.user.id,result.row.executionId,'conversation-execution');assert.deepEqual(e.trustedCommand,{op:'prepare_recovery',reachedPlace:'bos',maxExtraCents:3000});
  assert.equal(f.store.get(f.user.id,ticket.id,'ticket').version,ticket.version);
  const recovery=result.snapshot.messages.at(-1).results?.find(r=>r.type==='recovery');
  if(recovery)assert.ok(recovery.recovery.every(r=>r.economics.cashRequiredNowCents!==null&&r.economics.cashRequiredNowCents<=3000));
  else assert.match(result.out.text,/budget|requirements|options|routes|alternative/i);
  await executeText(f,'MISSED');
  const available=await executeText(f,'AT bos max $300 extra');
  const verified=available.snapshot.messages.at(-1).results?.find(r=>r.type==='recovery');
  assert.ok(verified?.recovery.length,available.out.text);
  assert.ok(verified.recovery.every(r=>r.reportedPlace.id==='bos'&&r.inventoryHeld===false&&r.booked===false&&r.economics.cashRequiredNowCents<=30000));
  const intake=await executeText(f,'MISSED');assert.match(intake.out.text,/station or address/);
  let b=f.store.messagingFind('binding',{userId:f.user.id});f.store.messagingPut('binding',{...b,recoveryIntake:{...b.recoveryIntake,expiresAt:Date.now()-1}},{id:b.id,expectedVersion:b.version,expiresAt:b.expiresAt});
  const stale=await executeText(f,'AT bos');assert.match(stale.out.text,/expired/);assert.equal(stale.row.executionId,undefined);
});

test('per-trip SMS monitoring checks scope, quiet hours and latest delivery preferences',async t=>{
  const f=await fixture(t),{journey}=await seedJourney(f);let b=bindingView(f.store,f.user.id,f.config).binding;
  changeBinding(f.store,f.user.id,{version:b.version,alerts:true,journeyIds:[journey.id]},randomUUID(),f.config);
  const own=f.store.put(f.user.id,'alert',{journeyId:journey.id,kind:'connection',severity:'critical',read:false,title:'Fixture risk'}),other=f.store.put(f.user.id,'alert',{journeyId:'different',kind:'connection',severity:'critical',read:false,title:'Other trip'});
  fanOutSms(f.store,f.user.id,other.id);fanOutSms(f.store,f.user.id,own.id);
  assert.equal(f.store.messagingList(f.user.id,'outbound').filter(o=>o.alertId===other.id).length,0);
  const queued=f.store.messagingList(f.user.id,'outbound').find(o=>o.alertId===own.id);assert.ok(queued);
  // Quiet hours rechecked at delivery, including critical travel alerts.
  const u=f.store.user(f.user.id);const hour=new Intl.DateTimeFormat('en-US',{timeZone:u.preferences.timezone??'America/New_York',hour:'2-digit',hour12:false}).format(new Date());
  const h=Number(hour)%24;f.store.updateUser(f.user.id,{preferences:{...u.preferences,quietStart:String(h).padStart(2,'0')+':00',quietEnd:String((h+1)%24).padStart(2,'0')+':00'}});
  await deliverSms(f.store,queued.id,f.adapter);assert.equal(f.store.messagingGet(queued.id).status,'cancelled');
  b=bindingView(f.store,f.user.id,f.config).binding;const foreign=f.store.createGuest(),foreignJourney=f.store.put(foreign.id,'journey',{state:'PLANNED'});
  assert.throws(()=>changeBinding(f.store,f.user.id,{version:b.version,journeyIds:[foreignJourney.id]},randomUUID(),f.config),/not found/i);
});

test('ambiguous confirmations clarify and UNDO restores only the unbooked draft',async t=>{
  const f=await fixture(t);await seedJourney(f);await executeText(f,'No buses');
  const yes=await executeText(f,'yes');assert.equal(yes.row.executionId,undefined);assert.match(yes.out.text,/delayed yes/);
  const undone=await executeText(f,'UNDO');assert.equal(undone.snapshot.draft.constraints.preferences.avoidBus,false);assert.match(undone.out.text,/tickets|Tickets/);
  const original=undone.snapshot.conversation.id;createConversation(f.store,f.user.id);
  const ambiguous=await executeText(f,'change it');assert.match(ambiguous.out.text,/Which trip/);assert.equal(ambiguous.snapshot.conversation.id,original);
});

test('major-only SMS suppresses reminders and detailed trip names require separate opt-in',async t=>{
  const f=await fixture(t),{journey}=await seedJourney(f);await executeText(f,'NAME Private Work trip');
  const u=f.store.user(f.user.id);f.store.updateUser(f.user.id,{preferences:{...u.preferences,notifyInfo:true}});
  let b=bindingView(f.store,f.user.id,f.config).binding;changeBinding(f.store,f.user.id,{version:b.version,alerts:true,journeyIds:[journey.id],majorOnly:true},randomUUID(),f.config);
  const leave=f.store.put(f.user.id,'alert',{journeyId:journey.id,kind:'leave',severity:'warning',read:false,title:'Leave Private Work trip',body:'Private route details',at:new Date().toISOString()});fanOutSms(f.store,f.user.id,leave.id);
  assert.equal(f.store.messagingList(f.user.id,'outbound').filter(o=>o.alertId===leave.id).length,0);
  const alert=()=>f.store.put(f.user.id,'alert',{journeyId:journey.id,kind:'connection',severity:'critical',read:false,title:'Connection needs action',body:'Private route details',at:new Date().toISOString()});
  const generic=alert();fanOutSms(f.store,f.user.id,generic.id);let out=f.store.messagingList(f.user.id,'outbound').find(o=>o.alertId===generic.id);await deliverSms(f.store,out.id,f.adapter);
  assert.doesNotMatch(f.adapter.sent.at(-1).body,/Private Work|Private route/);
  b=bindingView(f.store,f.user.id,f.config).binding;changeBinding(f.store,f.user.id,{version:b.version,details:true},randomUUID(),f.config);
  const detailed=alert();fanOutSms(f.store,f.user.id,detailed.id);out=f.store.messagingList(f.user.id,'outbound').find(o=>o.alertId===detailed.id);await deliverSms(f.store,out.id,f.adapter);
  assert.match(f.adapter.sent.at(-1).body,/Private Work trip/);assert.match(f.adapter.sent.at(-1).body,/#assistant\?conversation=/);
});

test('SMS configuration stays disabled by default and rejects incomplete activation',()=>{assert.equal(messagingConfig({}).enabled,false);assert.throws(()=>messagingConfig({SMS_ENABLED:'true'}));});
test('SMS segment counting includes GSM extensions, Unicode and supplementary characters',()=>{
  assert.equal(smsSegments('x'.repeat(160)),1);assert.equal(smsSegments('x'.repeat(161)),2);assert.equal(smsSegments('^'.repeat(81)),2);assert.equal(smsSegments('漢'.repeat(70)),1);assert.equal(smsSegments('漢'.repeat(71)),2);assert.equal(smsSegments('😀'.repeat(36)),2);assert.ok(smsSegments(boundedText('漢'.repeat(500),'https://wayline.example'))<=3);
});
test('link challenges prove possession, persist only hashes, expire, replay safely and reject guests',async t=>{
  const f=await fixture(t),b=f.store.messagingFind('binding',{userId:f.user.id});
  assert.equal(b.phone,'+16175550101');assert.equal(b.alerts,false);assert.equal(b.details,false);
  const c=createLinkChallenge(f.store,f.user.id,{version:b.version},'challenge-retry',f.config);
  assert.equal(createLinkChallenge(f.store,f.user.id,{version:b.version},'challenge-retry',f.config).token,null);
  assert.equal(JSON.stringify(f.store.export(f.user.id)).includes(c.token),false);
  f.store.cleanup(Date.now()+600001);const old=bindingView(f.store,f.user.id,f.config).binding;
  f.receive('LINK '+c.token);assert.equal(bindingView(f.store,f.user.id,f.config).binding.id,old.id);
  const guest=f.store.createGuest();assert.throws(()=>createLinkChallenge(f.store,guest.id,{version:0},'guest',f.config),/registered/);
});
test('duplicate inbound SID is one durable receipt and cannot reuse its body',async t=>{
  const f=await fixture(t),r=f.receive('STATUS',{MessageSid:sid(900)}),again=f.receive('Book everything',{MessageSid:sid(900)});
  assert.equal(r.id,again.id);assert.equal(again.input,'STATUS');assert.equal(f.store.db.prepare("SELECT count(*) AS n FROM jobs WHERE kind='sms-inbound'").get().n,1);
  const raw=f.store.db.prepare('SELECT payload FROM messaging WHERE id=?').get(r.id).payload;assert.equal(raw.includes('STATUS'),false);assert.equal(raw.includes('+1617'),false);
});
test('a number cannot be linked to another account and responses do not identify its owner',async t=>{
  const f=await fixture(t),other=f.store.createGuest();await f.store.register(other.id,{name:'Other fixture',email:randomUUID()+'@example.invalid',password:'FixturePassword123!'});
  const c=createLinkChallenge(f.store,other.id,{version:0},'other',f.config);f.receive('LINK '+c.token);
  assert.equal(bindingView(f.store,other.id,f.config).binding,null);assert.equal(f.store.messagingFind('binding',{phoneHash:f.store.messagingHash('+16175550101')}).userId,f.user.id);
  assert.equal(f.store.messagingList(null,'outbound').at(-1).text.includes(f.user.id),false);
});
test('protected inputs and MMS are removed before conversation persistence',async t=>{
  const f=await fixture(t);const r=f.receive('My card number is 4111111111111111');assert.equal(r.input,'[protected input removed]');processInbound(f.store,r.id,f.config);
  assert.equal(f.store.list(f.user.id,'conversation-execution').length,0);assert.equal(JSON.stringify(f.store.export(f.user.id)).includes('4111111111111111'),false);
  const media=f.receive('picture',{NumMedia:'1',MediaUrl0:'https://example.invalid/secret'});assert.equal(media.input,'[media omitted]');assert.equal(JSON.stringify(f.store.export(f.user.id)).includes('/secret'),false);
});
test('STOP is immediate, suppresses queued sends and provider acknowledgements are not duplicated',async t=>{
  const f=await fixture(t),r=f.receive('TICKET');processInbound(f.store,r.id,f.config);const out=f.store.messagingList(f.user.id,'outbound').at(-1),before=f.store.messagingList(null,'outbound').length;
  f.receive('STOP',{OptOutType:'STOP'});assert.equal(f.store.messagingList(null,'outbound').length,before);assert.equal(bindingView(f.store,f.user.id,f.config).binding.consent,false);
  await deliverSms(f.store,out.id,f.adapter);assert.equal(f.adapter.sent.length,0);
  f.receive('START',{OptOutType:'START'});const b=bindingView(f.store,f.user.id,f.config).binding;assert.equal(b.consent,true);assert.equal(b.alerts,false);
});
test('shortcuts open authenticated tools without creating transaction executions',async t=>{
  const f=await fixture(t);for(const input of ['TICKET','REFUND','RECEIPT','SHARE']){const r=f.receive(input);processInbound(f.store,r.id,f.config);assert.match(f.store.messagingList(f.user.id,'outbound').at(-1).text,/#assistant\?conversation=.*panel=/);}
  assert.equal(f.store.list(f.user.id,'conversation-execution').length,0);
  for(const op of ['book_ticket','cancel_ticket','exchange_ticket','refund_ticket','share_trip','manage_preferences'])assert.throws(()=>assertChannelAuthority({channel:'sms'},{op}),/authenticated/);
});
test('SMS and app share the same draft, channel attribution and explicit context',async t=>{
  const f=await fixture(t),r=f.receive('No buses');processInbound(f.store,r.id,f.config);
  const e=f.store.get(f.user.id,f.store.messagingGet(r.id).executionId,'conversation-execution');
  await runConversationExecution(f.store,f.user.id,e.id,f.travel,{available:false});finishInbound(f.store,r.id,f.config);
  const w=workspaceSnapshot(f.store,f.user.id,f.conversation.conversation.id);assert.equal(w.draft.constraints.preferences.avoidBus,true);assert.equal(w.messages.at(-1).channel,'sms');assert.equal(f.store.messagingGet(r.id).state,'completed');
});
test('mixed model plans cannot execute prohibited SMS steps',async t=>{
  const f=await fixture(t),r=f.receive('No buses, then refund my ticket');processInbound(f.store,r.id,f.config);const e=f.store.get(f.user.id,f.store.messagingGet(r.id).executionId,'conversation-execution');
  // Exercise a persisted mixed model plan, including its restart/resume path.
  f.store.put(f.user.id,'conversation-execution',{...e,plan:[{op:'update_constraints',text:'No buses'},{op:'refund_ticket',text:'refund my ticket'}]},{id:e.id,expectedVersion:e.version});
  const provider={available:false};
  const result=await runConversationExecution(f.store,f.user.id,e.id,f.travel,provider);assert.equal(result.state,'failed');assert.match(result.error,/authenticated/);assert.equal(f.store.list(f.user.id,'booking-operation').length,0);
});
test('STOP during model work prevents planning commits',async t=>{
  const f=await fixture(t),r=f.receive('No buses');processInbound(f.store,r.id,f.config);const e=f.store.get(f.user.id,f.store.messagingGet(r.id).executionId,'conversation-execution');
  const before=workspaceSnapshot(f.store,f.user.id,f.conversation.conversation.id).draft.version;
  const provider={available:true,chat:async()=>{f.receive('STOP',{OptOutType:'STOP'});return JSON.stringify({commands:[{op:'update_constraints',text:'No buses'}]});}};
  await runConversationExecution(f.store,f.user.id,e.id,f.travel,provider);finishInbound(f.store,r.id,f.config);assert.equal(workspaceSnapshot(f.store,f.user.id,f.conversation.conversation.id).draft.version,before);assert.equal(f.store.messagingGet(r.id).state,'suppressed');
});
test('numbered selections reject unseen, expired and changed sets',async t=>{
  const f=await fixture(t),r=f.receive('1');processInbound(f.store,r.id,f.config);assert.match(f.store.messagingList(f.user.id,'outbound').at(-1).text,/changed or expired/);assert.equal(f.store.list(f.user.id,'conversation-execution').length,0);
});
async function seedJourney(f) {
  const w=f.conversation;
  const searched=await runWorkspaceTurn(f.store,f.user.id,w.conversation.id,{input:'Fixture controls',command:{op:'search_options',patch:{from:'bos',to:'nyc',mode:'sample',departure:new Date(Date.now()+5*86400000).toISOString(),preferences:{budgetCents:100000,maxWalkMinutes:120,maxTransfers:8}}},clientTurnId:randomUUID(),expectedVersion:w.draft.version},f.travel,{available:false});
  const set=searched.sets.at(-1),journey=f.store.put(f.user.id,'journey',{...set.options[0].journey,state:'PLANNED',fromCoords:[-71.05,42.35],toCoords:[-71.12,42.37]});
  const c=f.store.get(f.user.id,w.conversation.id,'conversation');f.store.put(f.user.id,'conversation',{...c,journeyId:journey.id},{id:c.id,expectedVersion:c.version});
  return {set,journey,snapshot:workspaceSnapshot(f.store,f.user.id,c.id)};
}
test('delivered option references select the actual option, and expired references cannot',async t=>{
  const f=await fixture(t),{set,snapshot}=await seedJourney(f),composed=composeWorkspace(snapshot,f.config.origin);
  assert.ok(composed.reference);assert.ok(smsSegments(composed.text)<=3);
  let b=f.store.messagingFind('binding',{userId:f.user.id});f.store.messagingPut('binding',{...b,lastReference:composed.reference},{id:b.id,expectedVersion:b.version,expiresAt:b.expiresAt});
  const r=f.receive('1');processInbound(f.store,r.id,f.config);await runConversationExecution(f.store,f.user.id,f.store.messagingGet(r.id).executionId,f.travel,{available:false});finishInbound(f.store,r.id,f.config);
  assert.equal(workspaceSnapshot(f.store,f.user.id,f.conversation.conversation.id).draft.selected.optionId,set.options[0].id);
  const stale=f.receive('2');processInbound(f.store,stale.id,f.config);assert.match(f.store.messagingList(f.user.id,'outbound').at(-1).text,/changed or expired/);
});
test('tracking capabilities expose only limited evidence and revoke on STOP or expiry',async t=>{
  const f=await fixture(t);await seedJourney(f);const r=f.receive('MAP');processInbound(f.store,r.id,f.config);const o=f.store.messagingList(f.user.id,'outbound').at(-1),token=o.text.match(/token=([\w-]+)/)[1];
  const view=trackingView(f.store,token);assert.ok(view.legs.length);assert.equal('tickets' in view,false);assert.equal('userId' in view,false);assert.equal('deviceLocation' in view,false);assert.equal(view.legs[0].tracking.position,null);
  f.receive('STOP',{OptOutType:'STOP'});assert.throws(()=>trackingView(f.store,token),/expired|revoked/);
  f.receive('START',{OptOutType:'START'});const next=f.receive('MAP');processInbound(f.store,next.id,f.config);const token2=f.store.messagingList(f.user.id,'outbound').at(-1).text.match(/token=([\w-]+)/)[1];f.store.cleanup(Date.now()+900001);assert.throws(()=>trackingView(f.store,token2));
});
test('actionable alerts are deduplicated and recheck consent and preference before delivery',async t=>{
  const f=await fixture(t);let b=bindingView(f.store,f.user.id,f.config).binding;changeBinding(f.store,f.user.id,{version:b.version,alerts:true,journeyIds:null},'alerts',f.config);
  const alert=f.store.put(f.user.id,'alert',{kind:'connection',severity:'critical',read:false,title:'Fixture connection risk',body:'Fixture only',at:new Date().toISOString()});
  f.store.transaction(()=>{fanOutSms(f.store,f.user.id,alert.id);fanOutSms(f.store,f.user.id,alert.id);});const rows=f.store.messagingList(f.user.id,'outbound').filter(o=>o.alertId===alert.id);assert.equal(rows.length,1);
  const minor=f.store.put(f.user.id,'alert',{kind:'tracking',severity:'info',read:false,title:'2 minute change'});fanOutSms(f.store,f.user.id,minor.id);assert.equal(f.store.messagingList(f.user.id,'outbound').filter(o=>o.alertId===minor.id).length,0);
  f.receive('STOP',{OptOutType:'STOP'});await deliverSms(f.store,rows[0].id,f.adapter);assert.equal(f.adapter.sent.length,0);
});
test('queued SMS receipts survive a database restart and concurrent SMS turns wait',async t=>{
  const f=await fixture(t),r=f.receive('No buses'),second=f.receive('Minimize walking');assert.throws(()=>processInbound(f.store,second.id,f.config),/pending/);processInbound(f.store,r.id,f.config);assert.throws(()=>processInbound(f.store,second.id,f.config),/pending/);
  f.store.close();const reopened=new Store({directory:f.directory,key:'12'.repeat(32),production:false});f.store.db=reopened.db;
  assert.equal(f.store.messagingGet(r.id).state,'executing');await runConversationExecution(f.store,f.user.id,f.store.messagingGet(r.id).executionId,f.travel,{available:false});finishInbound(f.store,r.id,f.config);processInbound(f.store,second.id,f.config);assert.equal(f.store.messagingGet(second.id).state,'executing');
});
test('an app edit while an SMS waits requires refreshed context',async t=>{
  const f=await fixture(t),r=f.receive('No buses'),w=f.conversation;
  await runWorkspaceTurn(f.store,f.user.id,w.conversation.id,{input:'App edit',command:{op:'update_constraints',patch:{preferences:{maxTransfers:0}}},clientTurnId:randomUUID(),expectedVersion:w.draft.version},f.travel,{available:false});processInbound(f.store,r.id,f.config);assert.match(f.store.messagingList(f.user.id,'outbound').at(-1).text,/app conversation changed/);
});
test('outbound network uncertainty is recorded and never blindly resubmitted',async t=>{
  const f=await fixture(t),r=f.receive('TICKET');processInbound(f.store,r.id,f.config);const o=f.store.messagingList(f.user.id,'outbound').at(-1);let attempts=0;f.adapter.send=async()=>{attempts++;throw Error('Response lost');};await deliverSms(f.store,o.id,f.adapter);await deliverSms(f.store,o.id,f.adapter);assert.equal(attempts,1);assert.equal(f.store.messagingGet(o.id).status,'unknown');
  f.store.cleanup(Date.now()+900001);assert.ok(f.store.messagingGet(o.id),'delivery metadata outlives the send window so late callbacks resolve uncertainty');
  receiveStatus(f.store,{To:o.phone,From:f.config.number,MessageSid:sid(777),MessageStatus:'delivered'},o.id,f.config);assert.equal(f.store.messagingGet(o.id).status,'delivered');receiveStatus(f.store,{To:o.phone,From:f.config.number,MessageSid:sid(777),MessageStatus:'queued'},o.id,f.config);assert.equal(f.store.messagingGet(o.id).status,'delivered');
});
test('delivery rejects expired sends and never records raw provider errors',async t=>{
  const f=await fixture(t),r=f.receive('TICKET');processInbound(f.store,r.id,f.config);const o=f.store.messagingList(f.user.id,'outbound').at(-1);f.adapter.send=async()=>{throw Object.assign(Error('secret raw provider body'),{status:400,code:21610});};await deliverSms(f.store,o.id,f.adapter);const next=f.store.messagingGet(o.id);assert.equal(next.status,'failed');assert.equal(next.errorCode,'21610');assert.equal(JSON.stringify(next).includes('secret raw'),false);
  const receipt=f.receive('RECEIPT');processInbound(f.store,receipt.id,f.config);const pending=f.store.messagingList(f.user.id,'outbound').at(-1);f.store.messagingPut('outbound',{...pending,sendExpiresAt:Date.now()-1},{id:pending.id,expectedVersion:pending.version,expiresAt:pending.expiresAt});await deliverSms(f.store,pending.id,f.adapter);assert.equal(f.store.messagingGet(pending.id).status,'cancelled');
});
test('linking settings are versioned and owner-scoped',async t=>{
  const f=await fixture(t),b=bindingView(f.store,f.user.id,f.config).binding,other=f.store.createGuest(),foreign=createConversation(f.store,other.id);
  assert.throws(()=>changeBinding(f.store,f.user.id,{version:b.version,conversationId:foreign.conversation.id},'foreign',f.config),/not found/i);
  changeBinding(f.store,f.user.id,{version:b.version,details:true},'details',f.config);assert.throws(()=>changeBinding(f.store,f.user.id,{version:b.version,details:false},'stale',f.config),/changed/);
});
test('messaging account deletion cascades messages and jobs',async t=>{
  const f=await fixture(t),r=f.receive('TICKET');processInbound(f.store,r.id,f.config);f.receive('STOP',{OptOutType:'STOP'});assert.ok(f.store.export(f.user.id).messaging.some(r=>r.kind==='consent'));f.store.deleteAccount(f.user.id);assert.equal(f.store.messagingList(f.user.id).length,0);assert.equal(f.store.messagingFind('consent',{phoneHash:f.store.messagingHash('+16175550101')}),null);assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM jobs WHERE user_id=?').get(f.user.id).n,0);
});

test('expired phone proof retains settings for reverification and cannot authorize a turn',async t=>{
  const f=await fixture(t),b=f.store.messagingFind('binding',{userId:f.user.id});
  f.store.messagingPut('binding',{...b,verifiedUntil:Date.now()-1},{id:b.id,expectedVersion:b.version,expiresAt:b.expiresAt});
  f.store.cleanup(Date.now()+31*86400000);const current=bindingView(f.store,f.user.id,f.config).binding;assert.equal(current.id,b.id);
  const r=f.receive('STATUS');processInbound(f.store,r.id,f.config);assert.equal(f.store.list(f.user.id,'conversation-execution').length,0);
  const challenge=createLinkChallenge(f.store,f.user.id,{version:current.version},'reverify',f.config);f.receive('LINK '+challenge.token);
  assert.notEqual(bindingView(f.store,f.user.id,f.config).binding.id,b.id);
});

test('boarding changes require fresh verified evidence and suppress minor or stale updates',()=>{
  const alert={kind:'boarding-change',sourceUrl:'https://provider.example/gate',observedAt:new Date().toISOString()};
  assert.equal(actionableAlert(alert),true);assert.equal(Boolean(actionableAlert({...alert,sourceUrl:null})),false);
  assert.equal(Boolean(actionableAlert({...alert,observedAt:new Date(Date.now()-16*60000).toISOString()})),false);
  assert.equal(Boolean(actionableAlert({...alert,kind:'tracking'})),false);
});
test('deadline-only Boston constraints search before the arrival time and respect DST',async t=>{
  const draft={constraints:{from:'',to:'',departure:'2026-10-29T15:00:00Z',timezone:'America/New_York',mode:'provider',travelers:1,preferences:{}}};
  const command=interpretRules('South Station to Harvard tomorrow by 9 AM',draft,Date.parse('2026-10-29T12:00:00Z'));assert.equal(command.patch.deadline,'2026-10-30T13:00:00.000Z');assert.ok(Date.parse(command.patch.departure)<Date.parse(command.patch.deadline));assert.equal(command.patch.from,'South Station');
  const dst=interpretRules('South Station to Harvard 2026-11-02 by 9 AM',draft,Date.parse('2026-10-29T12:00:00Z'));assert.equal(dst.patch.deadline,'2026-11-02T14:00:00.000Z');
});
test('Twilio HTTP webhooks validate all fields, acknowledge without model work and reject forgery',async t=>{
  const f=await fixture(t),app=createApplication({store:f.store,travel:f.travel,messagingAdapter:f.adapter,quiet:true,production:false,immediateJobs:false,drainIntervalMs:60000});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>app.server.close(r));await app.stopBackgroundJobs();});
  const path='/api/messaging/webhooks/twilio/inbound',params={AccountSid:f.config.accountSid,To:f.config.number,From:'+16175550101',MessageSid:sid(999),Body:'STATUS',FutureParameter:'signed too',constructor:'future parameter too'};
  const signature=twilio.getExpectedTwilioSignature(f.config.authToken,f.config.origin+path,params),base='http://127.0.0.1:'+app.server.address().port;
  const post=p=>fetch(base+path,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','x-twilio-signature':signature},body:new URLSearchParams(p)});
  const res=await post(params);assert.equal(res.status,200);assert.equal(await res.text(),'<Response/>');assert.equal(f.store.list(f.user.id,'conversation-execution').length,0);assert.equal((await post({...params,FutureParameter:'tampered'})).status,403);
});

// Acceptance scenario from the Text Wayline proposal: plan on the web, continue by
// text, change one connection and receive an updated itinerary without restating
// the origin, destination, time or budget.
test('web-planned trip continues by SMS, replaces one connection and keeps every requirement',async t=>{
  const f=await fixture(t);
  f.travel.call=async(tool,input)=>{
    if(tool==='places')return {places:[{id:'bos',name:input.q,lat:42.36,lon:-71.06,timezone:'America/New_York'}]};
    const raw=sampleSearch({...input,from:'bos',to:'nyc',preferences:preferences({...input.preferences,budgetCents:100000,maxWalkMinutes:120,maxTransfers:8})});
    return {...raw,source:'Injected test provider',cache:'fresh',fetchedAt:new Date().toISOString(),journeys:raw.journeys.map(j=>({...j,dataMode:'provider',accessible:true,reliability:null,price:{...j.price,totalCents:null,unknown:true}}))};
  };
  let w=f.conversation;
  const web=(input,command)=>runWorkspaceTurn(f.store,f.user.id,w.conversation.id,{input,command,clientTurnId:randomUUID(),expectedVersion:w.draft.version,visibleSetId:w.draft.activeSetId??undefined},f.travel,{available:false});
  w=await web('Find a trip from South Station to Harvard tomorrow at 9 am under $75');
  const set=w.sets.find(s=>s.id===w.draft.activeSetId);assert.ok(set.options.length,'web search must produce options');
  w=await web('Select this route',{op:'select_option',setId:set.id,optionIds:[set.options[0].id]});
  const before=w.draft.constraints,original=w.draft.selected.journey;
  const leg=original.legs.find(l=>['bus','train','metro','tram','ferry'].includes(l.mode));assert.ok(leg,'fixture journey needs a replaceable transit leg');
  const replacementMode=leg.mode==='bus'?'train':'bus';
  const candidate=structuredClone(original);Object.assign(candidate.legs.find(l=>l.id===leg.id),{mode:replacementMode});candidate.price={totalCents:1234,currency:'USD',items:[]};
  f.travel.call=async tool=>{assert.equal(tool,'search');return {journeys:[candidate],excluded:[],source:'Replacement test provider',cache:'fresh',fetchedAt:new Date().toISOString()};};
  // The text carries no origin, destination, time or budget: only the change.
  const changed=await executeText(f,`Keep everything else, but replace the ${leg.mode} with a ${replacementMode}`);
  assert.equal(changed.row.state,'completed');
  const {draft}=changed.snapshot;
  for(const key of ['from','to','departure'])assert.deepEqual(draft.constraints[key],before[key],key+' must survive the SMS edit');
  assert.equal(draft.constraints.preferences.budgetCents,before.preferences.budgetCents);
  const replacements=changed.snapshot.sets.find(s=>s.id===draft.activeSetId);
  assert.equal(replacements.options.length,1);
  assert.deepEqual(replacements.options[0].journey.legs.filter(l=>l.id!==leg.id),original.legs.filter(l=>l.id!==leg.id));
  assert.equal(changed.snapshot.messages.at(-1).channel,'sms');
  // The reply says what changed before listing the replacement.
  const Mode=leg.mode[0].toUpperCase()+leg.mode.slice(1);
  assert.ok(changed.out.text.startsWith(`${Mode} replaced with ${replacementMode}; other services kept. Not selected yet.\n`),changed.out.text);
  assert.match(changed.out.text,/A1: [^\n]*\(same arrival\); USD 12\.34/,changed.out.text);
  // Choosing the delivered label updates the shared itinerary the web app reads.
  const chosen=await executeText(f,'choose A1');
  assert.equal(chosen.snapshot.draft.selected.optionId,replacements.options[0].id);
  assert.equal(chosen.snapshot.draft.selected.journey.legs.find(l=>l.id===leg.id).mode,replacementMode);
  assert.equal(workspaceSnapshot(f.store,f.user.id,w.conversation.id).draft.selected.optionId,replacements.options[0].id);
});

// Proposal item 14: "Usual trip to work tomorrow, arriving by nine" reuses only a saved route.
test('USUAL reuses a saved commute in its own dated conversation and reads spoken arrival times',async t=>{
  const f=await fixture(t);
  const none=await executeText(f,'Usual trip to work tomorrow');assert.match(none.out.text,/Save a commute or route shortcut/);
  const commute=f.store.put(f.user.id,'commute',{name:'Work',mode:'sample',from:'bos',to:'nyc',time:'08:15',days:[0,1,2,3,4,5,6],enabled:true,timezone:'America/New_York'});
  const original=f.conversation.conversation.id,before=workspaceSnapshot(f.store,f.user.id,original).draft.version;
  const result=await executeText(f,'Usual trip to work tomorrow, arriving by nine');
  assert.ok(result.out.text.startsWith('Using your saved commute Work: bos to nyc; assumed 9 am.\n'),result.out.text);
  const e=f.store.get(f.user.id,result.row.executionId,'conversation-execution');
  assert.equal(e.trustedCommand.op,'search_options');assert.equal(e.trustedCommand.patch.from,'bos');assert.equal(e.trustedCommand.patch.to,'nyc');
  const ny=(ms,o)=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',...o}).format(new Date(ms));
  const deadline=Date.parse(e.trustedCommand.patch.deadline);
  assert.equal(ny(deadline,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),'09:00');
  assert.equal(ny(deadline,{year:'numeric',month:'2-digit',day:'2-digit'}),ny(Date.now()+86400000,{year:'numeric',month:'2-digit',day:'2-digit'}));
  // A deadline-only commute searches from two hours before arrival, not from midnight.
  assert.equal(Date.parse(e.trustedCommand.patch.departure),deadline-2*3600000);
  // The search itself must run with those times, not a re-reading of the raw text.
  const ran=f.store.get(f.user.id,e.id,'conversation-execution');assert.equal(ran.state,'completed',ran.error);
  assert.equal(result.snapshot.draft.constraints.deadline,e.trustedCommand.patch.deadline);
  assert.doesNotMatch(result.out.text,/must follow|future departure/);
  // The commute runs in its own named conversation; the earlier trip is untouched.
  const commuteThread=result.snapshot.conversation;
  assert.notEqual(commuteThread.id,original);assert.match(commuteThread.title,/^Work \d{2}-\d{2}$/);
  assert.equal(workspaceSnapshot(f.store,f.user.id,original).draft.version,before);
  assert.equal(result.row.state,'completed');assert.equal(result.snapshot.messages.at(-1).channel,'sms');
  // Without a time, the commute's own next scheduled departure is used, in the same thread.
  const plain=await executeText(f,'USUAL Work');
  const p=f.store.get(f.user.id,plain.row.executionId,'conversation-execution').trustedCommand.patch;
  assert.equal(p.departure,nextCommuteDeparture(commute));assert.equal(p.deadline,null);
  assert.equal(plain.snapshot.conversation.id,commuteThread.id);
  // Several saved routes: an unnamed request asks which one; a shortcut has no clock to infer am/pm.
  f.store.put(f.user.id,'commute',{name:'Home',mode:'sample',from:'nyc',to:'bos',time:'17:30',days:[1],enabled:true,timezone:'America/New_York'});
  f.store.put(f.user.id,'favorite',{name:'Gym',mode:'sample',from:'bos',to:'nyc'});
  const which=await executeText(f,'my commute tomorrow');assert.match(which.out.text,/Which saved route\? (?=.*Work)(?=.*Home)(?=.*Gym)/);assert.equal(which.row.executionId,undefined);
  const ambiguous=await executeText(f,'USUAL Gym tomorrow by 7');assert.match(ambiguous.out.text,/Add am or pm/);assert.equal(ambiguous.row.executionId,undefined);
  const evening=await executeText(f,'usual trip to home today by 6');
  assert.match(evening.out.text,/^Using your saved commute Home: nyc to bos; assumed 6 pm\./);
});

// "I missed it" with a one-time, permission-based location link instead of typing a station.
test('MISSED location links are single-use, bounded, revocable and only searched after HERE',async t=>{
  const f=await fixture(t),{journey}=await seedJourney(f);
  const j=f.store.get(f.user.id,journey.id,'journey');
  f.store.put(f.user.id,'journey',{...j,dataMode:'provider',fromPlace:{id:'place:a',name:'Fixture A',lat:42.35,lon:-71.06},toPlace:{id:'place:b',name:'Fixture B',lat:42.37,lon:-71.12}},{id:j.id,expectedVersion:j.version});
  const ticket=f.store.put(f.user.id,'ticket',{name:'Fixture retained ticket',paidCents:1000,currency:'USD'});
  const early=await executeText(f,'HERE');assert.match(early.out.text,/No current shared location/);assert.equal(early.row.executionId,undefined);
  const ask=await executeText(f,'I missed it, no more than $25 extra');
  const token=ask.out.text.match(/#text-location\?token=([\w-]+)/)?.[1];assert.ok(token,ask.out.text);assert.ok(smsSegments(ask.out.text)<=3);
  assert.throws(()=>shareLocation(f.store,'wrong-token',{lat:42.36,lon:-71.06,accuracy:20}),/expired or was replaced/);
  assert.throws(()=>shareLocation(f.store,token,{lat:42.36,lon:-71.06,accuracy:4000}),/accurate to about 4000 m/);
  assert.throws(()=>shareLocation(f.store,token,{lat:40.71,lon:-74.0,accuracy:20}),/outside the Boston/);
  assert.throws(()=>shareLocation(f.store,token,{lat:'42',lon:-71.06,accuracy:20}),/usable location/);
  // Sharing stores the point only; no execution starts until the traveler texts HERE.
  const executions=f.store.list(f.user.id,'conversation-execution').length;
  assert.equal(shareLocation(f.store,token,{lat:42.3601,lon:-71.0589,accuracy:24.6}).accuracyMeters,25);
  assert.equal(f.store.list(f.user.id,'conversation-execution').length,executions);
  assert.throws(()=>shareLocation(f.store,token,{lat:42.3601,lon:-71.0589,accuracy:20}),/expired or was replaced/);
  const calls=[];
  f.travel.call=async(tool,input)=>{calls.push({tool,input});const fetchedAt=new Date().toISOString();return tool==='disruptions'?{alerts:[],source:'Injected alerts',cache:'fresh',fetchedAt}:{journeys:[],excluded:[],source:'Injected test provider',cache:'fresh',fetchedAt};};
  const here=await executeText(f,'HERE');
  assert.deepEqual(f.store.get(f.user.id,here.row.executionId,'conversation-execution').trustedCommand,{op:'prepare_recovery',reachedPlace:'coordinate:42.36010,-71.05890',maxExtraCents:2500});
  const search=calls.find(c=>c.tool==='search');assert.ok(search,here.out.text);
  assert.equal(search.input.from.id,'coordinate:42.36010,-71.05890');assert.equal(search.input.from.lat,42.3601);assert.equal(search.input.from.source,'Traveler-shared device location');
  assert.equal(f.store.get(f.user.id,ticket.id,'ticket').version,ticket.version);
  assert.match(here.out.text,/No replacement could be verified|alternatives/,here.out.text);
  const again=await executeText(f,'HERE');assert.match(again.out.text,/No current shared location/);
  // STOP revokes an unused link.
  const second=(await executeText(f,'MISSED')).out.text.match(/token=([\w-]+)/)[1];
  f.receive('STOP');
  assert.throws(()=>shareLocation(f.store,second,{lat:42.3601,lon:-71.0589,accuracy:20}),/expired or was replaced/);
});

test('shared coordinates are refused for sample journeys and outside Boston when recovery runs',async t=>{
  const f=await fixture(t),{journey}=await seedJourney(f);
  const turn=reachedPlace=>runWorkspaceTurn(f.store,f.user.id,f.conversation.conversation.id,{input:'Recover from here',command:{op:'prepare_recovery',reachedPlace},clientTurnId:randomUUID(),expectedVersion:workspaceSnapshot(f.store,f.user.id,f.conversation.conversation.id).draft.version},f.travel,{available:false});
  await assert.rejects(turn('coordinate:42.36010,-71.05890'),/live Boston journey/);
  const j=f.store.get(f.user.id,journey.id,'journey');f.store.put(f.user.id,'journey',{...j,dataMode:'provider'},{id:j.id,expectedVersion:j.version});
  await assert.rejects(turn('coordinate:40.71280,-74.00600'),/outside the Boston/);
});

test('location sharing HTTP route is cookie-free, single-use and needs JSON',async t=>{
  const f=await fixture(t);await seedJourney(f);
  const app=createApplication({store:f.store,travel:f.travel,messagingAdapter:f.adapter,quiet:true,production:false,immediateJobs:false,drainIntervalMs:60000});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>app.server.close(r));await app.stopBackgroundJobs();});
  const token=(await executeText(f,'MISSED')).out.text.match(/token=([\w-]+)/)[1];
  const url='http://127.0.0.1:'+app.server.address().port+'/api/messaging/location/'+token;
  const post=(body,type='application/json')=>fetch(url,{method:'POST',headers:{'content-type':type},body});
  assert.equal((await post('lat=42','application/x-www-form-urlencoded')).status,415);
  const far=await post(JSON.stringify({lat:42.36,lon:-71.06,accuracy:3000}));assert.equal(far.status,400);
  const ok=await post(JSON.stringify({lat:42.36,lon:-71.06,accuracy:30}));assert.equal(ok.status,200);assert.equal(ok.headers.get('set-cookie'),null);
  assert.equal((await ok.json()).received,true);
  assert.equal((await post(JSON.stringify({lat:42.36,lon:-71.06,accuracy:30}))).status,404);
});
