import {authorizeProvider,restrictedEnvironment} from './security.ts';
import {executeTasks} from './executor.ts';
import {planWaves} from './tasks.ts';
import {plan} from './core.ts';
import {runProcess} from './process.ts';
import {WorkspaceManager} from './workspace.ts';
import type {Config} from './config.ts';
import type {TaskResult} from './executor.ts';
import type {ProcessResult} from './process.ts';
import type {Workspace} from './workspace.ts';
export type ParallelResult={tasks:TaskResult[];workspaces:Workspace[];processes:Array<{id:string;status:ProcessResult['status'];exitCode:number|null;durationMs:number}>};
/** Independent tasks only. No patch propagation, automatic merge or cleanup. */
export async function runParallel(input:unknown,config:Config,repo:string,options:{execute:boolean;maxConcurrency:number;signal?:AbortSignal;processRunner?:typeof runProcess;restrictedEnv?:boolean}):Promise<ParallelResult>{
 if(options.execute!==true)throw new Error('Explicit execution approval required');
 if(!Number.isSafeInteger(options.maxConcurrency)||options.maxConcurrency<1||options.maxConcurrency>16)throw new Error('Concurrency must be 1..16');
 const tasks=planWaves(input,config).flat();
 if(tasks.some(t=>t.dependsOn.length))throw new Error('Parallel mode requires independent tasks; use sequential mode for dependencies');
 if(options.signal?.aborted)throw new Error('Cancelled before start');
 const manager=new WorkspaceManager(repo);
 const workspaces=new Map<string,Workspace>();
 const results=new Map<string,ParallelResult['processes'][number]>();
 const runner=options.processRunner??runProcess;
 const statuses=await executeTasks(input,config,async(task,signal)=>{
  if(signal.aborted)throw new Error('Cancelled');
  authorizeProvider(task.provider,config.providers,options.execute);
  const workspace=manager.create(task.id);workspaces.set(task.id,workspace);
  const [command,...args]=plan(task.provider,task.goal);
  const result=await runner(command,args,{cwd:workspace.path,timeoutMs:config.timeoutMs,signal,env:options.restrictedEnv?restrictedEnvironment(task.provider):undefined});
  results.set(task.id,{id:task.id,status:result.status,exitCode:result.exitCode,durationMs:result.durationMs});
  if(result.status!=='succeeded')throw new Error('Provider process failed');
 },{maxConcurrency:options.maxConcurrency,signal:options.signal});
 if(workspaces.size===0)manager.close();
 // Preserve all worktrees, including failed tasks, for explicit inspection.
 return {tasks:statuses,workspaces:tasks.flatMap(t=>workspaces.has(t.id)?[workspaces.get(t.id)!]:[]),processes:tasks.flatMap(t=>results.has(t.id)?[results.get(t.id)!]:[])};
}
