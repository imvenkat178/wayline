import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// Cover all transitive server/registry code, including storage, schema validation,
// provider adapters and migrations added after the original acceptance runner.
export function evaluationCodeHashes() {
 const files=['scripts/evaluate-local-llama.mjs','scripts/evaluate-local-journeys.mjs','scripts/evaluationSources.mjs',
  ...readdirSync('scripts').filter(p=>/^critical.*\.mjs$/.test(p)).map(p=>'scripts/'+p)];
 for(const root of ['server','shared','tests/helpers']) {
  for(const file of readdirSync(root,{recursive:true}))if(/\.(?:mjs|json)$/.test(file))files.push(join(root,file).replaceAll('\\','/'));
 }
 return Object.fromEntries([...new Set(files)].sort().map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
}
export function evidenceMatchesCurrentCode(report) {
 if(!report?.finishedAt||report.codeUnchanged!==true||!report.codeHashes)return false;
 const current=evaluationCodeHashes();
 return Object.keys(current).length===Object.keys(report.codeHashes).length&&Object.entries(current).every(([p,h])=>report.codeHashes[p]===h);
}
