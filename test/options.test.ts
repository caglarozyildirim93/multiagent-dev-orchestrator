import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseOptions} from '../src/options.ts';
test('safe defaults',()=>assert.deepEqual(parseOptions(['claude','review']),{agent:'claude',task:'review',contextPath:undefined,execute:false,limit:4000,timeout:300000}));
test('explicit options',()=>assert.equal(parseOptions(['codex','review','--execute','--timeout','100']).timeout,100));
test('invalid flags and values',()=>{for(const flags of [['--timeout','0'],['--context-limit','100001'],['--timeout','1e3'],['--context'],['--execute','--execute'],['--unknown']]) assert.throws(()=>parseOptions(['claude','review',...flags]));});
