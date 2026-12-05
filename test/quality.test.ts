import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateQuality} from '../src/quality.ts';
import type {QualityEvidence} from '../src/quality.ts';
const revision='a'.repeat(40);
const policy={requiredTests:['unit','integration']};
const evidence=():QualityEvidence=>({revision,authors:['claude'],tests:[{name:'unit',revision,status:'passed'},{name:'integration',revision,status:'passed'}],review:{provider:'codex',revision,status:'passed',blockingFindings:0},approval:{revision,approved:true}});
test('requires all gates on the same revision',()=>assert.deepEqual(evaluateQuality(evidence(),policy),{eligible:true,blockers:[]}));
test('rejects stale, missing, duplicate and failed checks',()=>{
 for(const status of ['failed','pending'] as const){const e=evidence();e.tests[0].status=status;assert.equal(evaluateQuality(e,policy).eligible,false);}
 const e=evidence();e.tests[0].revision='b'.repeat(40);e.tests.push(e.tests[1]);assert.deepEqual(evaluateQuality(e,policy).blockers,['test:unit','test:integration']);
});
test('rejects self-review and blocking findings',()=>{
 const e=evidence();e.review!.provider='claude';assert.ok(evaluateQuality(e,policy).blockers.includes('independent_review'));
 e.review!.provider='codex';e.review!.blockingFindings=1;assert.equal(evaluateQuality(e,policy).eligible,false);
});
test('requires revision-bound explicit human approval',()=>{
 const e=evidence();e.approval=undefined;assert.ok(evaluateQuality(e,policy).blockers.includes('human_approval'));
 e.approval={revision:'b'.repeat(40),approved:true};assert.equal(evaluateQuality(e,policy).eligible,false);
});
test('rejects empty policy and invalid revision',()=>{
 assert.throws(()=>evaluateQuality(evidence(),{requiredTests:[]}));
 assert.throws(()=>evaluateQuality({...evidence(),revision:'HEAD'},policy));
});
