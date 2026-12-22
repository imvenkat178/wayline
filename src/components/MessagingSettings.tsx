import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../context';
import { Button, Notice, Section } from './ui';

export interface MessagingView {
  enabled:boolean; number:string|null;
  binding:{id:string;version:number;phone:string;consent:boolean;verifiedUntil:number;conversationId:string|null;alerts:boolean;details:boolean;journeyIds:string[]|null;majorOnly:boolean}|null;
  deliveries:{id:string;status:string;createdAt:number;expiresAt:number}[];
}
export default function MessagingSettings({registered}:{registered:boolean}) {
  const { journeys }=useApp();
  const [view,setView]=useState<MessagingView|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [challenge,setChallenge]=useState<{token:string|null;number:string;expiresAt:number;previousBindingId:string|null}|null>(null);
  const load=useCallback(async()=>{const next=await api<MessagingView>('/messaging/binding');setView(next);setChallenge(current=>current&&next.binding&&next.binding.id!==current.previousBindingId?null:current);},[]);
  useEffect(()=>{let active=true;void api<MessagingView>('/messaging/binding').then(v=>{if(active)setView(v);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
  useEffect(()=>{if(!challenge)return;const timer=setInterval(()=>{if(challenge.expiresAt<=Date.now()){setChallenge(null);return;}void load().catch(e=>setError(e.message));},5000);return()=>clearInterval(timer);},[challenge,load]);
  const run=async(fn:()=>Promise<void>)=>{setBusy(true);setError('');try{await fn();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
  const patch=(value:object)=>run(async()=>{setView(await api<MessagingView>('/messaging/binding','PATCH',{version:view?.binding?.version,...value},{'idempotency-key':crypto.randomUUID()}));});
  return <Section title="Text Wayline">
    {error&&<Notice tone="error">{error}</Notice>}
    {!view?<p role="status">Checking texting availability…</p>:!view.enabled?<Notice>Texting is not configured on this Wayline server.</Notice>:!registered?<Notice>Register or sign in to link a phone to your account.</Notice>:<>
      <p>Text {view.number} for Boston trip planning and status. Purchases, tickets and account changes open securely in Wayline.</p>
      <p>Texting LINK requests conversation replies from Wayline. Message frequency varies; messages and data rates may apply. STOP opts out; HELP gives help. Proactive journey alerts require a separate choice below.</p>
      {view.binding&&<p>Linked {view.binding.phone} · {view.binding.consent?'Replies enabled':'Opted out; text START to enable replies'} · Reverify by {new Date(view.binding.verifiedUntil).toLocaleDateString()}.</p>}
      <div className="button-row"><Button disabled={busy} onClick={()=>void run(async()=>{const next=await api<{token:string|null;number:string;expiresAt:number}>('/messaging/link-challenges','POST',{version:view.binding?.version??0},{'idempotency-key':crypto.randomUUID()});setChallenge({...next,previousBindingId:view.binding?.id??null});})}>{view.binding?'Reverify phone':'Link phone'}</Button><Button disabled={busy} onClick={()=>void run(load)}>Refresh texting status</Button>{view.binding&&<Button disabled={busy} onClick={()=>void run(async()=>{setView(await api<MessagingView>('/messaging/binding','DELETE',{version:view.binding?.version},{'idempotency-key':crypto.randomUUID()}));setChallenge(null);})}>Unlink phone</Button>}</div>
      {challenge&&<div role="status"><p>Send this exact message to {challenge.number} within ten minutes:</p><code>{challenge.token?'LINK '+challenge.token:'Request a new link to see a new token.'}</code><p>This proves you control the phone. Linking enables replies; proactive alerts stay off.</p></div>}
      {view.binding&&<><label><input type="checkbox" disabled={busy||!view.binding.consent} checked={view.binding.alerts} onChange={e=>void patch({alerts:e.target.checked})}/> Send actionable journey alerts by text</label><p>Messages and data rates may apply. STOP opts out; START permits replies again. SMS respects your account quiet hours, including critical travel alerts. Inbox and push keep their existing policies.</p>
        <fieldset className="messaging-scope" disabled={busy}><legend>Journeys to monitor by text</legend><label><input type="checkbox" checked={view.binding.journeyIds===null} onChange={e=>void patch({journeyIds:e.target.checked?null:[]})}/> All saved journeys, including future journeys</label>
          {view.binding.journeyIds!==null&&journeys.map(j=><label key={j.id}><input type="checkbox" checked={view.binding!.journeyIds?.includes(j.id)??false} onChange={e=>void patch({journeyIds:e.target.checked?[...(view.binding!.journeyIds??[]),j.id]:(view.binding!.journeyIds??[]).filter(id=>id!==j.id)})}/>{j.from} → {j.to} · {new Date(j.departure).toLocaleDateString()}</label>)}
          {view.binding.journeyIds?.length===0&&<p>Choose a saved journey to receive its alerts.</p>}
          <label><input type="checkbox" checked={view.binding.majorOnly} onChange={e=>void patch({majorOnly:e.target.checked})}/> Major disruptions only; skip leave and accessibility reminders</label>
        </fieldset>
        <label><input type="checkbox" disabled={busy} checked={view.binding.details} onChange={e=>void patch({details:e.target.checked})}/> Include journey details and trip names in proactive texts</label><p>Off by default because texts can appear on a locked screen. SMS is not end-to-end encrypted. Use secure web forms for personal, payment and identity documents.</p>
        <p>Text NAME Work trip to name this conversation, RESUME Work trip to reopen it, TRIPS to list names, NEXT for the next boarding, or MISSED for recovery. Maps and protected web forms need data connectivity.</p></>}
      {view.deliveries.length>0&&<ul aria-label="Recent text delivery status">{view.deliveries.map(d=><li key={d.id}>{new Date(d.createdAt).toLocaleTimeString()}: {d.status}</li>)}</ul>}
    </>}
  </Section>;
}
