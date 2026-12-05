import {reasoningLevels} from './model-capabilities.ts';
import type {ReasoningLevel,ModelRequirements,ModelCapabilityRegistry} from './model-capabilities.ts';
import {roles} from './config.ts';
import type {Role,Config} from './config.ts';
import type {Agent} from './core.ts';
import type {ModelCandidate} from './model-routing.ts';
import {previewModelDiscovery} from './model-discovery.ts';
import type {doctor} from './doctor.ts';

export type ReasoningPolicy=Readonly<{complexity:'simple'|'standard'|'complex';risk:'low'|'normal'|'high'|'critical';maxLevel?:ReasoningLevel}>;
export function reasoningTarget(role:Role,policy:ReasoningPolicy){
 if(!roles.includes(role))throw new Error('Invalid reasoning role');
 if(!['simple','standard','complex'].includes(policy.complexity)||!['low','normal','high','critical'].includes(policy.risk))throw new Error('Invalid reasoning policy');
 if(policy.maxLevel!==undefined&&!reasoningLevels.includes(policy.maxLevel))throw new Error('Invalid maximum reasoning level');
 const complexity=['simple','standard','complex'].indexOf(policy.complexity);
 const risk=['low','normal','high','critical'].indexOf(policy.risk);
 const roleFloor=role==='architecture'||role==='review'?1:0;
 const minimum=Math.max(complexity,risk,roleFloor);
 const maximum=policy.maxLevel===undefined?reasoningLevels.length-1:reasoningLevels.indexOf(policy.maxLevel);
 return {minimum:reasoningLevels[minimum],maximum:reasoningLevels[maximum],blocked:minimum>maximum,source:'explicit-task-policy' as const};
}
/** Advisory only: reuses discovery filters; selects the lowest supported level
 * at or above the policy floor. Never reduces the floor or exceeds the cap.
 * Complexity and risk are supplied by the caller, not inferred from prompts.
 */
export function previewReasoningRouting(config:Config,role:Role,inventory:readonly ModelCandidate[],registry:ModelCapabilityRegistry,policy:ReasoningPolicy,requirements:Omit<ModelRequirements,'reasoning'>={},diagnostics?:ReturnType<typeof doctor>,unavailable:readonly Agent[]=[]){
 const target=reasoningTarget(role,policy);
 const preview=previewModelDiscovery(config,role,inventory,diagnostics,unavailable,{registry,requirements});
 const ranked=target.blocked?[]:preview.ranked.flatMap(candidate=>{
  const supported=registry.get(candidate.provider,candidate.model)?.reasoning;
  const reasoning=reasoningLevels.find((level,index)=>index>=reasoningLevels.indexOf(target.minimum)&&index<=reasoningLevels.indexOf(target.maximum)&&supported?.includes(level));
  return reasoning===undefined?[]:[{...candidate,reasoning}];
 });
 return {...preview,target,ranked,decision:ranked.length?'recommended' as const:'no-eligible-model' as const};
}
