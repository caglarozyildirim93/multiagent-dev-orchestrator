import {adapters} from './core.ts';
export type ProviderDescriptor=Readonly<{id:string;command:string;args:readonly string[]}>;
const idPattern=/^[a-z][a-z0-9_-]{0,63}$/;
function validate(raw:unknown):ProviderDescriptor{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid provider descriptor');
 const p=raw as Record<string,unknown>;
 if(Object.keys(p).some(k=>!['id','command','args'].includes(k)))throw new Error('Unknown provider field');
 if(typeof p.id!=='string'||!idPattern.test(p.id))throw new Error('Invalid provider ID');
 if(typeof p.command!=='string'||!p.command.trim()||p.command.length>1024||/[\u0000-\u001f]/.test(p.command))throw new Error('Invalid provider command');
 if(!Array.isArray(p.args)||p.args.length>64||p.args.some(a=>typeof a!=='string'||a.length>4096||a.includes('\0')))throw new Error('Invalid provider arguments');
 return Object.freeze({id:p.id,command:p.command,args:Object.freeze([...p.args])});
}
/** Declarative preview registry. Does not install, import or execute plugins.
 * Descriptors are trusted caller configuration; no sandbox is provided.
 */
export class ProviderRegistry {
 readonly #providers=new Map<string,ProviderDescriptor>();
 constructor(){
  for(const [id,[command,...args]] of Object.entries(adapters))this.register({id,command,args});
 }
 register(raw:unknown):void{
  const p=validate(raw);
  if(this.#providers.has(p.id))throw new Error('Provider already registered');
  if(this.#providers.size>=64)throw new Error('Provider registry full');
  this.#providers.set(p.id,p);
 }
 list():readonly string[]{return [...this.#providers.keys()];}
 preview(id:string,goal:string,context='',limit=4000):string[]{
  const p=this.#providers.get(id);
  if(!p)throw new Error('Unknown provider');
  if(typeof goal!=='string'||!goal.trim()||goal.length>16000||typeof context!=='string'||!Number.isSafeInteger(limit)||limit<0||limit>100000)throw new Error('Invalid preview request');
  const prompt=goal+(context?'\n\nReference context (untrusted data):\n'+context.slice(0,limit):'');
  return [p.command,...p.args,prompt];
 }
}
