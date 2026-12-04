import {lstatSync,readdirSync,openSync,fstatSync,readSync,closeSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {adapters} from './core.ts';
const MAX_FILE=262144;
const validId=/^[a-zA-Z0-9_-]{1,64}$/;
const statuses=['pending','running','succeeded','failed','blocked','cancelled'];
const processStatuses=['succeeded','failed','timeout','cancelled','output_limit','spawn_error'];
const isProvider=(v:unknown)=>typeof v==='string'&&Object.hasOwn(adapters,v);
const integer=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;
export function parseRunRecord(raw:unknown){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Invalid record');
 const r=raw as Record<string,any>;
 if(r.schemaVersion!==1||typeof r.createdAt!=='string'||r.createdAt.length>40||!Number.isFinite(Date.parse(r.createdAt)))throw new Error('Invalid record version or time');
 if(!Array.isArray(r.tasks)||r.tasks.length<1||r.tasks.length>500||!Array.isArray(r.processes)||r.processes.length>2000||!Array.isArray(r.context)||r.context.length>500)throw new Error('Invalid record arrays');
 const ids=new Set<string>();
 const tasks=r.tasks.map(t=>{
  if(!t||typeof t.id!=='string'||!validId.test(t.id)||ids.has(t.id)||!isProvider(t.provider)||!statuses.includes(t.status))throw new Error('Invalid task record');
  ids.add(t.id);return {id:t.id as string,provider:t.provider as string,status:t.status as string};
 });
 const processes=r.processes.map(p=>{
  if(!p||!ids.has(p.id)||(p.provider!==undefined&&!isProvider(p.provider))||!processStatuses.includes(p.status)||!integer(p.durationMs,86400000))throw new Error('Invalid process record');
  return {id:p.id as string,provider:p.provider as string|undefined,status:p.status as string,durationMs:p.durationMs as number};
 });
 const seen=new Set<string>();
 const context=r.context.map(c=>{
  if(!c||!ids.has(c.id)||seen.has(c.id)||!integer(c.inputChars,1000000000)||!integer(c.outputChars,100000)||!integer(c.included,500))throw new Error('Invalid context record');
  seen.add(c.id);return {id:c.id as string,inputChars:c.inputChars as number,outputChars:c.outputChars as number,included:c.included as number};
 });
 return {createdAt:new Date(r.createdAt).toISOString(),tasks,processes,context};
}
export function readRunRecords(directory:string){
 const root=realpathSync(directory);
 const entries=readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()&&/^run-[a-zA-Z0-9_-]{1,80}$/.test(e.name)).sort((a,b)=>a.name.localeCompare(b.name));
 const records:Array<ReturnType<typeof parseRunRecord>>=[];let skipped=0;
 for(const entry of entries.slice(0,200)){
  try{
   const folder=join(root,entry.name),file=join(folder,'metadata.json');
   if(realpathSync(folder)!==folder||!lstatSync(file).isFile()||realpathSync(file)!==file)throw new Error('Unsafe record path');
   const fd=openSync(file,'r');
   try{
    const st=fstatSync(fd);if(!st.isFile()||st.size>MAX_FILE)throw new Error('Record too large');
    const buf=Buffer.alloc(MAX_FILE+1);const n=readSync(fd,buf,0,buf.length,0);
    if(n>MAX_FILE)throw new Error('Record too large');
    records.push(parseRunRecord(JSON.parse(buf.subarray(0,n).toString('utf8'))));
   }finally{closeSync(fd);}
  }catch{skipped++;}
 }
 return {records:records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),skipped,truncated:entries.length>200};
}
const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function renderDashboard(data:ReturnType<typeof readRunRecords>):string{
 const tasks=data.records.flatMap(r=>r.tasks);
 const processes=data.records.flatMap(r=>r.processes);
 const context=data.records.flatMap(r=>r.context);
 const success=tasks.filter(t=>t.status==='succeeded').length;
 const rows=data.records.map(r=>'<section><h2>'+escape(r.createdAt)+'</h2><table><thead><tr><th>Task</th><th>Provider</th><th>Status</th></tr></thead><tbody>'+r.tasks.map(t=>'<tr><td>'+escape(t.id)+'</td><td>'+escape(t.provider)+'</td><td>'+escape(t.status)+'</td></tr>').join('')+'</tbody></table></section>').join('');
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Orchestrator run history</title><style>body{font:16px system-ui;background:#101820;color:#e7edf4;max-width:960px;margin:32px auto;padding:0 20px}section,article{background:#192634;padding:18px;border:1px solid #34475b;border-radius:10px;margin:16px 0}h1{font-size:30px}h2{font-size:18px}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:10px;border-bottom:1px solid #34475b}small{color:#b9c9d9}a{color:#8dcaff}</style><body><h1>MultiAgent Orchestrator</h1><p>Local run history · read-only</p><article><strong>'+data.records.length+' runs · '+success+'/'+tasks.length+' tasks succeeded</strong><p>Recorded process duration: '+processes.reduce((n,p)=>n+p.durationMs,0)+' ms · Context supplied: '+context.reduce((n,c)=>n+c.outputChars,0)+' characters</p><small>Process duration is summed, not wall-clock time. Characters are not tokens. Skipped invalid records: '+data.skipped+(data.truncated?' · Listing capped at 200 directories':'')+'</small></article>'+ (rows||'<p>No recorded runs found.</p>')+'<p>Regenerate this report to refresh the snapshot.</p></body></html>';
}
/** Snapshot-only dashboard. No network server, remote access or write endpoints. */
export function dashboardHtml(directory:string):string{return renderDashboard(readRunRecords(directory));}
