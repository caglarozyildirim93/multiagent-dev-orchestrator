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
