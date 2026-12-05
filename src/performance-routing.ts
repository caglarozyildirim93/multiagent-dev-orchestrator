import {adapters} from './core.ts';
import type {Agent} from './core.ts';
import {roles} from './config.ts';
import type {Role} from './config.ts';
import type {ModelCandidate} from './model-routing.ts';

export type PerformanceSample=Readonly<{id:string;provider:Agent;model:string;role:Role;observedAt:number;outcome:'passed'|'failed'|'cancelled';durationMs:number;review?:'passed'|'failed'}>;
export type PerformancePolicy=Readonly<{samples:readonly PerformanceSample[];now:number;maxAgeMs:number;targetDurationMs:number;minSamples:number}>;
/** Imported outcome evidence, not authenticated measurements. Cancelled and stale
 * runs do not count as successes or failures. Review failure counts as failure.
 * A neutral prior of four observations reduces small-sample overconfidence.
 * Does not change capability, quota, cost or authorization eligibility.
 */
export function applyPerformanceEvidence(role:Role,candidates:readonly ModelCandidate[],policy:PerformancePolicy){
 if(!roles.includes(role)||candidates.length>512||!Array.isArray(policy.samples)||policy.samples.length>10000)throw new Error('Invalid performance policy');
 for(const n of [policy.now,policy.maxAgeMs,policy.targetDurationMs,policy.minSamples])if(!Number.isSafeInteger(n)||n<1)throw new Error('Invalid performance policy');
 const seen=new Set<string>();
 const groups=new Map<string,{count:number;passed:number;duration:number}>();
 for(const s of policy.samples){
  if(!s||typeof s.id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(s.id)||seen.has(s.id)||!Object.hasOwn(adapters,s.provider)||typeof s.model!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,199}$/.test(s.model)||!roles.includes(s.role)||!Number.isSafeInteger(s.observedAt)||s.observedAt<0||s.observedAt>policy.now||!Number.isSafeInteger(s.durationMs)||s.durationMs<0||s.durationMs>86400000||!['passed','failed','cancelled'].includes(s.outcome)||(s.review!==undefined&&!['passed','failed'].includes(s.review)))throw new Error('Invalid or duplicate performance sample');
  seen.add(s.id);
  if(s.role!==role||policy.now-s.observedAt>policy.maxAgeMs||s.outcome==='cancelled')continue;
  const key=JSON.stringify([s.provider,s.model]);
  const g=groups.get(key)??{count:0,passed:0,duration:0};
  g.count++;
  if(s.outcome==='passed'&&s.review!=='failed')g.passed++;
  g.duration+=s.durationMs;
  groups.set(key,g);
 }
 return candidates.map(c=>{
  const g=groups.get(JSON.stringify([c.provider,c.model]));
  const count=g?.count??0;
  const enough=!!g&&count>=policy.minSamples;
  const success=enough?(g!.passed+2)/(count+4):undefined;
  const averageDurationMs=g?g.duration/count:null;
  const speed=enough?Math.min(1,policy.targetDurationMs/Math.max(1,averageDurationMs!)):undefined;
  return {candidate:{...c,success,speed},evidence:{samples:count,passed:g?.passed??0,averageDurationMs,sufficient:enough,source:'caller-imported' as const}};
 });
}
