import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planWaves} from '../src/tasks.ts';
import {parseConfig} from '../src/config.ts';
const config=parseConfig({routing:{implementation:['codex'],review:['claude']}});
const task=(id:string,dependsOn:string[]=[],role='implementation')=>({id,goal:'Do '+id,role,dependsOn});
test('diamond graph and deterministic routing',()=>{
 const waves=planWaves([task('review',['a','b'],'review'),task('a',['start']),task('b',['start']),task('start')],config);
 assert.deepEqual(waves.map(w=>w.map(t=>t.id)),[['start'],['a','b'],['review']]);
 assert.equal(waves[2][0].provider,'claude');
 assert.equal(waves[1][0].provider,'codex');
});
test('rejects cycles, missing dependencies and duplicate IDs',()=>{
 for(const graph of [[task('a',['b']),task('b',['a'])],[task('a',['missing'])],[task('a'),task('a')],[task('a',['a'])],[task('a',[],'invalid')],[]]) assert.throws(()=>planWaves(graph,config));
});
test('rejects malformed input and duplicate dependencies',()=>{
 for(const graph of [null,{},[{...task('a'),dependsOn:null}],[task('a'),task('b',['a','a'])],[{...task('a'),goal:' '}]]) assert.throws(()=>planWaves(graph,config));
});
