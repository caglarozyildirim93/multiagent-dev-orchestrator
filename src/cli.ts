import { plan } from './core.ts';
import { parseOptions } from './options.ts';
import { spawnSync } from 'node:child_process';
import { openSync, readSync, closeSync, fstatSync } from 'node:fs';
try {
 const o=parseOptions(process.argv.slice(2));
 let context='';
 if(o.contextPath && o.limit>0){
  const fd=openSync(o.contextPath,'r');
  try {
   if(!fstatSync(fd).isFile()) throw new Error('Context must be a regular file');
   const buffer=Buffer.alloc(o.limit*4);
   const n=readSync(fd,buffer,0,buffer.length,0);
   context=buffer.subarray(0,n).toString('utf8');
  } finally {closeSync(fd);}
 }
 const [command,...args]=plan(o.agent,o.task,context,o.limit);
 if(!o.execute) console.log(JSON.stringify({command,args,timeout:o.timeout},null,2));
 else {
  const result=spawnSync(command,args,{stdio:'inherit',shell:false,timeout:o.timeout});
  if(result.error) throw result.error;
  process.exitCode=result.status ?? 1;
 }
} catch(error){console.error(error instanceof Error ? error.message : String(error));process.exitCode=1;}
