import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProviderAvailability,canFailover} from '../src/availability.ts';
import {parseConfig} from '../src/config.ts';
const config=parseConfig({providers:['claude','codex','gemini'],routing:{implementation:['claude','codex']}});
test('honors configured order, expiry and role boundaries',()=>{
 const a=new ProviderAvailability();
 a.mark('claude','quota',100);
 assert.equal(a.choose(config,'implementation',99),'codex');
 assert.equal(a.choose(config,'implementation',100),'claude');
 a.mark('codex','maintenance');a.mark('claude','disabled');
 assert.throws(()=>a.choose(config,'implementation',101),/No available provider/);
 a.clear('codex');assert.equal(a.choose(config,'implementation',101),'codex');
});
test('only confirmed missing executable is safe to retry',()=>{
 assert.equal(canFailover({status:'spawn_error',launchErrorCode:'ENOENT'}),true);
 for(const status of ['failed','timeout','cancelled','output_limit','succeeded','spawn_error']){
  assert.equal(canFailover({status}),false);
 }
 assert.equal(canFailover({status:'spawn_error',launchErrorCode:'EACCES'}),false);
});
