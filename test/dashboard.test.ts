import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseRunRecord,readRunRecords,renderDashboard} from '../src/dashboard.ts';
const record={schemaVersion:1,createdAt:'2026-01-01T00:00:00.000Z',tasks:[{id:'a',provider:'codex',status:'succeeded',goal:'private data'}],processes:[{id:'a',status:'succeeded',durationMs:12}],context:[{id:'a',inputChars:100,outputChars:50,included:1}],secret:'do not display'};
test('validates and projects allowlisted metadata',()=>{
 const r=parseRunRecord(record);
 assert.equal(r.tasks[0].id,'a');assert.ok(!JSON.stringify(r).includes('private data'));assert.ok(!JSON.stringify(r).includes('do not display'));
 assert.throws(()=>parseRunRecord({...record,tasks:[{...record.tasks[0],id:'<script>'}]}));
 assert.throws(()=>parseRunRecord({...record,processes:[{id:'unknown',status:'succeeded',durationMs:1}]}));
});
test('reads bounded local run records and renders summary without secrets',()=>{
 const dir=mkdtempSync(join(tmpdir(),'dashboard-'));
 try{
  for(const [name,content] of [['run-good',JSON.stringify(record)],['run-bad','invalid']]){
   mkdirSync(join(dir,name));writeFileSync(join(dir,name,'metadata.json'),content);
  }
  const d=readRunRecords(dir);assert.equal(d.records.length,1);assert.equal(d.skipped,1);
  const html=renderDashboard(d);assert.match(html,/1 runs/);assert.match(html,/50 characters/);assert.ok(!html.includes('private data'));assert.ok(!html.includes('do not display'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
