import {canFailover} from './availability.ts';
import type {Agent} from './core.ts';
import type {previewReasoningRouting} from './reasoning.ts';
type Preview=ReturnType<typeof previewReasoningRouting>;
type Target=Preview['ranked'][number];
export type SwitchAttempt=Readonly<{provider:Agent;model:string;status:string;launchErrorCode?:string}>;
/** Consumes a fresh policy-filtered preview. Never launches a process.
 * Only a confirmed ENOENT before launch can permit automatic fallback.
 * A missing executable excludes all models on that provider for this task.
 * The caller must obtain a new preview when evidence or policy changes.
 */
export function previewModelSwitch(preview:Preview,attempts:readonly SwitchAttempt[]=[],allowFailover=false,maxAttempts=3){
 if(!Number.isSafeInteger(maxAttempts)||maxAttempts<1||maxAttempts>16||!Array.isArray(attempts)||attempts.length>maxAttempts)throw new Error('Invalid switch attempt budget');
 const result=(decision:'recommended'|'review-required'|'attempt-limit'|'no-eligible-model'|'failover-disabled'|'completed',target:Target|null=null)=>({decision,target,execution:false as const,attempts:attempts.length});
 if(attempts.some(a=>a.status==='succeeded'))return result('completed');
 if(attempts.some(a=>!canFailover(a)))return result('review-required');
 if(attempts.length&&allowFailover!==true)return result('failover-disabled');
 if(attempts.length>=maxAttempts)return result('attempt-limit');
 const excluded=new Set(attempts.map(a=>a.provider));
 const next=preview.ranked.find(c=>!excluded.has(c.provider));
 return next?result('recommended',next):result('no-eligible-model');
}
