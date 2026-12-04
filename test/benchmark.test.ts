import {test} from 'node:test';
import assert from 'node:assert/strict';
import {benchmark} from '../src/benchmark.ts';
test('reports finite synthetic samples and bounded context without provider calls',async()=>{
 const result=await benchmark(2,10);
 assert.equal(result.providerCalls,0);assert.equal(result.measuredTokens,null);
 for(const metric of [result.planning,result.context,result.scheduler]){
  assert.equal(metric.samplesMs.length,2);
  assert.ok(metric.samplesMs.every(n=>Number.isFinite(n)&&n>=0));
  assert.ok(metric.p95Ms>=metric.medianMs);
 }
 assert.ok(result.contextOutputChars<=4000);
});
test('rejects unbounded benchmark requests',async()=>{
 await assert.rejects(benchmark(31,10));await assert.rejects(benchmark(1,501));
});
