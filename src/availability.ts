import { selectProvider } from './config.ts';
import type {Config,Role} from './config.ts';
import type {Agent} from './core.ts';
export type AvailabilityReason='quota'|'maintenance'|'disabled'|'missing_executable';
export class ProviderAvailability {
 readonly #entries=new Map<Agent,{reason:AvailabilityReason;until:number|null}>();
 mark(provider:Agent,reason:AvailabilityReason,until:number|null=null):void {
  if(until!==null&&(!Number.isSafeInteger(until)||until<0))throw new Error('Invalid expiry');
  this.#entries.set(provider,{reason,until});
 }
 clear(provider:Agent):void{this.#entries.delete(provider);}
 unavailable(now=Date.now()):Agent[]{
  return [...this.#entries].filter(([,v])=>v.until===null||v.until>now).map(([a])=>a);
 }
 choose(config:Config,role:Role,now=Date.now()):Agent{
  return selectProvider(config,role,this.unavailable(now));
 }
}
/** Only a confirmed pre-launch failure permits automatic failover.
 * Never infer quota exhaustion from arbitrary provider text.
 */
export function canFailover(result:{status:string;launchErrorCode?:string}):boolean{
 return result.status==='spawn_error'&&result.launchErrorCode==='ENOENT';
}
