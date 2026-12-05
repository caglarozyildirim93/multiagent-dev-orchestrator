import {planWaves} from './tasks.ts';
import type {Config} from './config.ts';
import {inspectCheckpoint} from './checkpoint.ts';
/** Build a reviewable continuation graph, never execute it.
 * The caller must independently verify and preserve completed work.
 * No prior output or filesystem changes are restored by this function.
 */
export function planRecovery(path:string,input:unknown,config:Config,baseCommit:string,acknowledged:readonly string[]=[]){
 const state=inspectCheckpoint(path,input,config,baseCommit);
 if(!Array.isArray(acknowledged)||new Set(acknowledged).size!==acknowledged.length||acknowledged.some(id=>!state.reviewRequired.includes(id)))throw new Error('Invalid recovery acknowledgement');
 const unresolved=state.reviewRequired.filter(id=>!acknowledged.includes(id));
 const done=new Set(state.completed);
 const remaining=planWaves(input,config).flat().filter(t=>!done.has(t.id)).map(t=>({id:t.id,goal:t.goal,role:t.role,dependsOn:t.dependsOn.filter(id=>!done.has(id))}));
 if(unresolved.length)return {mode:'recovery-plan',ready:false,completed:state.completed,reviewRequired:unresolved,tasks:[],execution:false};
 if(remaining.length)planWaves(remaining,config);
 return {mode:'recovery-plan',ready:true,completed:state.completed,reviewRequired:[],tasks:remaining,execution:false};
}
