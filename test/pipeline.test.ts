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

test('opt-in failover only after missing executable and records actual provider',async()=>{
 const repo=mkdtempSync(join(tmpdir(),'failover-test-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
 const workspaces:string[]=[];
 try{
  git(['init']);git(['config','user.name','Test']);git(['config','user.email','test@example.invalid']);
  writeFileSync(join(repo,'sample.txt'),'base');git(['add','.']);git(['commit','-m','base']);
  const config=parseConfig({providers:['claude','codex']});
  for(const allowFailover of [false,true]){
   const calls:string[]=[];
   const result=await runPipeline([task('a')],config,repo,{execute:true,allowFailover,processRunner:async(cmd,_args,o):Promise<ProcessResult>=>{
    if(!workspaces.includes(o.cwd))workspaces.push(o.cwd);
    calls.push(cmd);
    return {status:cmd==='claude'?'spawn_error':'succeeded',launchErrorCode:cmd==='claude'?'ENOENT':undefined,exitCode:cmd==='claude'?null:0,stdout:'',stderr:'',durationMs:1};
   }});
   assert.deepEqual(calls,allowFailover?['claude','codex']:['claude']);
   assert.equal(result.tasks[0].status,allowFailover?'succeeded':'failed');
   assert.equal(result.tasks[0].provider,allowFailover?'codex':'claude');
  }
  const calls:string[]=[];
  const failed=await runPipeline([task('a')],config,repo,{execute:true,allowFailover:true,processRunner:async(cmd,_args,o):Promise<ProcessResult>=>{
   workspaces.push(o.cwd);calls.push(cmd);
   return {status:'failed',exitCode:1,stdout:'',stderr:'quota exceeded',durationMs:1};
  }});
  assert.deepEqual(calls,['claude']);assert.equal(failed.tasks[0].status,'failed');
 }finally{
  for(const w of workspaces){git(['worktree','remove','--force','--',w]);rmSync(join(w,'..'),{recursive:true,force:true});}
  rmSync(repo,{recursive:true,force:true});
 }
});

import {ModelCapabilityRegistry} from '../src/model-capabilities.ts';
import {doctor} from '../src/doctor.ts';
import {compileModelCommand} from '../src/model-command.ts';
test('model command compiler uses bounded explicit arguments and rejects unsupported providers',()=>{
 assert.deepEqual(compileModelCommand({provider:'codex',model:'example',reasoning:'extra-high'},'--goal','',100),['codex','exec','--model','example','-c','model_reasoning_effort="xhigh"','--','--goal']);
 assert.throws(()=>compileModelCommand({provider:'codex',model:'--unsafe',reasoning:'high'},'goal','',100),/Invalid/);
 assert.throws(()=>compileModelCommand({provider:'claude',model:'example',reasoning:'high'},'goal','',100),/not supported/);
});
test('opt-in pipeline routing enforces model selection and records actual target',async()=>{
 const repo=mkdtempSync(join(tmpdir(),'model-pipeline-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
 const workspaces:string[]=[];
 try{
  git(['init']);git(['config','user.name','Test']);git(['config','user.email','test@example.invalid']);
  writeFileSync(join(repo,'sample.txt'),'base');git(['add','.']);git(['commit','-m','base']);
  const config=parseConfig({providers:['claude','codex']});
  const inventory=[{provider:'codex' as const,model:'example',available:true,fit:{implementation:1}}];
  const registry=new ModelCapabilityRegistry([{provider:'codex',model:'example',reasoning:['high'],source:'configured'}]);
  const diagnostics=doctor({PATH:''});
  diagnostics.providers=diagnostics.providers.map(p=>({...p,status:'found'}));
  const routing={forTask:()=>({inventory,registry,diagnostics,policy:{complexity:'complex' as const,risk:'low' as const}})};
  const calls:string[][]=[];
  const result=await runPipeline([task('a')],config,repo,{execute:true,routing,processRunner:async(cmd,args,o):Promise<ProcessResult>=>{
   calls.push([cmd,...args]);workspaces.push(o.cwd);
   return {status:'succeeded',exitCode:0,stdout:'',stderr:'',durationMs:1};
  }});
  assert.equal(result.tasks[0].status,'succeeded');
  assert.equal(result.tasks[0].provider,'codex');
  assert.equal(result.processes[0].model,'example');
  assert.equal(result.processes[0].reasoning,'high');
  assert.deepEqual(calls[0],['codex','exec','--model','example','-c','model_reasoning_effort="high"','--','Task a']);
  const blocked=await runPipeline([task('a')],parseConfig({providers:['claude','codex'],routing:{implementation:['claude']}}),repo,{execute:true,routing,processRunner:async()=>{throw new Error('unexpected execution');}});
  workspaces.push(blocked.workspace);
  assert.equal(blocked.tasks[0].status,'failed');
  assert.equal(blocked.processes.length,0);
 }finally{
  for(const w of new Set(workspaces)){git(['worktree','remove','--force','--',w]);rmSync(join(w,'..'),{recursive:true,force:true});}
  rmSync(repo,{recursive:true,force:true});
 }
});
