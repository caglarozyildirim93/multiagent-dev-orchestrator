import { adapters } from './core.ts';
import type { Agent } from './core.ts';
export const roles = ['architecture','implementation','review','testing','documentation'] as const;
export type Role = typeof roles[number];
export type Config = {contextLimit:number;timeoutMs:number;providers:Agent[];routing:Partial<Record<Role,Agent[]>>};
export function parseConfig(input:unknown):Config {
 if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error('Config must be an object');
 const obj=input as Record<string,unknown>;
 for(const k of Object.keys(obj)) if(!['contextLimit','timeoutMs','providers','routing'].includes(k)) throw new Error('Unknown config field: '+k);
 function integer(value:unknown,min:number,max:number):number {
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max) throw new Error('Invalid config integer');
  return value;
 }
 function agents(value:unknown):Agent[]{
  if(!Array.isArray(value)||!value.length||value.some(a=>typeof a!=='string'||!Object.hasOwn(adapters,a))||new Set(value).size!==value.length) throw new Error('Invalid provider list');
  return [...value] as Agent[];
 }
 const providers=agents(obj.providers===undefined?Object.keys(adapters):obj.providers);
 const routing:Config['routing']={};
 const raw=obj.routing===undefined?{}:obj.routing;
 if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw new Error('Invalid routing');
 for(const [role,list] of Object.entries(raw)){
  if(!roles.includes(role as Role)) throw new Error('Unknown role: '+role);
  const selected=agents(list);
  if(selected.some(a=>!providers.includes(a))) throw new Error('Routing references disabled provider');
  routing[role as Role]=selected;
 }
 return {contextLimit:integer(obj.contextLimit===undefined?4000:obj.contextLimit,0,100000),timeoutMs:integer(obj.timeoutMs===undefined?300000:obj.timeoutMs,1,1800000),providers,routing};
}
export function selectProvider(config:Config,role:Role,unavailable:readonly Agent[]=[]):Agent {
 if(!roles.includes(role)) throw new Error('Unknown role');
 const available=(config.routing[role]??config.providers).find(a=>!unavailable.includes(a));
 if(!available) throw new Error('No available provider for '+role);
 return available;
}
