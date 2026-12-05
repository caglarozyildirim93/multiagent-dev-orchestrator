import {adapters} from './core.ts';
import type {Agent} from './core.ts';
export type UsageEntry={id:string;provider:Agent;model:string;inputTokens:number;outputTokens:number};
export type Price={provider:Agent;model:string;inputPerMillion:number;outputPerMillion:number};
const provider=(v:unknown):v is Agent=>typeof v==='string'&&Object.hasOwn(adapters,v);
const model=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_.:/-]{1,128}$/.test(v);
const count=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=1000000000;
const rate=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1000000;
function object(x:unknown):Record<string,unknown>{
 if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('Expected object');
 return x as Record<string,unknown>;
}
const key=(p:Agent,m:string)=>p+'\0'+m;
/** Caller-imported provider measurements only; rates supplied by user in USD.
 * No inferred tokens, subscription billing, or live pricing lookup. */
export function summarizeUsage(input:unknown,pricing:unknown){
 if(!Array.isArray(input)||input.length>10000||!Array.isArray(pricing)||pricing.length>1000)throw new Error('Invalid usage or price list');
 const rates=new Map<string,Price>();
 for(const raw of pricing){
  const p=object(raw);
  if(!provider(p.provider)||!model(p.model)||!rate(p.inputPerMillion)||!rate(p.outputPerMillion))throw new Error('Invalid price');
  const k=key(p.provider,p.model);if(rates.has(k))throw new Error('Duplicate price');
  rates.set(k,{provider:p.provider,model:p.model,inputPerMillion:p.inputPerMillion,outputPerMillion:p.outputPerMillion});
 }
 const ids=new Set<string>();
 const groups=new Map<string,{provider:Agent;model:string;inputTokens:number;outputTokens:number;entries:number;estimatedCostUsd:number|null}>();
 let pricedEntries=0,unpricedEntries=0,knownCost=0,inputTokens=0,outputTokens=0;
 for(const raw of input){
  const e=object(raw);
  if(typeof e.id!=='string'||! /^[a-zA-Z0-9_-]{1,128}$/.test(e.id)||ids.has(e.id)||!provider(e.provider)||!model(e.model)||!count(e.inputTokens)||!count(e.outputTokens))throw new Error('Invalid or duplicate usage entry');
  ids.add(e.id);
  const k=key(e.provider,e.model),p=rates.get(k);
  const g=groups.get(k)??{provider:e.provider,model:e.model,inputTokens:0,outputTokens:0,entries:0,estimatedCostUsd:p?0:null};
  g.inputTokens+=e.inputTokens;g.outputTokens+=e.outputTokens;g.entries++;
  inputTokens+=e.inputTokens;outputTokens+=e.outputTokens;
  if(p){const cost=(e.inputTokens*p.inputPerMillion+e.outputTokens*p.outputPerMillion)/1000000;g.estimatedCostUsd=(g.estimatedCostUsd??0)+cost;knownCost+=cost;pricedEntries++;}else unpricedEntries++;
  groups.set(k,g);
 }
 return {source:'caller-imported',currency:'USD',inputTokens,outputTokens,pricedEntries,unpricedEntries,knownEstimatedCostUsd:knownCost,totalEstimatedCostUsd:unpricedEntries?null:knownCost,groups:[...groups.values()]};
}
