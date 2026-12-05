import { roles, selectProvider } from './config.ts';
import type { Config, Role } from './config.ts';
import type { Agent } from './core.ts';
export type Task = {id:string; goal:string; role:Role; dependsOn:string[]};
export type PlannedTask = Task & {provider:Agent};
export function parseTasks(input:unknown):Task[] {
 if(!Array.isArray(input)||input.length===0||input.length>500) throw new Error('Expected 1..500 tasks');
 const ids=new Set<string>();
 const tasks=input.map((raw:unknown):Task=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw new Error('Invalid task');
  const t=raw as Record<string,unknown>;
  if(Object.keys(t).some(k=>!['id','goal','role','dependsOn'].includes(k))) throw new Error('Unknown task field');
  if(typeof t.id!=='string'||! /^[a-zA-Z0-9_-]{1,64}$/.test(t.id)||ids.has(t.id)) throw new Error('Invalid or duplicate task ID');
  ids.add(t.id);
  if(typeof t.goal!=='string'||!t.goal.trim()||t.goal.length>16000) throw new Error('Invalid goal: '+t.id);
  if(!roles.includes(t.role as Role)) throw new Error('Invalid role: '+t.id);
  const deps=t.dependsOn===undefined?[]:t.dependsOn;
  if(!Array.isArray(deps)||deps.some(d=>typeof d!=='string')||new Set(deps).size!==deps.length) throw new Error('Invalid dependencies: '+t.id);
  return {id:t.id,goal:t.goal,role:t.role as Role,dependsOn:[...deps]};
 });
 for(const t of tasks) for(const d of t.dependsOn) if(d===t.id||!ids.has(d)) throw new Error('Invalid dependency: '+t.id+' -> '+d);
 return tasks;
}
export function planWaves(input:unknown,config:Config):PlannedTask[][] {
 const pending=parseTasks(input);
 const done=new Set<string>();
 const waves:PlannedTask[][]=[];
 while(pending.length){
  const ready=pending.filter(t=>t.dependsOn.every(d=>done.has(d)));
  if(!ready.length) throw new Error('Dependency cycle: '+pending.map(t=>t.id).join(', '));
  waves.push(ready.map(t=>({...t,provider:selectProvider(config,t.role)})));
  for(const t of ready) done.add(t.id);
  for(let i=pending.length-1;i>=0;i--) if(done.has(pending[i].id)) pending.splice(i,1);
 }
 return waves;
}
