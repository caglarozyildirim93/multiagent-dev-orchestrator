import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProviderRegistry} from '../src/provider-sdk.ts';
import {plan} from '../src/core.ts';
test('built-in preview matches core adapters',()=>{
 const r=new ProviderRegistry();
 for(const id of r.list())assert.deepEqual(r.preview(id,'review','abc',2),plan(id,'review','abc',2));
});
test('custom descriptor is immutable and produces separate arguments',()=>{
 const r=new ProviderRegistry();const input={id:'custom',command:'custom-cli',args:['run']};
 r.register(input);input.args[0]='changed';
 assert.deepEqual(r.preview('custom','review; echo hello'),['custom-cli','run','review; echo hello']);
 assert.throws(()=>r.register(input));
 assert.throws(()=>r.register({id:'claude',command:'other',args:[]}));
});
test('rejects invalid descriptors and requests',()=>{
 const r=new ProviderRegistry();
 for(const d of [{id:'Bad',command:'test',args:[]},{id:'new',command:'a\0b',args:[]},{id:'new',command:'test',args:[5]},{id:'new',command:'test',args:[],env:{}}])assert.throws(()=>r.register(d));
 assert.throws(()=>r.preview('unknown','test'));
 assert.throws(()=>r.preview('codex','test','',100001));
});
