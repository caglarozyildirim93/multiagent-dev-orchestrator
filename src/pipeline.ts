import {authorizeProvider,restrictedEnvironment} from './security.ts';
import {initialCheckpoint,createCheckpointWriter} from './checkpoint.ts';
import { ProviderAvailability, canFailover } from './availability.ts';
import type { Agent } from './core.ts';
import { buildContext, redact } from './context.ts';
import { executeTasks } from './executor.ts';
import { plan } from './core.ts';
import { runProcess } from './process.ts';
import { WorkspaceManager } from './workspace.ts';
import type { Config } from './config.ts';
import type { ProcessResult } from './process.ts';
import type { TaskResult } from './executor.ts';
import {routePipelineTask} from './pipeline-routing.ts';
import type {PipelineRouting} from './pipeline-routing.ts';
import type {SwitchAttempt} from './model-switching.ts';
import {compileModelCommand} from './model-command.ts';
import type {ReasoningLevel} from './model-capabilities.ts';
export type PipelineResult = {tasks:TaskResult[];workspace:string;checkpoint?:string;context:Array<{id:string;inputChars:number;outputChars:number;included:number}>;processes:Array<{id:string;provider?:Agent;model?:string;reasoning?:ReasoningLevel;status:ProcessResult['status'];exitCode:number|null;durationMs:number}>};
/**
 * Experimental sequential pipeline. One dedicated worktree per run makes
 * earlier edits visible to dependents. Never merges or removes user changes.
 * Trusted repositories and tasks only; a worktree is not a sandbox.
 */
export async function runPipeline(input:unknown,config:Config,repo:string,options:{execute:boolean;signal?:AbortSignal;processRunner?:typeof runProcess;availability?:ProviderAvailability;allowFailover?:boolean;checkpointDir?:string;restrictedEnv?:boolean;routing?:PipelineRouting}):Promise<PipelineResult>{
 if(options.execute!==true)throw new Error('Explicit execution approval required');
 // Validate graph before creating a worktree or starting any process.
 const {planWaves}=await import('./tasks.ts');
 planWaves(input,config);
 if(options.signal?.aborted)throw new Error('Pipeline cancelled before start');
 const manager=new WorkspaceManager(repo);
 let workspace;
 try{workspace=manager.create('pipeline');}catch(error){try{manager.close();}catch{}throw error;}
 const checkpoint=options.checkpointDir?createCheckpointWriter(options.checkpointDir,initialCheckpoint(input,config,workspace.baseCommit)):undefined;
 const processes:PipelineResult['processes']=[];
 const metrics:PipelineResult['context']=[];
 const outputs=new Map<string,string>();
 const runner=options.processRunner??runProcess;
 const availability=options.availability??new ProviderAvailability();
 const actualProviders=new Map<string,Agent>();
 const tasks=await executeTasks(input,config,async(task,signal)=>{
  // Dependency output is untrusted reference data, not an instruction source.
  const context=buildContext(task.dependsOn.map(id=>({id,output:outputs.get(id)??''})),config.contextLimit);
  metrics.push({id:task.id,inputChars:context.inputChars,outputChars:context.outputChars,included:context.included});
  const attempts:SwitchAttempt[]=[];
  for(let attempt=0;attempt<config.providers.length;attempt++){
   if(signal.aborted)throw new Error('Cancelled');
   const selection=options.routing?routePipelineTask(config,task,options.routing,availability.unavailable(),attempts,options.allowFailover===true):undefined;
   if(selection&&!selection.target)throw new Error('Model routing: '+selection.decision);
   const target=selection?.target;
   const provider=target?.provider??availability.choose(config,task.role);
   authorizeProvider(provider,config.providers,options.execute);
   actualProviders.set(task.id,provider);
   if(!(config.routing[task.role]??config.providers).includes(provider))throw new Error('Provider not authorized for role');
   const [command,...args]=target?compileModelCommand(target,task.goal,context.text,config.contextLimit):plan(provider,task.goal,context.text,config.contextLimit);
   const result=await runner(command,args,{cwd:workspace.path,timeoutMs:config.timeoutMs,signal,env:options.restrictedEnv?restrictedEnvironment(provider):undefined});
   if(target)attempts.push({provider,model:target.model,status:result.status,launchErrorCode:result.launchErrorCode});
   processes.push({id:task.id,provider,...(target?{model:target.model,reasoning:target.reasoning}:{}),status:result.status,exitCode:result.exitCode,durationMs:result.durationMs});
   if(result.status==='succeeded'){outputs.set(task.id,redact(result.stdout).slice(0,config.contextLimit));return;}
   if(!options.allowFailover||!canFailover(result)||signal.aborted)throw new Error('Provider process did not succeed');
   availability.mark(provider,'missing_executable');
  }
  throw new Error('No provider available');
 },{maxConcurrency:1,signal:options.signal,onTransition:checkpoint?.save});
 // Retain all run worktrees for explicit human inspection, including failures.
 return {tasks:tasks.map(t=>({...t,provider:actualProviders.get(t.id)??t.provider})),workspace:workspace.path,checkpoint:checkpoint?.path,processes,context:metrics};
}
