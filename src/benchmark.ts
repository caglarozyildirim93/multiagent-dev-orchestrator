import {performance} from 'node:perf_hooks';
import {parseConfig} from './config.ts';
import {executeTasks} from './executor.ts';
import {buildContext} from './context.ts';
import {planWaves} from './tasks.ts';
/** Synthetic local measurements, no providers or paid tokens. */
export async function benchmark(iterations=5,taskCount=100){
 if(!Number.isSafeInteger(iterations)||iterations<1||iterations>30||!Number.isSafeInteger(taskCount)||taskCount<1||taskCount>500)throw new Error('Invalid benchmark size');
 const config=parseConfig({});
 const tasks=Array.from({length:taskCount},(_,i)=>({id:'task-'+i,role:'implementation',goal:'Synthetic task',dependsOn:i>0&&i%5===0?['task-'+(i-1)]:[]}));
 const refs=Array.from({length:Math.min(taskCount,50)},(_,i)=>({id:'task-'+i,output:'Synthetic reference '.repeat(200)}));
 const measure=async(fn:()=>unknown|Promise<unknown>)=>{
  await fn();const samples:number[]=[];
  for(let i=0;i<iterations;i++){const start=performance.now();await fn();samples.push(performance.now()-start);}
  const sorted=[...samples].sort((a,b)=>a-b);
  return {samplesMs:samples,medianMs:sorted[Math.floor((sorted.length-1)/2)],p95Ms:sorted[Math.ceil(sorted.length*0.95)-1]};
 };
 const planning=await measure(()=>planWaves(tasks,config));
 const context=await measure(()=>buildContext(refs,4000));
 const scheduler=await measure(async()=>{const result=await executeTasks(tasks,config,async()=>{},{maxConcurrency:4});if(result.some(t=>t.status!=='succeeded'))throw new Error('Synthetic scheduler failed');});
 const built=buildContext(refs,4000);
 return {schemaVersion:1,kind:'synthetic-local',platform:process.platform,architecture:process.arch,node:process.versions.node,iterations,taskCount,planning,context,scheduler,contextInputChars:built.inputChars,contextOutputChars:built.outputChars,providerCalls:0,measuredTokens:null};
}
