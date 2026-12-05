import {summarizeUsage} from './usage.ts';
import type {Price} from './usage.ts';
import type {ModelCandidate} from './model-routing.ts';
export type CostPolicy=Readonly<{inputTokens:number;outputTokens:number;maxCostUsd:number;pricing:readonly Price[];allowUnknownPrice?:boolean}>;
/** Caller-supplied token estimates and API rates, not subscription bills.
 * Budget is an advisory per-task estimate, not a spend reservation or guarantee.
 */
export function applyCostPolicy(candidates:readonly ModelCandidate[],policy:CostPolicy){
 if(candidates.length>512||!Number.isFinite(policy.maxCostUsd)||policy.maxCostUsd<0||(policy.allowUnknownPrice!==undefined&&typeof policy.allowUnknownPrice!=='boolean'))throw new Error('Invalid cost policy');
 for(const n of [policy.inputTokens,policy.outputTokens])if(!Number.isSafeInteger(n)||n<0||n>1000000000)throw new Error('Invalid estimated tokens');
 // Validate rates even with an empty candidate inventory.
 const usage=summarizeUsage(candidates.map((c,i)=>({id:'estimate-'+i,provider:c.provider,model:c.model,inputTokens:policy.inputTokens,outputTokens:policy.outputTokens})),policy.pricing);
 const groups=new Map(usage.groups.map(g=>[JSON.stringify([g.provider,g.model]),g]));
 return candidates.map(c=>{
  const g=groups.get(JSON.stringify([c.provider,c.model]));
  if(!g||g.entries!==1)throw new Error('Duplicate or missing cost candidate');
  const estimatedCostUsd=g.estimatedCostUsd;
  const eligible=estimatedCostUsd===null?policy.allowUnknownPrice===true:estimatedCostUsd<=policy.maxCostUsd;
  const economy=estimatedCostUsd===null?undefined:policy.maxCostUsd===0?(estimatedCostUsd===0?1:0):Math.max(0,1-estimatedCostUsd/policy.maxCostUsd);
  return {candidate:{...c,available:c.available===true&&eligible,economy},evidence:{estimatedCostUsd,eligible,source:'caller-estimate' as const}};
 });
}
