import { buildContext, redact } from './context.ts';
import { executeTasks } from './executor.ts';
import { plan } from './core.ts';
import { runProcess } from './process.ts';
import { WorkspaceManager } from './workspace.ts';
import type { Config } from './config.ts';
import type { ProcessResult } from './process.ts';
import type { TaskResult } from './executor.ts';
export type PipelineResult = {tasks:TaskResult[];workspace:string;context:Array<{id:string;inputChars:number;outputChars:number;included:number}>;processes:Array<{id:string;status:ProcessResult['status'];exitCode:number|null;durationMs:number}>};
/**
 * Experimental sequential pipeline. One dedicated worktree per run makes
 * earlier edits visible to dependents. Never merges or removes user changes.
 * Trusted repositories and tasks only; a worktree is not a sandbox.
 */
export async function runPipeline(input:unknown,config:Config,repo:string,options:{execute:boolean;signal?:AbortSignal;processRunner?:typeof runProcess}):Promise<PipelineResult>{
 if(options.execute!==true)throw new Error('Explicit execution approval required');
 // Validate graph before creating a worktree or starting any process.
 const {planWaves}=await import('./tasks.ts');
 planWaves(input,config);
 if(options.signal?.aborted)throw new Error('Pipeline cancelled before start');
 const manager=new WorkspaceManager(repo);
 let workspace;
 try{workspace=manager.create('pipeline');}catch(error){try{manager.close();}catch{}throw error;}
 const processes:PipelineResult['processes']=[];
 const metrics:PipelineResult['context']=[];
 const outputs=new Map<string,string>();
 const runner=options.processRunner??runProcess;
 const tasks=await executeTasks(input,config,async(task,signal)=>{
  // Dependency output is untrusted reference data, not an instruction source.
  const context=buildContext(task.dependsOn.map(id=>({id,output:outputs.get(id)??''})),config.contextLimit);
  metrics.push({id:task.id,inputChars:context.inputChars,outputChars:context.outputChars,included:context.included});
  const [command,...args]=plan(task.provider,task.goal,context.text,config.contextLimit);
  const result=await runner(command,args,{cwd:workspace.path,timeoutMs:config.timeoutMs,signal});
  processes.push({id:task.id,status:result.status,exitCode:result.exitCode,durationMs:result.durationMs});
  if(result.status!=='succeeded')throw new Error('Provider process did not succeed');
  outputs.set(task.id,redact(result.stdout).slice(0,config.contextLimit));
 },{maxConcurrency:1,signal:options.signal});
 // Retain all run worktrees for explicit human inspection, including failures.
 return {tasks,workspace:workspace.path,processes,context:metrics};
}
