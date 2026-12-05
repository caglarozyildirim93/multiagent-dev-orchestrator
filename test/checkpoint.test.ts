import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialCheckpoint,createCheckpointWriter,inspectCheckpoint} from '../src/checkpoint.ts';
import {parseConfig} from '../src/config.ts';
const config=parseConfig({});
const revision='a'.repeat(40);
const tasks=[{id:'a',goal:'private goal',role:'implementation'},{id:'b',goal:'review',role:'review',dependsOn:['a']}];
test('writes private metadata and previews interrupted tasks without replay',()=>{
 const dir=mkdtempSync(join(tmpdir(),'checkpoint-test-'));
 try{
  const initial=initialCheckpoint(tasks,config,revision);
  const writer=createCheckpointWriter(dir,initial);
  writer.save([{id:'a',status:'succeeded'},{id:'b',status:'running'}]);
  assert.ok(!readFileSync(writer.path,'utf8').includes('private goal'));
  assert.deepEqual(inspectCheckpoint(writer.path,tasks,config,revision),{mode:'recovery-preview',completed:['a'],reviewRequired:['b'],notStarted:[],automaticResume:false});
  assert.throws(()=>inspectCheckpoint(writer.path,tasks,config,'b'.repeat(40)),/match/);
  assert.throws(()=>inspectCheckpoint(writer.path,tasks,parseConfig({timeoutMs:100}),revision),/match/);
  writer.save([{id:'a',status:'failed'},{id:'b',status:'succeeded'}]);
  assert.throws(()=>inspectCheckpoint(writer.path,tasks,config,revision),/Inconsistent/);
  writeFileSync(writer.path,'broken');assert.throws(()=>inspectCheckpoint(writer.path,tasks,config,revision));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('rejects incomplete, duplicate and unknown snapshots without replacing valid state',()=>{
 const dir=mkdtempSync(join(tmpdir(),'checkpoint-validation-'));
 try{
  const writer=createCheckpointWriter(dir,initialCheckpoint(tasks,config,revision));
  const before=readFileSync(writer.path,'utf8');
  assert.throws(()=>writer.save([{id:'a',status:'running'}]),/Incomplete/);
  assert.throws(()=>writer.save([{id:'a',status:'running'},{id:'a',status:'pending'}]),/Invalid/);
  assert.throws(()=>writer.save([{id:'a',status:'running'},{id:'unknown',status:'pending'}]),/Invalid/);
  assert.equal(readFileSync(writer.path,'utf8'),before);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import {createHandoff,verifyHandoff,createHandoffStore,loadHandoff} from '../src/handoff.ts';
test('handoff requires consent and verifies bounded masked output and identity',()=>{
 const run='a'.repeat(64);
 assert.throws(()=>createHandoff(run,'a','secret=private',100,false),/approval/);
 const h=createHandoff(run,'a','secret=private',100,true);
 assert.equal(verifyHandoff(h,run,'a',100),'secret=[REDACTED]');
 assert.throws(()=>verifyHandoff({...h,output:'changed'},run,'a',100),/integrity/);
 assert.throws(()=>verifyHandoff(h,run,'b',100),/identity/);
 assert.throws(()=>verifyHandoff(h,'b'.repeat(64),'a',100),/identity/);
 assert.throws(()=>verifyHandoff(h,run,'a',1),/integrity/);
 assert.equal(createHandoff(run,'a','abcdef',3,true).output,'abc');
});

test('handoff store reloads masked output and rejects overwrite or corruption',()=>{
 const dir=mkdtempSync(join(tmpdir(),'handoff-store-'));
 const run='a'.repeat(64);
 try{
  assert.throws(()=>createHandoffStore(dir,run,100,false),/approval/);
  const store=createHandoffStore(dir,run,100,true);
  store.save('a','secret=private');
  assert.equal(loadHandoff(store.folder,run,'a',100),'secret=[REDACTED]');
  assert.throws(()=>store.save('a','replacement'));
  assert.equal(loadHandoff(store.folder,run,'a',100),'secret=[REDACTED]');
  assert.throws(()=>loadHandoff(store.folder,run,'../escape',100),/identity/);
  assert.throws(()=>loadHandoff(store.folder,run,'missing',100));
  writeFileSync(join(store.folder,'a.json'),'{}');
  assert.throws(()=>loadHandoff(store.folder,run,'a',100),/integrity/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

import {rankModels} from '../src/model-routing.ts';
test('model ranking excludes unavailable and exhausted candidates and exposes unknown evidence',()=>{
 const base={provider:'codex' as const,available:true,fit:{implementation:1}};
 const ranked=rankModels('implementation',[
  {...base,model:'unknown'},
  {...base,model:'measured',success:1,quota:1,economy:1,speed:1},
  {...base,model:'exhausted',quotaExhausted:true},
  {...base,model:'offline',available:false}
 ]);
 assert.deepEqual(ranked.map(r=>r.model),['measured','unknown']);
 assert.equal(ranked[0].score,100);
 assert.equal(ranked[1].score,65);
 assert.equal(ranked[1].evidenceWeight,30);
 assert.throws(()=>rankModels('implementation',[{...base,model:'bad',success:2}]),/metric/);
 assert.throws(()=>rankModels('implementation',[{...base,model:'same'},{...base,model:'same'}]),/Duplicate/);
});
