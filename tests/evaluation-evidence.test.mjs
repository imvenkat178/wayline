import test from 'node:test';
import assert from 'node:assert/strict';
import {travelerActions} from '../shared/travelerActions.mjs';
import {testEvidence,modelEvidence} from '../scripts/evaluationResults.mjs';
import {evaluationCodeHashes,evidenceMatchesCurrentCode} from '../scripts/evaluationSources.mjs';

test('acceptance rejects stale or incomplete source evidence',()=>{
 const codeHashes=evaluationCodeHashes(),report={finishedAt:new Date().toISOString(),codeUnchanged:true,codeHashes};
 assert.equal(evidenceMatchesCurrentCode(report),true);
 assert.equal(evidenceMatchesCurrentCode({...report,codeHashes:{...codeHashes,'server/store.mjs':'old'}}),false);
 assert.equal(evidenceMatchesCurrentCode({...report,codeHashes:{'server/server.mjs':codeHashes['server/server.mjs']}}),false);
});
test('deterministic evidence permits only the explicitly unavailable optional Redis integration',()=>{
 assert.equal(testEvidence('tests 750\npass 749\nfail 0\nskipped 1\nTEST_REDIS_URL is not set').pass,true);
 assert.equal(testEvidence('tests 750\npass 749\nfail 0\nskipped 1').pass,false);
 assert.equal(testEvidence('tests 750\npass 749\nfail 1\nskipped 0').pass,false);
 assert.equal(testEvidence('').pass,false);
});
test('corpus acceptance requires 200 distinct cases twice and measured Llama calls',()=>{
 const results=Array.from({length:200},(_,i)=>[1,2].map(repeat=>({id:'case-'+i,repeat,family:travelerActions[i%travelerActions.length].family,expected:[travelerActions[i%travelerActions.length].id],pass:true,intentPass:true,argumentsPass:true,inference:{source:'llama'},modelCalls:1,httpStatus:200,executionState:'completed'}))).flat();
 const report={results,requestedRepeats:2,acceptancePassed:true};
 assert.equal(modelEvidence(report,true).pass,true);
 assert.equal(modelEvidence(report,false).pass,false);
 assert.equal(modelEvidence({...report,results:[...results.slice(1),results[1]]},true).pass,false);
 assert.equal(modelEvidence({...report,results:results.map(r=>({...r,inference:{source:'fallback'}}))},true).pass,false);
 assert.equal(modelEvidence({...report,results:results.slice(0,399)},true).pass,false);
});
