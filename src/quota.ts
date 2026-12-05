import {adapters} from './core.ts';
import type {Agent} from './core.ts';
import type {ModelCandidate} from './model-routing.ts';

export type QuotaSnapshot=Readonly<{provider:Agent;model?:string;remaining:number;limit:number;unit:'tokens'|'requests';observedAt:number;resetAt?:number;source:'observed'|'configured'|'estimated'}>;
const validTime=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const count=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const key=(provider:Agent,model:string|undefined,unit:string)=>JSON.stringify([provider,model??null,unit]);
/** Quota snapshots are caller-supplied, not authenticated provider data.
 * Expired or stale evidence is unknown, not automatically replenished.
 * Only fresh observed zero counts exclude candidates; estimates remain advisory.
 */
export function applyQuotaSnapshots(candidates:readonly ModelCandidate[],snapshots:readonly QuotaSnapshot[],now:number,maxAgeMs:number){
 if(!validTime(now)||!validTime(maxAgeMs)||maxAgeMs===0||snapshots.length>10000)throw new Error('Invalid quota policy');
 const seen=new Set<string>();
 for(const s of snapshots){
  if(!s||!Object.hasOwn(adapters,s.provider)||(s.model!==undefined&&(typeof s.model!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,199}$/.test(s.model)))||!count(s.remaining)||!count(s.limit)||s.limit===0||s.remaining>s.limit||!['tokens','requests'].includes(s.unit)||!validTime(s.observedAt)||s.observedAt>now||(s.resetAt!==undefined&&(!validTime(s.resetAt)||s.resetAt<s.observedAt))||!['observed','configured','estimated'].includes(s.source))throw new Error('Invalid quota snapshot');
  const k=key(s.provider,s.model,s.unit);
  if(seen.has(k))throw new Error('Duplicate quota snapshot');
  seen.add(k);
 }
 return candidates.map(candidate=>{
  const relevant=snapshots.filter(s=>s.provider===candidate.provider&&(s.model===undefined||s.model===candidate.model));
  const fresh=relevant.filter(s=>now-s.observedAt<=maxAgeMs&&(s.resetAt===undefined||now<s.resetAt));
  // Only normalized fractions can be compared across distinct quota units.
  const observed=fresh.filter(s=>s.source==='observed');
  const exhausted=observed.some(s=>s.remaining===0);
  const quota=observed.length?Math.min(...observed.map(s=>s.remaining/s.limit)):undefined;
  return {candidate:{...candidate,quota,quotaExhausted:candidate.quotaExhausted===true||exhausted},evidence:{observed:observed.length,advisory:fresh.length-observed.length,stale:relevant.length-fresh.length,advisoryFraction:fresh.length?Math.min(...fresh.map(s=>s.remaining/s.limit)):null}};
 });
}
