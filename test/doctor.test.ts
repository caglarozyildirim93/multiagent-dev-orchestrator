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
