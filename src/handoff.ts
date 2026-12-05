import {createHash} from 'node:crypto';
import {redact} from './context.ts';

export type Handoff = Readonly<{schemaVersion:1;runId:string;taskId:string;output:string;digest:string}>;
const hash=(runId:string,taskId:string,output:string)=>createHash('sha256').update(JSON.stringify([1,runId,taskId,output])).digest('hex');
function validate(runId:string,taskId:string,limit:number){
 if(!/^[a-f0-9]{64}$/.test(runId)||!/^[a-zA-Z0-9_-]{1,64}$/.test(taskId))throw new Error('Invalid handoff identity');
 if(!Number.isSafeInteger(limit)||limit<0||limit>100000)throw new Error('Invalid handoff limit');
}
/** Explicit opt-in only. Masking is best effort; digest detects corruption, not malicious rewriting. */
export function createHandoff(runId:string,taskId:string,output:string,limit:number,approved:boolean):Handoff{
 if(approved!==true)throw new Error('Explicit handoff persistence approval required');
 validate(runId,taskId,limit);
 if(typeof output!=='string'||output.length>1000000)throw new Error('Invalid handoff output');
 const clean=redact(output).slice(0,limit);
 return Object.freeze({schemaVersion:1,runId,taskId,output:clean,digest:hash(runId,taskId,clean)});
}
export function verifyHandoff(value:unknown,runId:string,taskId:string,limit:number):string{
 validate(runId,taskId,limit);
 if(!value||typeof value!=='object')throw new Error('Invalid handoff');
 const h=value as Partial<Handoff>;
 if(h.schemaVersion!==1||h.runId!==runId||h.taskId!==taskId||typeof h.output!=='string'||h.output.length>limit||h.digest!==hash(runId,taskId,h.output))throw new Error('Invalid handoff integrity or identity');
 return h.output;
}
