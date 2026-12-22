import {useState} from 'react';
import {api} from '../api';
import type {WorkspaceSnapshot} from '../workspaceTypes';
import {Button,Field,Notice} from './ui';
export default function TransitRecoveryForm({workspace,onConversation}:{workspace:WorkspaceSnapshot;onConversation?:(id:string)=>void}) {
  const [place,setPlace]=useState(''),[cap,setCap]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  return <section aria-label="Transit recovery"><h4>Find alternatives from your reached station</h4>
    {error&&<Notice tone="error">{error}</Notice>}
    {!workspace.journey?<Notice>Link the affected saved journey before preparing recovery.</Notice>:<form onSubmit={e=>{e.preventDefault();void (async()=>{setBusy(true);setError('');try{
      if(cap&&!/^\d+(\.\d{1,2})?$/.test(cap))throw Error('Enter an extra-cash amount with at most two decimal places.');
      await api('/conversations/'+workspace.conversation.id+'/turns','POST',{input:'Prepare recovery from my confirmed reached location',clientTurnId:crypto.randomUUID(),expectedVersion:workspace.draft.version,command:{op:'prepare_recovery',reachedPlace:place,...(cap?{maxExtraCents:Math.round(Number(cap)*100)}:{})}});
      onConversation?.(workspace.conversation.id);
    }catch(error){setError((error as Error).message);}finally{setBusy(false);}})();}}>
      <Field label="Station, address or landmark you have reached"><input required maxLength={160} value={place} onChange={e=>{setPlace(e.target.value);setConfirmed(false);}}/></Field>
      <Field label="Maximum extra cash (USD)"><input inputMode="decimal" placeholder="No additional limit" value={cap} onChange={e=>setCap(e.target.value)}/></Field>
      <label><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I am at this location and can prepare to board now.</label>
      <Button type="submit" disabled={busy||!confirmed}>Find recovery alternatives</Button>
      <p>This is your reported location, not device GPS. Existing tickets and your saved journey stay unchanged. Suggestions do not hold inventory. Applying a replacement requires a separate authenticated review and confirmation of your current position.</p>
    </form>}
  </section>;
}
