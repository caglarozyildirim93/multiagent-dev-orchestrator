import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,delimiter} from 'node:path';
import {inspectLauncher,doctor} from '../src/doctor.ts';
test('finds a launcher without executing it and ignores relative PATH entries',()=>{
 const dir=mkdtempSync(join(tmpdir(),'doctor-'));
 try{
  const file=join(dir,process.platform==='win32'?'sample.exe':'sample');
  writeFileSync(file,'not an executable program');chmodSync(file,0o700);
  assert.equal(inspectLauncher('sample',{PATH:dir}).status,'found');
  assert.equal(inspectLauncher('sample',{PATH:'.'+delimiter+'relative'}).status,'not_found');
  assert.throws(()=>inspectLauncher('../sample',{PATH:dir}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Windows batch wrappers are reported as unsupported',()=>{
 if(process.platform!=='win32')return;
 const dir=mkdtempSync(join(tmpdir(),'doctor-wrapper-'));
 try{writeFileSync(join(dir,'sample.cmd'),'@echo off');assert.equal(inspectLauncher('sample',{Path:dir}).status,'unsupported_wrapper');}
 finally{rmSync(dir,{recursive:true,force:true});}
});
test('doctor never claims authentication or execution',()=>{
 const r=doctor({PATH:''});assert.equal(r.execution,false);assert.equal(r.authenticationChecked,false);assert.equal(r.providers.length,4);
});

import {previewModelDiscovery} from '../src/model-discovery.ts';
import {parseConfig} from '../src/config.ts';
test('model discovery composes launcher and role policy without executing providers',()=>{
 const config=parseConfig({providers:['codex','claude','gemini'],routing:{review:['claude','gemini']}});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:p.id==='gemini'?'unsupported_wrapper':'found'}));
 const inventory=(['codex','claude','gemini','opencode'] as const).map(provider=>({provider,model:'example',available:true,fit:{review:1}}));
 const preview=previewModelDiscovery(config,'review',inventory,diagnostics);
 assert.deepEqual(preview.ranked.map(p=>p.provider),['claude']);
 assert.equal(preview.execution,false);
 assert.equal(preview.authenticationChecked,false);
 assert.equal(preview.entitlementChecked,false);
 assert.equal(preview.source,'caller-supplied');
 assert.deepEqual(previewModelDiscovery(config,'review',inventory,diagnostics,['claude']).ranked,[]);
 assert.deepEqual(previewModelDiscovery(config,'review',inventory,doctor({PATH:''})).ranked,[]);
});

import {ModelCapabilityRegistry} from '../src/model-capabilities.ts';
test('capability requirements exclude unknown and insufficient candidates before ranking',()=>{
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const inventory=[
  {provider:'codex' as const,model:'example',available:true,fit:{review:0.4}},
  {provider:'claude' as const,model:'example',available:true,fit:{review:1}},
  {provider:'codex' as const,model:'unknown',available:true,fit:{review:1}}
 ];
 const record={provider:'codex',model:'example',contextTokens:10000,reasoning:['medium','high'],toolCalling:true,source:'configured'};
 const registry=new ModelCapabilityRegistry([record,{provider:'claude',model:'example',contextTokens:5000,source:'configured'}]);
 const requirements={minContextTokens:8000,reasoning:'high' as const,toolCalling:true};
 const ranked=previewModelDiscovery(config,'review',inventory,diagnostics,[],{registry,requirements}).ranked;
 assert.deepEqual(ranked.map(r=>r.provider+':'+r.model),['codex:example']);
 assert.equal(registry.matches('codex','example',{structuredOutput:true}),false);
 assert.equal(registry.matches('codex','example',{minContextTokens:10001}),false);
 assert.equal(Object.isFrozen(registry.get('codex','example')?.reasoning),true);
 assert.throws(()=>new ModelCapabilityRegistry([record,record]),/Duplicate/);
 assert.throws(()=>new ModelCapabilityRegistry([{...record,model:'--flag'}]),/identity/);
 assert.throws(()=>new ModelCapabilityRegistry([{...record,contextTokens:0}]),/capacity/);
 assert.throws(()=>new ModelCapabilityRegistry([{...record,reasoning:['unverified']}]),/reasoning/);
 assert.throws(()=>new ModelCapabilityRegistry([{...record,args:['--unsafe']}]),/Unknown/);
});

