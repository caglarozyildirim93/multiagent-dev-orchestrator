import {parseTasks,planWaves} from './tasks.ts';
import type {Config} from './config.ts';
const namePattern=/^[A-Za-z][A-Za-z0-9_]{0,63}$/;
function object(x:unknown):Record<string,unknown>{
 if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('Expected object');
 return x as Record<string,unknown>;
}
/** Single-pass literal interpolation of goal fields only. No code evaluation. */
export function expandWorkflow(template:unknown,values:unknown,config:Config){
 const t=object(template),v=object(values);
 if(t.schemaVersion!==1||Object.keys(t).some(k=>!['schemaVersion','parameters','tasks'].includes(k)))throw new Error('Invalid workflow template');
 if(!Array.isArray(t.parameters)||t.parameters.length>32||t.parameters.some(p=>typeof p!=='string'||!namePattern.test(p))||new Set(t.parameters).size!==t.parameters.length)throw new Error('Invalid workflow parameters');
 const names=new Set(t.parameters as string[]);
 if(Object.keys(v).some(k=>!names.has(k))||Object.keys(v).length!==names.size)throw new Error('Parameter set mismatch');
 for(const k of names)if(!Object.hasOwn(v,k)||typeof v[k]!=='string'||!(v[k] as string).trim()||(v[k] as string).length>4000)throw new Error('Invalid parameter: '+k);
 const tasks=parseTasks(t.tasks).map(task=>{
  const goal=task.goal.replace(/\{\{([^{}]*)\}\}/g,(_match,key:string)=>{
   if(!names.has(key))throw new Error('Unknown placeholder: '+key);
   return v[key] as string;
  });
  if(goal.length>16000)throw new Error('Expanded goal too long');
  return {...task,goal};
 });
 const waves=planWaves(tasks,config);
 return {mode:'workflow-preview',tasks,waves,execution:false};
}
