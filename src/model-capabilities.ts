import {adapters} from './core.ts';
import type {Agent} from './core.ts';

export const reasoningLevels=['low','medium','high','extra-high'] as const;
export type ReasoningLevel=typeof reasoningLevels[number];
export type ModelCapability=Readonly<{provider:Agent;model:string;contextTokens?:number;reasoning?:readonly ReasoningLevel[];toolCalling?:boolean;structuredOutput?:boolean;source:'configured'|'documented'|'observed';verifiedAt?:number}>;
export type ModelRequirements={minContextTokens?:number;reasoning?:ReasoningLevel;toolCalling?:boolean;structuredOutput?:boolean};
const fields=['provider','model','contextTokens','reasoning','toolCalling','structuredOutput','source','verifiedAt'];
function tokens(value:unknown):value is number{return typeof value==='number'&&Number.isSafeInteger(value)&&value>0;}
function validate(raw:unknown):ModelCapability{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid model capability');
 const p=raw as Record<string,unknown>;
 if(Object.keys(p).some(k=>!fields.includes(k)))throw new Error('Unknown capability field');
 if(typeof p.provider!=='string'||!Object.hasOwn(adapters,p.provider)||typeof p.model!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,199}$/.test(p.model))throw new Error('Invalid model identity');
 if(p.contextTokens!==undefined&&!tokens(p.contextTokens))throw new Error('Invalid context capacity');
 if(p.reasoning!==undefined&&(!Array.isArray(p.reasoning)||p.reasoning.some(v=>!reasoningLevels.includes(v))||new Set(p.reasoning).size!==p.reasoning.length))throw new Error('Invalid reasoning levels');
 for(const k of ['toolCalling','structuredOutput'])if(p[k]!==undefined&&typeof p[k]!=='boolean')throw new Error('Invalid capability flag');
 if(!['configured','documented','observed'].includes(p.source as string))throw new Error('Invalid evidence source');
 if(p.verifiedAt!==undefined&&(!Number.isSafeInteger(p.verifiedAt)||Number(p.verifiedAt)<0))throw new Error('Invalid evidence timestamp');
 return Object.freeze({...p,reasoning:p.reasoning===undefined?undefined:Object.freeze([...(p.reasoning as ReasoningLevel[])])}) as ModelCapability;
}
/** Caller-supplied claims, not authenticated provider evidence. No execution or flags. */
export class ModelCapabilityRegistry{
 readonly #records=new Map<string,ModelCapability>();
 constructor(records:readonly unknown[]){
  if(records.length>512)throw new Error('Capability registry too large');
  for(const raw of records){
   const record=validate(raw);
   const key=JSON.stringify([record.provider,record.model]);
   if(this.#records.has(key))throw new Error('Duplicate model capability');
   this.#records.set(key,record);
  }
 }
 get(provider:Agent,model:string):ModelCapability|undefined{return this.#records.get(JSON.stringify([provider,model]));}
 matches(provider:Agent,model:string,requirements:ModelRequirements):boolean{
  if(requirements.minContextTokens!==undefined&&!tokens(requirements.minContextTokens))throw new Error('Invalid required context');
  if(requirements.reasoning!==undefined&&!reasoningLevels.includes(requirements.reasoning))throw new Error('Invalid required reasoning');
  for(const k of ['toolCalling','structuredOutput'] as const)if(requirements[k]!==undefined&&typeof requirements[k]!=='boolean')throw new Error('Invalid required capability');
  const c=this.get(provider,model);
  return !!c&&(requirements.minContextTokens===undefined||(c.contextTokens!==undefined&&c.contextTokens>=requirements.minContextTokens))&&(requirements.reasoning===undefined||c.reasoning?.includes(requirements.reasoning)===true)&&(requirements.toolCalling!==true||c.toolCalling===true)&&(requirements.structuredOutput!==true||c.structuredOutput===true);
 }
}
