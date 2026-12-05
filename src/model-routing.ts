import type {Agent} from './core.ts';
import type {Role} from './config.ts';

export type ModelCandidate={provider:Agent;model:string;available:boolean;quotaExhausted?:boolean;fit:Partial<Record<Role,number>>;success?:number;quota?:number;economy?:number;speed?:number};
const weights={fit:30,success:25,quota:20,economy:15,speed:10} as const;
function score(value:number|undefined):number{
 if(value===undefined)return 0.5;
 if(!Number.isFinite(value)||value<0||value>1)throw new Error('Invalid model metric');
 return value;
}
/** Pure advisory ranking. Unknown metrics use a neutral prior, not measured evidence.
 * Availability and known exhausted quotas are hard exclusions.
 * Never invokes a provider or changes user permissions.
 */
export function rankModels(role:Role,candidates:readonly ModelCandidate[]){
 const seen=new Set<string>();
 const ranked=[];
 for(const c of candidates){
  if(typeof c.model!=='string'||!c.model.trim()||c.model.length>200)throw new Error('Invalid model identity');
  const key=JSON.stringify([c.provider,c.model]);
  if(seen.has(key))throw new Error('Duplicate model candidate');
  seen.add(key);
  if(c.available!==true||c.quotaExhausted===true)continue;
  const values={fit:c.fit[role],success:c.success,quota:c.quota,economy:c.economy,speed:c.speed};
  const components=Object.entries(weights).map(([metric,weight])=>{
   const value=values[metric as keyof typeof values];
   return {metric,weight,value:score(value),estimated:value===undefined};
  });
  ranked.push({provider:c.provider,model:c.model,score:components.reduce((sum,m)=>sum+m.value*m.weight,0),evidenceWeight:components.reduce((sum,m)=>sum+(m.estimated?0:m.weight),0),components});
 }
 return ranked.sort((a,b)=>b.score-a.score||b.evidenceWeight-a.evidenceWeight||(a.provider<b.provider?-1:a.provider>b.provider?1:a.model<b.model?-1:a.model>b.model?1:0));
}
