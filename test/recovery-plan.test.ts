import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseConfig} from '../src/config.ts';
import {initialCheckpoint,createCheckpointWriter} from '../src/checkpoint.ts';
import {planRecovery} from '../src/recovery-plan.ts';
const config=parseConfig({});
const revision='a'.repeat(40);
const tasks=[{id:'a',goal:'Design',role:'architecture'},{id:'b',goal:'Build',role:'implementation',dependsOn:['a']},{id:'c',goal:'Review',role:'review',dependsOn:['b']}];
test('continuation graph excludes completed tasks and requires acknowledgement of uncertain tasks',()=>{
 const dir=mkdtempSync(join(tmpdir(),'recovery-plan-'));
 try{
  const w=createCheckpointWriter(dir,initialCheckpoint(tasks,config,revision));
  w.save([{id:'a',status:'succeeded'},{id:'b',status:'running'},{id:'c',status:'pending'}]);
  assert.equal(planRecovery(w.path,tasks,config,revision).ready,false);
  assert.throws(()=>planRecovery(w.path,tasks,config,revision,['a']));
  const result=planRecovery(w.path,tasks,config,revision,['b']);
  assert.equal(result.execution,false);
  assert.deepEqual(result.tasks.map(t=>[t.id,t.dependsOn]),[['b',[]],['c',['b']]]);
  assert.throws(()=>planRecovery(w.path,tasks,config,'b'.repeat(40),['b']));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('completed graph has no continuation tasks',()=>{
 const dir=mkdtempSync(join(tmpdir(),'recovery-plan-'));
 try{
  const w=createCheckpointWriter(dir,initialCheckpoint(tasks,config,revision));
  w.save(tasks.map(t=>({id:t.id,status:'succeeded'})));
  assert.deepEqual(planRecovery(w.path,tasks,config,revision).tasks,[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
