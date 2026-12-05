import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildContext,redact} from '../src/context.ts';
test('masks common credential patterns before truncation',()=>{
 const text=redact('api_key=supersecret Bearer abc.def.ghi ghp_abcdefghijklmnopqrstuvwxyz');
 assert.ok(!text.includes('supersecret'));assert.ok(!text.includes('abc.def.ghi'));assert.ok(!text.includes('ghp_'));
});
test('fair budget, complete records, deduplication and escaping',()=>{
 const r=buildContext([{id:'a',output:'"'.repeat(200)},{id:'b',output:'hello'.repeat(100)},{id:'b',output:'world'.repeat(100)}],140);
 assert.ok(r.text.length<=140);assert.equal(r.included,2);
 assert.deepEqual(r.text.split('\n').map(s=>JSON.parse(s).task),['a','b']);
 assert.equal(buildContext([{id:'a',output:'hi'}],0).text,'');
});
test('rejects invalid budgets',()=>assert.throws(()=>buildContext([], -1)));
