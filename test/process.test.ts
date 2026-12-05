import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runProcess} from '../src/process.ts';
const options={cwd:process.cwd(),timeoutMs:10000};
test('captures output and exit status',async()=>{
 const result=await runProcess(process.execPath,['-e','console.log("hello");console.error("warning")'],options);
 assert.equal(result.status,'succeeded');assert.match(result.stdout,/hello/);assert.match(result.stderr,/warning/);
});
test('classifies nonzero exit',async()=>{
 const r=await runProcess(process.execPath,['-e','process.exit(7)'],options);
 assert.equal(r.status,'failed');assert.equal(r.exitCode,7);
});
test('bounds combined output',async()=>{
 const r=await runProcess(process.execPath,['-e','process.stdout.write("x".repeat(10000))'],{...options,maxOutputBytes:100});
 assert.equal(r.status,'output_limit');assert.equal(r.stdout.length,100);
});
test('times out direct child',async()=>{
 const r=await runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{...options,timeoutMs:200});
 assert.equal(r.status,'timeout');
});
test('pre-aborted requests do not start',async()=>{
 const c=new AbortController();c.abort();
 assert.equal((await runProcess(process.execPath,[],{...options,signal:c.signal})).status,'cancelled');
});
test('classifies missing executable',async()=>{
 assert.equal((await runProcess('orchestrator-nonexistent-executable-57391',[],options)).status,'spawn_error');
});