import {reasoningTarget,previewReasoningRouting} from '../src/reasoning.ts';
test('reasoning policy preserves risk floors and explicit budget caps',()=>{
 assert.equal(reasoningTarget('documentation',{complexity:'simple',risk:'low'}).minimum,'low');
 assert.equal(reasoningTarget('review',{complexity:'simple',risk:'low'}).minimum,'medium');
 assert.equal(reasoningTarget('implementation',{complexity:'simple',risk:'critical'}).minimum,'extra-high');
 assert.equal(reasoningTarget('implementation',{complexity:'complex',risk:'low',maxLevel:'medium'}).blocked,true);
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const inventory=[
  {provider:'codex' as const,model:'example',available:true,fit:{implementation:1}},
  {provider:'claude' as const,model:'example',available:true,fit:{implementation:0.5}}
 ];
 const registry=new ModelCapabilityRegistry([
  {provider:'codex',model:'example',reasoning:['low','medium'],source:'configured'},
  {provider:'claude',model:'example',reasoning:['medium','extra-high'],source:'configured'}
 ]);
 const preview=previewReasoningRouting(config,'implementation',inventory,registry,{complexity:'complex',risk:'low'},{},diagnostics);
 assert.deepEqual(preview.ranked.map(r=>[r.provider,r.reasoning]),[['claude','extra-high']]);
 assert.equal(preview.execution,false);
 assert.equal(previewReasoningRouting(config,'implementation',inventory,registry,{complexity:'complex',risk:'low',maxLevel:'high'},{},diagnostics).decision,'no-eligible-model');
 assert.equal(previewReasoningRouting(config,'implementation',inventory,registry,{complexity:'complex',risk:'low',maxLevel:'medium'},{},diagnostics).target.blocked,true);
 assert.equal(previewReasoningRouting(config,'implementation',inventory,registry,{complexity:'standard',risk:'low'},{},diagnostics,['codex']).ranked[0].reasoning,'medium');
});

import {applyQuotaSnapshots} from '../src/quota.ts';
test('quota policy separates observed limits from estimates and expired evidence',()=>{
 const candidates=[{provider:'codex' as const,model:'example',available:true,fit:{implementation:1}},{provider:'claude' as const,model:'example',available:true,fit:{implementation:0.5}}];
 const base={provider:'codex' as const,remaining:0,limit:100,unit:'requests' as const,observedAt:100,resetAt:200,source:'observed' as const};
 const fresh=applyQuotaSnapshots(candidates,[base],150,100);
 assert.equal(fresh[0].candidate.quotaExhausted,true);
 assert.equal(fresh[0].candidate.quota,0);
 assert.equal(fresh[1].candidate.quota,undefined);
 const estimated=applyQuotaSnapshots(candidates,[{...base,source:'estimated'}],150,100)[0];
 assert.equal(estimated.candidate.quotaExhausted,false);
 assert.equal(estimated.candidate.quota,undefined);
 assert.equal(estimated.evidence.advisoryFraction,0);
 const expired=applyQuotaSnapshots(candidates,[base],200,100)[0];
 assert.equal(expired.candidate.quota,undefined);
 assert.equal(expired.evidence.stale,1);
 assert.equal(applyQuotaSnapshots(candidates,[base],150,20)[0].candidate.quotaExhausted,false);
 assert.throws(()=>applyQuotaSnapshots(candidates,[base,base],150,100),/Duplicate/);
 assert.throws(()=>applyQuotaSnapshots(candidates,[{...base,remaining:101}],150,100),/Invalid/);
});

test('quota-aware reasoning routing excludes exhausted models without weakening effort floors',()=>{
 const config=parseConfig({providers:['codex','claude']});
 const diagnostics=doctor({PATH:''});
 diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
 const inventory=[
  {provider:'codex' as const,model:'example',available:true,fit:{implementation:1}},
  {provider:'claude' as const,model:'example',available:true,fit:{implementation:0.5}}
 ];
 const registry=new ModelCapabilityRegistry(inventory.map(c=>({provider:c.provider,model:c.model,reasoning:['high'],source:'configured'})));
 const policy={complexity:'complex' as const,risk:'low' as const};
 const quota={provider:'codex' as const,remaining:0,limit:100,unit:'tokens' as const,observedAt:100,resetAt:200,source:'observed' as const};
 const preview=previewReasoningRouting(config,'implementation',inventory,registry,policy,{},diagnostics,[],{snapshots:[quota],now:150,maxAgeMs:100});
 assert.deepEqual(preview.ranked.map(c=>[c.provider,c.reasoning]),[['claude','high']]);
 assert.equal(preview.quotaEvidence?.[0].exhausted,true);
 assert.equal(preview.execution,false);
 const expired=previewReasoningRouting(config,'implementation',inventory,registry,policy,{},diagnostics,[],{snapshots:[quota],now:200,maxAgeMs:100});
 assert.equal(expired.ranked[0].provider,'codex');
 assert.equal(expired.quotaEvidence?.[0].stale,1);
 const blocked=previewReasoningRouting(config,'implementation',inventory,registry,{...policy,maxLevel:'medium'},{},diagnostics,[],{snapshots:[quota],now:150,maxAgeMs:100});
 assert.equal(blocked.decision,'no-eligible-model');
});
