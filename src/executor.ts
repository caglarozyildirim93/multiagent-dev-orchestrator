import { planWaves } from './tasks.ts';
import type { PlannedTask } from './tasks.ts';
import type { Config } from './config.ts';

export type TaskStatus = 'pending' | 'running' | 'succeeded' | 'failed' | 'blocked' | 'cancelled';
export type TaskResult = { id:string; provider:PlannedTask['provider']; status:TaskStatus; reason?:string };
export type Runner = (task:Readonly<PlannedTask>, signal:AbortSignal) => Promise<void>;
export type RunOptions = { maxConcurrency?:number; signal?:AbortSignal; onTransition?:(snapshot:TaskResult[])=>void };
/**
 * Execute a validated graph with an injected runner. The runner owns workspace
 * isolation and must honor cancellation; this scheduler is not a sandbox.
 * No retries, provider processes, prompt logging, or persistent side effects here.
 */
export async function executeTasks(input:unknown, config:Config, runner:Runner, options:RunOptions={}):Promise<TaskResult[]> {
 const max=options.maxConcurrency??1;
 if(!Number.isSafeInteger(max)||max<1||max>16) throw new Error('Concurrency must be 1..16');
 const waves=planWaves(input,config);
 const results=new Map<string,TaskResult>();
 const signal=options.signal??new AbortController().signal;
 for(const task of waves.flat()) results.set(task.id,{id:task.id,provider:task.provider,status:'pending'});
 const notify=()=>options.onTransition?.([...results.values()].map(r=>({...r})));
 for(const wave of waves){
  let cursor=0;
  async function worker(){
   while(cursor<wave.length){
    const task=wave[cursor++];
    const record=results.get(task.id)!;
    if(signal.aborted){record.status='cancelled';notify();continue;}
    if(task.dependsOn.some(id=>results.get(id)?.status!=='succeeded')){
     record.status='blocked';record.reason='dependency_not_successful';notify();continue;
    }
    record.status='running';notify();
    try{
     await runner(Object.freeze({...task,dependsOn:[...task.dependsOn]}),signal);
     record.status=signal.aborted?'cancelled':'succeeded';
    }catch{
     record.status=signal.aborted?'cancelled':'failed';
     record.reason=signal.aborted?'aborted':'runner_failed';
    }
    notify();
   }
  }
  await Promise.all(Array.from({length:Math.min(max,wave.length)},()=>worker()));
 }
 return [...results.values()].map(r=>({...r}));
}
