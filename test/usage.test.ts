import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeUsage} from '../src/usage.ts';
const a={id:'a',provider:'codex',model:'example',inputTokens:1000000,outputTokens:500000};
const p={provider:'codex',model:'example',inputPerMillion:2,outputPerMillion:4};
test('computes estimated cost from supplied rates and measured counts',()=>{
 const r=summarizeUsage([a],[p]);assert.equal(r.totalEstimatedCostUsd,4);assert.equal(r.inputTokens,1000000);assert.equal(r.pricedEntries,1);
});
test('unknown prices never become zero-cost entries',()=>{
 const r=summarizeUsage([a,{...a,id:'b',model:'unknown'}],[p]);assert.equal(r.totalEstimatedCostUsd,null);assert.equal(r.knownEstimatedCostUsd,4);assert.equal(r.unpricedEntries,1);
});
test('rejects invalid counts, duplicate IDs and rates',()=>{
 assert.throws(()=>summarizeUsage([a,a],[p]));assert.throws(()=>summarizeUsage([a],[p,p]));assert.throws(()=>summarizeUsage([{...a,inputTokens:-1}],[p]));assert.throws(()=>summarizeUsage([a],[{...p,inputPerMillion:NaN}]));
});
