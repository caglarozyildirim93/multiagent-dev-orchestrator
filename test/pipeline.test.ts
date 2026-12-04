import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runPipeline} from '../src/pipeline.ts';
import {parseConfig} from '../src/config.ts';
import type {ProcessResult} from '../src/process.ts';
const task=(id:string,dependsOn:string[]=[])=>({id,goal:'Task '+id,role:'implementation',dependsOn});
test('explicit approval and validation precede execution',async()=>{
 const config=parseConfig({});
 await assert.rejects(runPipeline([task('a')],config,'missing',{execute:false}),/approval/);
 await assert.rejects(runPipeline([task('a',['a'])],config,'missing',{execute:true}),/dependency/);
});
test('sequential tasks share dedicated workspace and bounded handoff',async()=>{
 const repo=mkdtempSync(join(tmpdir(),'pipeline-test-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
 let workspace:string|undefined;
 try{
  git(['init']);git(['config','user.name','Test']);git(['config','user.email','test@example.invalid']);
  writeFileSync(join(repo,'sample.txt'),'base');git(['add','.']);git(['commit','-m','base']);
  const calls:string[][]=[];
  const result=await runPipeline([task('a'),task('b',['a']),task('c',['b'])],parseConfig({contextLimit:100}),repo,{execute:true,processRunner:async(_cmd,args,o):Promise<ProcessResult>=>{
   workspace=o.cwd;calls.push([...args]);
   if(calls.length===1)writeFileSync(join(o.cwd,'sample.txt'),'edited');
   else assert.equal(readFileSync(join(o.cwd,'sample.txt'),'utf8'),'edited');
   return {status:calls.length===2?'failed':'succeeded',exitCode:calls.length===2?1:0,stdout:'handoff',stderr:'private',durationMs:1};
  }});
  assert.deepEqual(result.tasks.map(t=>t.status),['succeeded','failed','blocked']);
  assert.equal(calls.length,2);assert.match(calls[1].join(' '),/handoff/);
  assert.equal(readFileSync(join(repo,'sample.txt'),'utf8'),'base');
  assert.ok(!JSON.stringify(result).includes('private'));
 }finally{
  if(workspace){git(['worktree','remove','--force','--',workspace]);rmSync(join(workspace,'..'),{recursive:true,force:true});}
  rmSync(repo,{recursive:true,force:true});
 }
});
