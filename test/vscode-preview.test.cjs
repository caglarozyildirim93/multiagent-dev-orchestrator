'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {buildPreviewArgs,preview}=require('../extensions/vscode/preview.cjs');
test('preview arguments cannot enable provider execution',()=>{
 const root=path.resolve(__dirname,'..'),input=path.join(root,'tasks.example.json');
 assert.deepEqual(buildPreviewArgs(root,'plan-tasks',input),['--experimental-strip-types',path.join(root,'src','cli.ts'),'plan-tasks',input]);
 assert.throws(()=>buildPreviewArgs(root,'run-tasks',input));
 assert.throws(()=>buildPreviewArgs(root,'preview-mcp',input,'--execute'));
 assert.throws(()=>buildPreviewArgs(root,'plan-tasks','--execute'));
});
test('reads structured preview from a real local Node process',async()=>{
 const root=path.resolve(__dirname,'..');
 const result=await preview(process.execPath,buildPreviewArgs(root,'plan-tasks',path.join(root,'tasks.example.json')),root);
 assert.equal(result.mode,'preview');assert.ok(result.waves.length>0);
 const mcp=await preview(process.execPath,buildPreviewArgs(root,'preview-mcp',path.join(root,'mcp.example.json')),root);
 assert.equal(mcp.execution,false);
});
test('pre-cancelled requests do not launch a process',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(preview(process.execPath,[],path.resolve(__dirname),controller.signal),/cancelled/);
});
