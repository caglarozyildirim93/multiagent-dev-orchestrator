import {test} from 'node:test';
import assert from 'node:assert/strict';
import {expandWorkflow} from '../src/workflow.ts';
import {parseConfig} from '../src/config.ts';
const config=parseConfig({});
const template={schemaVersion:1,parameters:['feature'],tasks:[{id:'design',role:'architecture',goal:'Design {{feature}}'},{id:'build',role:'implementation',goal:'Build {{feature}}',dependsOn:['design']}]};
test('expands literal goals and preserves dependency graph',()=>{
 const result=expandWorkflow(template,{feature:'billing {{feature}}'},config);
 assert.equal(result.tasks[0].goal,'Design billing {{feature}}');
 assert.deepEqual(result.waves.map(w=>w.map(t=>t.id)),[['design'],['build']]);
 assert.equal(result.execution,false);
});
test('rejects invalid parameters, unknown placeholders and invalid dependencies',()=>{
 for(const v of [{},{feature:4},{feature:'x',extra:'y'}])assert.throws(()=>expandWorkflow(template,v,config));
 assert.throws(()=>expandWorkflow({...template,tasks:[{...template.tasks[0],goal:'{{unknown}}'}]},{feature:'x'},config));
 assert.throws(()=>expandWorkflow({...template,tasks:[{...template.tasks[0],dependsOn:['build']},template.tasks[1]]},{feature:'x'},config),/cycle/);
});
