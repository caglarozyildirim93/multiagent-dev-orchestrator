import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { PipelineResult } from './pipeline.ts';
/** Opt-in local metadata only. No prompts, output, absolute workspace paths or error strings. */
export function saveRunMetadata(directory:string,result:PipelineResult):string{
 const root=resolve(directory);
 mkdirSync(root,{recursive:true,mode:0o700});
 const folder=mkdtempSync(join(root,'run-'));
 const path=join(folder,'metadata.json');
 const record={schemaVersion:1,createdAt:new Date().toISOString(),tasks:result.tasks.map(t=>({id:t.id,provider:t.provider,status:t.status})),processes:result.processes.map(p=>({id:p.id,provider:p.provider,status:p.status,exitCode:p.exitCode,durationMs:p.durationMs})),context:result.context.map(c=>({id:c.id,inputChars:c.inputChars,outputChars:c.outputChars,included:c.included}))};
 writeFileSync(path,JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});
 return path;
}
