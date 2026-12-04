import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../src/core.ts';
test('routes supported agents',()=>{for(const [a,b] of [['claude','-p'],['codex','exec'],['gemini','-p'],['opencode','run']]) assert.deepEqual(plan(a,'review'),[a,b,'review']);});
test('bounds context',()=>assert.ok(plan('claude','review','abcdef',3)[2].endsWith('abc')));
test('rejects unknown agents',()=>assert.throws(()=>plan('unknown','review')));
test('rejects empty tasks',()=>assert.throws(()=>plan('claude',' ')));
