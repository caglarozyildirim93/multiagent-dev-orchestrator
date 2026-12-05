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

import {applyCostPolicy} from '../src/cost-routing.ts';
import {previewReasoningRouting} from '../src/reasoning.ts';
import {ModelCapabilityRegistry} from '../src/model-capabilities.ts';
import {parseConfig} from '../src/config.ts';
import {doctor} from '../src/doctor.ts';
test('cost policy preserves exclusions and treats unknown prices as unknown',()=>{
 const candidates=[{provider:'codex' as const,model:'example',available:true,fit:{implementation:1}},{provider:'claude' as const,model:'example',available:true,fit:{implementation:0.5}}];
 const price={provider:'codex' as const,model:'example',inputPerMillion:2,outputPerMillion:4};
 const policy={inputTokens:1000000,outputTokens:500000,maxCostUsd:4,pricing:[price]};
 const result=applyCostPolicy(candidates,policy);
 assert.equal(result[0].evidence.estimatedCostUsd,4);
 assert.equal(result[0].candidate.available,true);
 assert.equal(result[1].evidence.estimatedCostUsd,null);
 assert.equal(result[1].candidate.available,false);
 assert.equal(applyCostPolicy(candidates,{...policy,maxCostUsd:3})[0].candidate.available,false);
 assert.equal(applyCostPolicy(candidates,{...policy,allowUnknownPrice:true})[1].candidate.economy,undefined);
 assert.equal(applyCostPolicy([{...candidates[0],available:false}],policy)[0].candidate.available,false);
 assert.throws(()=>applyCostPolicy(candidates,{...policy,inputTokens:-1}),/Invalid/);
 assert.throws(()=>applyCostPolicy([candidates[0],candidates[0]],policy),/Duplicate/);
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const registry=new ModelCapabilityRegistry(candidates.map(c=>({provider:c.provider,model:c.model,reasoning:['high'],source:'configured'})));
 const preview=previewReasoningRouting(config,'implementation',candidates,registry,{complexity:'complex',risk:'low'},{},diagnostics,[],undefined,policy);
 assert.deepEqual(preview.ranked.map(c=>[c.provider,c.reasoning]),[['codex','high']]);
 const quota={provider:'codex' as const,remaining:0,limit:100,unit:'requests' as const,observedAt:100,source:'observed' as const};
 assert.equal(previewReasoningRouting(config,'implementation',candidates,registry,{complexity:'complex',risk:'low'},{},diagnostics,[],{snapshots:[quota],now:150,maxAgeMs:100},policy).decision,'no-eligible-model');
});

import {applyPerformanceEvidence} from '../src/performance-routing.ts';
test('adaptive performance uses role-specific fresh evidence and preserves eligibility',()=>{
 const inventory=[{provider:'codex' as const,model:'example',available:true,fit:{implementation:0.5}},{provider:'claude' as const,model:'example',available:true,fit:{implementation:0.5}}];
 const sample={id:'a',provider:'codex' as const,model:'example',role:'implementation' as const,observedAt:100,outcome:'passed' as const,durationMs:100};
 const policy={samples:[sample,{...sample,id:'b',review:'failed' as const},{...sample,id:'c',outcome:'cancelled' as const},{...sample,id:'d',role:'review' as const},{...sample,id:'e',observedAt:1}],now:150,maxAgeMs:100,targetDurationMs:50,minSamples:2};
 const result=applyPerformanceEvidence('implementation',inventory,policy);
 assert.equal(result[0].evidence.samples,2);
 assert.equal(result[0].candidate.success,0.5);
 assert.equal(result[0].candidate.speed,0.5);
 assert.equal(result[1].candidate.success,undefined);
 assert.equal(applyPerformanceEvidence('implementation',inventory,{...policy,minSamples:3})[0].candidate.success,undefined);
 assert.throws(()=>applyPerformanceEvidence('implementation',inventory,{...policy,samples:[sample,sample]}),/duplicate/);
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const registry=new ModelCapabilityRegistry(inventory.map(c=>({provider:c.provider,model:c.model,reasoning:['high'],source:'configured'})));
 const preview=previewReasoningRouting(config,'implementation',[{...inventory[0],quotaExhausted:true},inventory[1]],registry,{complexity:'complex',risk:'low'},{},diagnostics,[],undefined,undefined,policy);
 assert.deepEqual(preview.ranked.map(c=>c.provider),['claude']);
 assert.equal(preview.performanceEvidence?.[0].samples,2);
 assert.equal(preview.execution,false);
});

import {previewModelSwitch} from '../src/model-switching.ts';
test('model switching only falls back on confirmed pre-launch ENOENT',()=>{
 const inventory=[{provider:'codex' as const,model:'first',available:true,fit:{implementation:1}},{provider:'codex' as const,model:'second',available:true,fit:{implementation:0.9}},{provider:'claude' as const,model:'third',available:true,fit:{implementation:0.5}}];
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const registry=new ModelCapabilityRegistry(inventory.map(c=>({provider:c.provider,model:c.model,reasoning:['high'],source:'configured'})));
 const preview=previewReasoningRouting(config,'implementation',inventory,registry,{complexity:'complex',risk:'low'},{},diagnostics);
 const attempt={provider:'codex' as const,model:'first',status:'spawn_error',launchErrorCode:'ENOENT'};
 assert.equal(previewModelSwitch(preview).target?.model,'first');
 assert.equal(previewModelSwitch(preview,[attempt],true).target?.model,'third');
 assert.equal(previewModelSwitch(preview,[attempt]).decision,'failover-disabled');
 assert.equal(previewModelSwitch(preview,[attempt],true,1).decision,'attempt-limit');
 for(const status of ['failed','timeout','cancelled','output_limit','unknown']){
  assert.equal(previewModelSwitch(preview,[{...attempt,status}],true).decision,'review-required');
 }
 assert.equal(previewModelSwitch(preview,[{...attempt,launchErrorCode:'EACCES'}],true).decision,'review-required');
 assert.equal(previewModelSwitch(preview,[{...attempt,status:'succeeded'}],true).decision,'completed');
 assert.equal(previewModelSwitch({...preview,ranked:[]}).decision,'no-eligible-model');
 assert.equal(previewModelSwitch(preview,[attempt],true).execution,false);
 assert.throws(()=>previewModelSwitch(preview,[],true,0),/budget/);
});
