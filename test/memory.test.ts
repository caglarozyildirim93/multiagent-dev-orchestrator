import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {saveRunMetadata} from '../src/memory.ts';
import type {PipelineResult} from '../src/pipeline.ts';
test('persists only allowlisted run metadata without overwrites',()=>{
 const root=mkdtempSync(join(tmpdir(),'memory-test-'));
 try{
  const result:PipelineResult={workspace:'/private/workspace',tasks:[{id:'a',provider:'claude',status:'failed',reason:'secret failure'}],processes:[],context:[]};
  const a=saveRunMetadata(root,result),b=saveRunMetadata(root,result);
  assert.notEqual(a,b);
  const raw=readFileSync(a,'utf8');assert.ok(!raw.includes('private'));assert.ok(!raw.includes('secret failure'));
  assert.equal(JSON.parse(raw).schemaVersion,1);
 }finally{rmSync(root,{recursive:true,force:true});}
});
