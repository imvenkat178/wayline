// GSM extension characters consume two septets; UCS-2 uses UTF-16 code units,
// including two units for supplementary characters. Concatenated limits differ.
const gsm=new Set(Array.from('@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'));
const extension=new Set(Array.from('\f^{}\\[~]|€'));
export function smsSegments(text) {
  const chars=Array.from(text),unicode=chars.some(c=>!gsm.has(c)&&!extension.has(c));
  const units=unicode?text.length:chars.reduce((n,c)=>n+(extension.has(c)?2:1),0);
  return units===0?0:units<=(unicode?70:160)?1:Math.ceil(units/(unicode?67:153));
}
export function boundedText(text,link) {
  if(smsSegments(text)<=3)return text;
  const suffix='\nMore: '+link; let prefix='';
  for(const char of text){if(smsSegments(prefix+char+'...'+suffix)>3)break;prefix+=char;}
  return prefix.trimEnd()+'...'+suffix;
}
const clock=(iso,zone)=>new Intl.DateTimeFormat('en-US',{timeZone:zone??'America/New_York',hour:'numeric',minute:'2-digit'}).format(new Date(iso));
const money=p=>Number.isSafeInteger(p?.totalCents)&&!p.unknown?p.currency+' '+(p.totalCents/100).toFixed(2):'Total unknown';
export function resultLabel(number) {
  let label='';for(let n=number;n>0;n=Math.floor((n-1)/26))label=String.fromCharCode(65+(n-1)%26)+label;return label;
}
export function conversationLink(origin,id,panel) {return origin+'/#assistant?conversation='+encodeURIComponent(id)+(panel?'&panel='+encodeURIComponent(panel):'');}
export function composeWorkspace(snapshot,origin,{label='A',offset=0,prefix=''}={}) {
  const link=conversationLink(origin,snapshot.conversation.id),response=snapshot.messages.at(-1)??{};
  const set=snapshot.sets.find(s=>s.id===(response.setIds?.at(-1)??snapshot.draft.activeSetId));
  let text=response.reply??snapshot.execution?.error??'Open Wayline to continue.';
  let reference=null;
  if(set?.options.length && response.setIds?.length){
    const wanted=response.comparison?.filter(r=>r.setId===set.id).map(r=>r.optionId);
    const options=(wanted?.length?set.options.filter(o=>wanted.includes(o.id)):set.options).slice(offset,offset+3);
    // A segment replacement keeps the earlier selection, so each option can state
    // how its arrival moves against the trip the traveler already chose.
    const current=response.intent==='replace_leg'&&snapshot.draft.selected?.journey;
    const shift=j=>{if(!current)return '';const m=Math.round((Date.parse(j.arrival)-Date.parse(current.arrival))/60000);return m===0?' (same arrival)':' ('+Math.abs(m)+' min '+(m>0?'later':'earlier')+')';};
    text=options.map(o=>{
      const j=o.journey,p=j?.price;
      const optionLabel=label+(set.options.indexOf(o)+1);
      if(!j)return optionLabel+'. Flight offer: review in Wayline';
      const reason=o.labels?.includes('Recommended')?'Recommended ('+(set.constraints?.preferences?.priority??'balanced')+')':o.labels?.includes('Fastest')?'Fastest':o.labels?.find(l=>/Lowest/.test(l))??'';
      return `${optionLabel}: ${clock(j.departure,j.timezone)}-${clock(j.arrival,j.timezone)}${shift(j)}; ${money(p)}; ${j.transfers} transfers${reason?'; '+reason:''}`;
    }).join('\n')+'\n'+set.source.slice(0,60)+'; checked '+new Date(set.fetchedAt).toISOString()+'; expires '+clock(new Date(set.expiresAt),set.constraints?.timezone)+'. Unknown charges need verification. Choose '+label+(set.options.indexOf(options[0])+1)+', DETAILS or MORE.';
    const r=response.replacement;
    if(r?.previousMode&&offset===0)text=r.previousMode[0].toUpperCase()+r.previousMode.slice(1)+' replaced with '+r.mode+'; other services kept. Not selected yet.\n'+text;
    if(response.intent==='explain_option'&&options.length===1){
      const j=options[0].journey;
      text=label+(set.options.indexOf(options[0])+1)+': '+money(j?.price)+'. Unknown charges need verification.\n'+(j?.price?.items??[]).map(p=>p.label+': '+(Number.isSafeInteger(p.cents)?(p.cents/100).toFixed(2):'unknown')).join('; ')+'\n'+(options[0].unknowns??[]).join('; ')+'\n'+set.source+'; checked '+set.fetchedAt+'. Details: '+link;
    }
    reference={setId:set.id,label,draftVersion:snapshot.draft.version,optionIds:options.map(o=>o.id),positions:options.map(o=>set.options.indexOf(o)+1),offset,expiresAt:set.expiresAt};
  }
  if(response.protectedPanel || response.reviewRequest || response.flightReview || response.documents?.length)text='Continue securely in Wayline: '+conversationLink(origin,snapshot.conversation.id,response.protectedPanel??'review')+'. No transaction has been submitted.';
  const details=[...(response.evidence??[]),...(response.workflowEvidence??[])];
  if(details.length&&!reference)text+='\n'+details.slice(0,2).map(e=>[e.label,e.value,e.source,e.observedAt].filter(Boolean).join(': ')).join('\n');
  const status=response.results?.find(r=>r.type==='status');
  if(status?.journey){
    text=status.journey.legs.filter(l=>l.mode!=='walk').slice(0,2).map(l=>{
      const t=l.tracking??{};const age=t.observedAt?Math.floor((Date.now()-Date.parse(t.observedAt))/1000):null;
      const source=t.source==='live-gps'&&age!==null&&age>=0&&age<=90?'Live GPS':t.source==='predicted'?'Estimate':'Schedule only';
      return [l.operator,l.service,source,age!==null?'observed '+age+'s ago':'no live observation','recorded arrival '+clock(l.arrival,status.journey.timezone)].join('; ');
    }).join('\n')+'\n'+(status.source??'Provider status')+'; '+(status.fetchedAt??'observation age unavailable');
  }
  const recovery=response.results?.find(r=>r.type==='recovery');
  if(recovery?.recovery?.length)text=recovery.recovery.slice(0,3).map((r,i)=>`${i+1}. Arrive ${clock(r.alternative.arrival,r.alternative.timezone)}; extra cash ${r.economics.cashRequiredNowCents===null?'unknown':(r.economics.cashRequiredNowCents/100).toFixed(2)+' '+r.alternative.price.currency}`).join('\n')+'\nSuggested alternatives; no seats held or tickets changed. Confirm your reached location and review: '+conversationLink(origin,snapshot.conversation.id,'prepare_recovery');
  if(response.change?.changes?.length&&!reference)text+='\nDraft changes: '+response.change.changes.slice(0,3).map(c=>c.label+': '+c.before+' -> '+c.after).join('; ')+'. UNDO restores the draft; tickets are unchanged.';
  if(snapshot.journey?.dataMode==='illustrative'||set?.options.some(o=>o.journey?.dataMode==='illustrative'))text='Sample - '+text;
  if(prefix)text=prefix+'\n'+text;
  text=text.replaceAll(' · ',' / ').replaceAll(' → ',' to ');
  const bounded=boundedText(text,link);
  if(reference && bounded!==text)return {text:response.intent==='explain_option'?bounded:boundedText('Current options are ready. Open Wayline to review the complete list: '+link,link),reference:null};
  return {text:bounded,reference};
}
