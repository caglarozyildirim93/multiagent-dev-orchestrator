import {adapters} from './core.ts';
import type {Agent} from './core.ts';
import type {Config,Role} from './config.ts';
import {doctor} from './doctor.ts';
import {rankModels} from './model-routing.ts';
import type {ModelCandidate} from './model-routing.ts';

/** Explicit caller-supplied inventory, not a live provider catalog.
 * Launcher presence does not prove authentication or model entitlement.
 * No commands, network requests or credential reads.
 */
export function previewModelDiscovery(config:Config,role:Role,inventory:readonly ModelCandidate[],diagnostics:ReturnType<typeof doctor>=doctor(),unavailable:readonly Agent[]=[]){
 if(inventory.length>512)throw new Error('Model inventory too large');
 const allowed=config.routing[role]??config.providers;
 const launchers=new Map(diagnostics.providers.map(p=>[p.id,p.status]));
 const candidates=inventory.map(c=>{
  if(!Object.hasOwn(adapters,c.provider))throw new Error('Unknown model provider');
  return {...c,available:c.available===true&&allowed.includes(c.provider)&&config.providers.includes(c.provider)&&!unavailable.includes(c.provider)&&launchers.get(c.provider)==='found'};
 });
 return {source:'caller-supplied' as const,execution:false,authenticationChecked:false,entitlementChecked:false,ranked:rankModels(role,candidates)};
}
