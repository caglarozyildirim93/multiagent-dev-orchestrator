import {createHash,randomUUID} from 'node:crypto';
import {mkdirSync,mkdtempSync,openSync,writeFileSync,fsyncSync,closeSync,renameSync,unlinkSync,readFileSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {planWaves} from './tasks.ts';
import type {Config} from './config.ts';
import type {TaskResult,TaskStatus} from './executor.ts';

const states=['pending','running','succeeded','failed','blocked','cancelled'] as const;
export type Checkpoint={schemaVersion:1;fingerprint:string;baseCommit:string;tasks:Array<{id:string;status:TaskStatus}>};
export function graphFingerprint(input:unknown,config:Config):string{
 const waves=planWaves(input,config);
 return createHash('sha256').update(JSON.stringify({waves,contextLimit:config.contextLimit,timeoutMs:config.timeoutMs,providers:config.providers,routing:Object.entries(config.routing).sort(([a],[b])=>a.localeCompare(b))})).digest('hex');
}
export function initialCheckpoint(input:unknown,config:Config,baseCommit:string):Checkpoint{
 if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(baseCommit))throw new Error('Invalid base commit');
 return {schemaVersion:1,fingerprint:graphFingerprint(input,config),baseCommit,tasks:planWaves(input,config).flat().map(t=>({id:t.id,status:'pending'}))};
}
/** Single writer, local filesystem. Atomic rename prevents partial JSON reads.
 * File fsync is not a guarantee of power-loss durability on all platforms.
 */
export function createCheckpointWriter(directory:string,initial:Checkpoint){
 const root=resolve(directory);mkdirSync(root,{recursive:true,mode:0o700});
 const folder=mkdtempSync(join(root,'checkpoint-'));
 const path=join(folder,'state.json');
 function save(tasks:readonly Pick<TaskResult,'id'|'status'>[]){
  const expected=new Set(initial.tasks.map(t=>t.id));
  const seen=new Set<string>();
  if(tasks.length!==expected.size)throw new Error('Incomplete checkpoint snapshot');
  for(const task of tasks){
   if(!expected.has(task.id)||seen.has(task.id)||!states.includes(task.status))throw new Error('Invalid checkpoint snapshot');
   seen.add(task.id);
  }
  const state:Checkpoint={...initial,tasks:tasks.map(t=>({id:t.id,status:t.status}))};
  const temporary=join(folder,randomUUID()+'.tmp');
  const fd=openSync(temporary,'wx',0o600);
  try{try{writeFileSync(fd,JSON.stringify(state,null,2)+'\n');fsyncSync(fd);}finally{closeSync(fd);}renameSync(temporary,path);}
  catch(error){try{unlinkSync(temporary);}catch{}throw error;}
 }
 save(initial.tasks);
 return {path,save};
}
/** Read-only recovery proposal. Never authorizes task replay. */
export function inspectCheckpoint(path:string,input:unknown,config:Config,baseCommit:string){
 const expected=initialCheckpoint(input,config,baseCommit);
 const stat=lstatSync(path);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>262144)throw new Error('Invalid checkpoint file');
 const raw=JSON.parse(readFileSync(path,'utf8')) as Checkpoint;
 if(!raw||raw.schemaVersion!==1||raw.fingerprint!==expected.fingerprint||raw.baseCommit!==baseCommit||!Array.isArray(raw.tasks)||raw.tasks.length!==expected.tasks.length)throw new Error('Checkpoint does not match graph, config or base commit');
 const status=new Map<string,TaskStatus>();
 const ids=new Set(expected.tasks.map(t=>t.id));
 for(const t of raw.tasks){
  if(!t||!ids.has(t.id)||status.has(t.id)||!states.includes(t.status))throw new Error('Invalid checkpoint task');
  status.set(t.id,t.status);
 }
 const waves=planWaves(input,config).flat();
 for(const t of waves)if(status.get(t.id)==='succeeded'&&t.dependsOn.some(d=>status.get(d)!=='succeeded'))throw new Error('Inconsistent completed dependencies');
 return {mode:'recovery-preview',completed:waves.filter(t=>status.get(t.id)==='succeeded').map(t=>t.id),reviewRequired:waves.filter(t=>['running','failed','cancelled'].includes(status.get(t.id)!)).map(t=>t.id),notStarted:waves.filter(t=>['pending','blocked'].includes(status.get(t.id)!)).map(t=>t.id),automaticResume:false};
}
