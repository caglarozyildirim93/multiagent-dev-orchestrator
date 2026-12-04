import { adapters } from './core.ts';
import type { Agent } from './core.ts';

export type CheckStatus='passed'|'failed'|'pending';
export type QualityEvidence={
 revision:string;
 authors:Agent[];
 tests:Array<{name:string;revision:string;status:CheckStatus}>;
 review?:{provider:Agent;revision:string;status:CheckStatus;blockingFindings:number};
 approval?:{revision:string;approved:boolean};
};
export type QualityPolicy={requiredTests:readonly string[]};
export type QualityDecision={eligible:boolean;blockers:string[]};
const sha=/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const validProvider=(a:unknown):a is Agent=>typeof a==='string'&&Object.hasOwn(adapters,a);
/**
 * Pure policy evaluation of caller-supplied evidence. This is NOT evidence
 * authentication, a security scanner, or GitHub branch protection.
 * Trusted callers must verify evidence provenance independently.
 */
export function evaluateQuality(e:QualityEvidence,policy:QualityPolicy):QualityDecision{
 if(!sha.test(e.revision))throw new Error('Invalid revision');
 if(!Array.isArray(policy.requiredTests)||!policy.requiredTests.length||policy.requiredTests.some(x=>typeof x!=='string'||!x.trim())||new Set(policy.requiredTests).size!==policy.requiredTests.length)throw new Error('Invalid required tests');
 if(!Array.isArray(e.authors)||!e.authors.length||!e.authors.every(validProvider))throw new Error('Invalid authors');
 if(!Array.isArray(e.tests))throw new Error('Invalid test evidence');
 const blockers:string[]=[];
 for(const name of policy.requiredTests){
  const checks=e.tests.filter(t=>t.name===name);
  if(checks.length!==1||checks[0].revision!==e.revision||checks[0].status!=='passed')blockers.push('test:'+name);
 }
 if(!e.review||!validProvider(e.review.provider)||e.authors.includes(e.review.provider)||e.review.revision!==e.revision||e.review.status!=='passed'||e.review.blockingFindings!==0)blockers.push('independent_review');
 if(e.approval?.approved!==true||e.approval.revision!==e.revision)blockers.push('human_approval');
 return {eligible:blockers.length===0,blockers};
}
