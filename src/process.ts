import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';

export type ProcessResult = {status:'succeeded'|'failed'|'timeout'|'cancelled'|'output_limit'|'spawn_error'; exitCode:number|null; launchErrorCode?:string; stdout:string; stderr:string; durationMs:number};
export type ProcessOptions = {cwd:string;timeoutMs:number;maxOutputBytes?:number;signal?:AbortSignal;env?:NodeJS.ProcessEnv};
export async function runProcess(command:string,args:readonly string[],options:ProcessOptions):Promise<ProcessResult>{
 const cap=options.maxOutputBytes??262144;
 if(!Number.isSafeInteger(cap)||cap<1||cap>4194304) throw new Error('Invalid output limit');
 if(!Number.isSafeInteger(options.timeoutMs)||options.timeoutMs<1||options.timeoutMs>1800000) throw new Error('Invalid timeout');
 const start=performance.now();
 if(options.signal?.aborted)return {status:'cancelled',exitCode:null,stdout:'',stderr:'',durationMs:0};
 return new Promise(resolve=>{
  let status:ProcessResult['status']|undefined;
  let launchErrorCode:string|undefined;
  let launched=false;
  let bytes=0;
  const stdout:Buffer[]=[],stderr:Buffer[]=[];
  const child=spawn(command,[...args],{cwd:options.cwd,env:options.env,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let escalation:ReturnType<typeof setTimeout>|undefined;
  let settled=false;
  let exitCode:number|null=null;
  const finish=()=>{
   if(settled)return;settled=true;
   clearTimeout(timer);if(escalation)clearTimeout(escalation);
   options.signal?.removeEventListener('abort',abort);
   resolve({status:status??(exitCode===0?'succeeded':'failed'),exitCode,launchErrorCode,stdout:Buffer.concat(stdout).toString('utf8'),stderr:Buffer.concat(stderr).toString('utf8'),durationMs:Math.round(performance.now()-start)});
  };
  const stop=(reason:ProcessResult['status'])=>{
   if(status||settled)return;
   status=reason;
   child.kill('SIGTERM');
   escalation=setTimeout(()=>{
    child.kill('SIGKILL');child.stdout.destroy();child.stderr.destroy();child.unref();finish();
   },1000);
  };
  const collect=(target:Buffer[],chunk:Buffer)=>{
   const remaining=cap-bytes;
   if(remaining>0){const part=chunk.subarray(0,remaining);target.push(part);bytes+=part.length;}
   if(chunk.length>remaining)stop('output_limit');
  };
  child.stdout.on('data',chunk=>collect(stdout,chunk));
  child.stderr.on('data',chunk=>collect(stderr,chunk));
  const abort=()=>stop('cancelled');
  const timer=setTimeout(()=>stop('timeout'),options.timeoutMs);
  options.signal?.addEventListener('abort',abort,{once:true});
  if(options.signal?.aborted)abort();
  child.once('spawn',()=>{launched=true;});
  child.on('error',(error:NodeJS.ErrnoException)=>{
   if(!launched&&!status){status='spawn_error';launchErrorCode=error.code;}
   else status??='failed';
  });
  child.once('exit',code=>{exitCode=code;});
  child.once('close',code=>{exitCode=code;finish();});
 });
}
