import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {selectFileContext} from '../src/file-context.ts';
test('selects matching tracked source files within budget and skips duplicates and sensitive paths',()=>{
 const repo=mkdtempSync(join(tmpdir(),'file-context-'));
 try{
  const git=(args:string[])=>execFileSync('git',args,{cwd:repo,stdio:'pipe'});
  git(['init']);
  writeFileSync(join(repo,'payment.ts'),'export const payment=1;');
  writeFileSync(join(repo,'payment-copy.ts'),'export const payment=1;');
  writeFileSync(join(repo,'payment-secret.ts'),'do not send');
  writeFileSync(join(repo,'profile.ts'),'unrelated');
  writeFileSync(join(repo,'payment-untracked.ts'),'not tracked');
  git(['add','payment.ts','payment-copy.ts','payment-secret.ts','profile.ts']);
  const r=selectFileContext(repo,'Review payment',120);
  assert.equal(r.selected,1);assert.equal(r.duplicateFiles,1);
  assert.ok(r.outputChars<=120);assert.match(r.text,/payment/);
  assert.ok(!r.text.includes('secret'));assert.ok(!r.text.includes('untracked'));assert.ok(!r.text.includes('profile'));
  assert.equal(selectFileContext(repo,'Review payment',0).text,'');
 }finally{rmSync(repo,{recursive:true,force:true});}
});
