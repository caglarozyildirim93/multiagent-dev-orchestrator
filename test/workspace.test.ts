import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,unlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {WorkspaceManager,verifyRetainedWorkspace} from '../src/workspace.ts';
test('isolates tasks and refuses to discard changes',()=>{
 const repo=mkdtempSync(join(tmpdir(),'orchestrator-test-'));
 const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
 let manager:WorkspaceManager|undefined;
 let a:string|undefined,b:string|undefined;
 try{
  git(['init']);git(['config','user.name','Test']);git(['config','user.email','test@example.invalid']);
  writeFileSync(join(repo,'sample.txt'),'base');git(['add','.']);git(['commit','-m','base']);
  manager=new WorkspaceManager(repo);
  const first=manager.create('a');a=first.path;b=manager.create('b').path;
  assert.equal(verifyRetainedWorkspace(repo,a,first.baseCommit).baseCommit,first.baseCommit);
  assert.throws(()=>verifyRetainedWorkspace(repo,repo,first.baseCommit),/separate/);
  assert.throws(()=>verifyRetainedWorkspace(repo,a!,'0'.repeat(40)),/revision/);
  assert.throws(()=>verifyRetainedWorkspace(repo,a!,'invalid'),/Invalid/);
  assert.notEqual(a,b);
  assert.throws(()=>manager!.create('../escape'));
  assert.throws(()=>manager!.create('a'));
  writeFileSync(join(a,'sample.txt'),'changed');
  assert.equal(readFileSync(join(b,'sample.txt'),'utf8'),'base');
  assert.equal(verifyRetainedWorkspace(repo,a,first.baseCommit).baseCommit,first.baseCommit);
  assert.equal(readFileSync(join(a,'sample.txt'),'utf8'),'changed');
  assert.equal(readFileSync(join(repo,'sample.txt'),'utf8'),'base');
  assert.throws(()=>manager!.remove('a'));
  assert.throws(()=>manager!.close());
  writeFileSync(join(a,'sample.txt'),'base');
  writeFileSync(join(a,'extra.txt'),'keep');
  assert.throws(()=>manager!.remove('a'));
  unlinkSync(join(a,'extra.txt'));
  manager.remove('a');a=undefined;
  manager.remove('b');b=undefined;
  manager.close();
  assert.throws(()=>manager!.create('later'));
 }finally{
  // Only disposable test fixtures may be forcibly removed.
  for(const path of [a,b])if(path)try{git(['worktree','remove','--force','--',path]);}catch{}
  try{manager?.close();}catch{}
  rmSync(repo,{recursive:true,force:true});
 }
});
