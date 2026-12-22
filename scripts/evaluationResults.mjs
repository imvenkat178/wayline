import {travelerActions} from '../shared/travelerActions.mjs';
import { evidenceMatchesCurrentCode } from './evaluationSources.mjs';

export function testEvidence(text) {
 const number=name=>Number(text.match(new RegExp('(?:^|\\n)(?:[ℹ#]\\s*)?'+name+' (\\d+)','m'))?.[1]??-1);
 const total=number('tests'),passed=number('pass'),failed=number('fail'),skipped=number('skipped');
 const optionalRedis=skipped===1&&text.includes('TEST_REDIS_URL is not set');
 return {total,passed,failed,skipped,optionalRedis,pass:total>=580&&failed===0&&passed+skipped===total&&(skipped===0||optionalRedis)};
}
export function modelEvidence(report,current=evidenceMatchesCurrentCode(report)) {
 const rows=report?.results??[],cases=new Set(rows.map(r=>r.id)),pairs=new Set(rows.map(r=>r.id+':'+r.repeat));
 const repeats=report?.requestedRepeats??0;
 const complete=cases.size>=200&&repeats>=2&&pairs.size===rows.length&&rows.length===cases.size*repeats
  &&[...cases].every(id=>Array.from({length:repeats},(_,i)=>i+1).every(repeat=>rows.some(r=>r.id===id&&r.repeat===repeat)));
 const realPass=r=>r.pass===true&&r.intentPass===true&&r.argumentsPass===true&&r.inference?.source==='llama'&&r.modelCalls>0&&r.httpStatus===200&&r.executionState==='completed';
 const passed=rows.filter(realPass).length;
 const actionCoverage=travelerActions.every(action=>rows.filter(row=>row.expected?.includes(action.id)).length>=2);
 const families=Object.fromEntries([...new Set(rows.map(r=>r.family))].map(f=>{const all=rows.filter(r=>r.family===f);return [f,{total:all.length,passed:all.filter(realPass).length,accuracy:all.filter(realPass).length/all.length}];}));
 return {current,complete,actionCoverage,total:rows.length,passed,accuracy:passed/Math.max(rows.length,1),families,pass:current&&complete&&actionCoverage&&report?.acceptancePassed===true&&passed/rows.length>=.95&&Object.values(families).every(f=>f.accuracy>=.9)&&!rows.some(r=>r.executionState==='failed')};
}
