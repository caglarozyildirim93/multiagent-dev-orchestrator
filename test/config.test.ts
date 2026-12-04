import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseConfig,selectProvider} from '../src/config.ts';
test('defaults preserve safe limits',()=>{const c=parseConfig({});assert.equal(c.contextLimit,4000);assert.equal(c.timeoutMs,300000);assert.equal(c.providers.length,4);});
test('ordered role preferences and unavailable providers',()=>{const c=parseConfig({providers:['claude','codex'],routing:{review:['claude','codex']}});assert.equal(selectProvider(c,'review',['claude']),'codex');assert.throws(()=>selectProvider(c,'review',['claude','codex']));});
test('rejects invalid config',()=>{for(const input of [null,[],{execute:true},{contextLimit:-1},{timeoutMs:null},{providers:['unknown']},{providers:['claude','claude']},{providers:['claude'],routing:{review:['codex']}},{routing:{unknown:['claude']}}])assert.throws(()=>parseConfig(input));});
