import {test} from 'node:test';
import assert from 'node:assert/strict';
import {executeTasks} from '../src/executor.ts';
import {parseConfig} from '../src/config.ts';
const config=parseConfig({});
const task=(id:string,dependsOn:string[]=[])=>({id,goal:'Do '+id,role:'implementation',dependsOn});
test('runs dependencies before dependents and blocks failed branches',async()=>{
 const called:string[]=[];
 const results=await executeTasks([task('a'),task('b',['a']),task('c'),task('d',['b'])],config,async t=>{called.push(t.id);if(t.id==='a')throw new Error('private details');});
 assert.deepEqual(called,['a','c']);
 assert.deepEqual(Object.fromEntries(results.map(r=>[r.id,r.status])),{a:'failed',c:'succeeded',b:'blocked',d:'blocked'});
 assert.equal(results[0].reason,'runner_failed');
 assert.ok(!JSON.stringify(results).includes('private details'));
});
test('bounded concurrency with controlled runner gates',async()=>{
 let active=0,peak=0;
 const gates:Array<()=>void>=[];
 const run=executeTasks([task('a'),task('b'),task('c')],config,async()=>{
  active++;peak=Math.max(peak,active);
  await new Promise<void>(resolve=>gates.push(resolve));active--;
 },{maxConcurrency:2});
 assert.equal(gates.length,2);
 gates[0]();await new Promise<void>(resolve=>setImmediate(resolve));
 assert.equal(gates.length,3);
 gates[1]();gates[2]();
 assert.equal((await run).every(r=>r.status==='succeeded'),true);
 assert.equal(peak,2);
});
test('pre-cancelled graph invokes no runner',async()=>{
 const controller=new AbortController();controller.abort();
 const results=await executeTasks([task('a'),task('b',['a'])],config,async()=>assert.fail('must not run'),{signal:controller.signal});
 assert.deepEqual(results.map(r=>r.status),['cancelled','cancelled']);
});
test('rejects invalid concurrency and graphs before executing',async()=>{
 let calls=0;const runner=async()=>{calls++;};
 await assert.rejects(executeTasks([task('a')],config,runner,{maxConcurrency:0}));
 await assert.rejects(executeTasks([task('a',['a'])],config,runner));
 assert.equal(calls,0);
});
