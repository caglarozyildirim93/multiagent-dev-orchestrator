import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runParallel} from '../src/parallel.ts';
import {parseConfig} from '../src/config.ts';
const task=(id:string,dependsOn:string[]=[])=>({id,goal:'Task '+id,role:'implementation',dependsOn});
test('rejects dependent tasks and missing approval before filesystem effects',async()=>{
 const c=parseConfig({});
 await assert.rejects(runParallel([task('a'),task('b',['a'])],c,'missing',{execute:true,maxConcurrency:2}),/independent/);
 await assert.rejects(runParallel([task('a')],c,'missing',{execute:false,maxConcurrency:2}),/approval/);
});
test('overlaps independent tasks without sharing writes',async()=>{
 const repo=mkdtempSync(join(tmpdir(),'parallel-test-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
 const paths:string[]=[];
 let active=0,peak=0;
 let release!:()=>void;
 const gate=new Promise<void>(r=>{release=r;});
 try{
  git(['init']);git(['config','user.name','Test']);git(['config','user.email','test@example.invalid']);
  writeFileSync(join(repo,'sample.txt'),'base');git(['add','.']);git(['commit','-m','base']);
  const result=await runParallel([task('a'),task('b'),task('c')],parseConfig({}),repo,{execute:true,maxConcurrency:2,processRunner:async(_cmd,args,o)=>{
   paths.push(o.cwd);active++;peak=Math.max(peak,active);
   assert.equal(readFileSync(join(o.cwd,'sample.txt'),'utf8'),'base');
   writeFileSync(join(o.cwd,'sample.txt'),args.at(-1)!);
   if(active===2)release();
   const timer=setTimeout(release,2000);
   await gate;clearTimeout(timer);active--;
   return {status:'succeeded',exitCode:0,stdout:'',stderr:'',durationMs:1};
  }});
  assert.equal(peak,2);assert.equal(new Set(paths).size,3);
  assert.deepEqual(result.tasks.map(t=>t.status),['succeeded','succeeded','succeeded']);
  assert.equal(readFileSync(join(repo,'sample.txt'),'utf8'),'base');
 }finally{
  for(const p of paths)git(['worktree','remove','--force','--',p]);
  if(paths.length)rmSync(join(paths[0],'..'),{recursive:true,force:true});
  rmSync(repo,{recursive:true,force:true});
 }
});
