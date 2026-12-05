import type {Config} from './config.ts';
import type {Agent} from './core.ts';
import type {Task} from './tasks.ts';
import {previewReasoningRouting} from './reasoning.ts';
import {previewModelSwitch} from './model-switching.ts';
import type {SwitchAttempt} from './model-switching.ts';
type Inputs=Parameters<typeof previewReasoningRouting>;
export type TaskRoutingPolicy=Readonly<{inventory:Inputs[2];registry:Inputs[3];policy:Inputs[4];requirements?:Inputs[5];diagnostics?:Inputs[6];quota?:Inputs[8];cost?:Inputs[9];performance?:Inputs[10]}>;
export type PipelineRouting=Readonly<{forTask:(task:Readonly<Task>)=>TaskRoutingPolicy;maxAttempts?:number}>;
/** Trusted library configuration only. Re-evaluate policy against current
 * exclusions before each attempt. No fallback to an unranked provider.
 */
export function routePipelineTask(config:Config,task:Task,routing:PipelineRouting,unavailable:readonly Agent[],attempts:readonly SwitchAttempt[],allowFailover:boolean){
 const p=routing.forTask({...task,dependsOn:[...task.dependsOn]});
 const preview=previewReasoningRouting(config,task.role,p.inventory,p.registry,p.policy,p.requirements,p.diagnostics,unavailable,p.quota,p.cost,p.performance);
 return previewModelSwitch(preview,attempts,allowFailover,routing.maxAttempts??config.providers.length);
}
