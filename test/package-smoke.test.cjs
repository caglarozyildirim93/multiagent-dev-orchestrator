'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {join,resolve}=require('node:path');
const {readFileSync}=require('node:fs');
const root=resolve(__dirname,'..');
test('package is private and executable entry previews without running providers',()=>{
 const p=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
 assert.equal(p.private,true);
 assert.equal(p.bin.orchestrator,'bin/orchestrator.cjs');
 const output=execFileSync(process.execPath,[join(root,p.bin.orchestrator),'codex','Review example'],{cwd:root,encoding:'utf8',timeout:15000});
 const result=JSON.parse(output);
 assert.equal(result.command,'codex');
 assert.deepEqual(result.args,['exec','Review example']);
});
