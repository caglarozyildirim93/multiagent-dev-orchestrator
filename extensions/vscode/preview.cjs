'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const MAX_OUTPUT = 262144;
function buildPreviewArgs(root, mode, input, config) {
 if (!path.isAbsolute(root) || !path.isAbsolute(input)) throw new Error('Absolute local paths required');
 if (mode !== 'plan-tasks' && mode !== 'preview-mcp') throw new Error('Unsupported preview mode');
 if (config !== undefined && (mode !== 'plan-tasks' || !path.isAbsolute(config))) throw new Error('Invalid configuration path');
 const cli = path.join(root,'src','cli.ts');
 if (!fs.statSync(cli).isFile()) throw new Error('Select a trusted orchestrator checkout');
 return ['--experimental-strip-types',cli,mode,input,...(config ? ['--config',config] : [])];
}
function preview(executable, args, cwd, signal) {
 if (!path.isAbsolute(executable) || !path.isAbsolute(cwd)) return Promise.reject(new Error('Absolute executable and working directory required'));
 if (signal?.aborted) return Promise.reject(new Error('Preview cancelled'));
 return new Promise((resolve,reject)=>{
  const child = spawn(executable,args,{cwd,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
  const stdout=[]; let bytes=0, reason, done=false, escalation;
  const finish=(error,result)=>{
   if(done)return;done=true;clearTimeout(timer);clearTimeout(escalation);signal?.removeEventListener('abort',abort);
   if(error)reject(error);else resolve(result);
  };
  const stop=(message)=>{
   if(done||reason)return;reason=message;child.kill();
   escalation=setTimeout(()=>{child.kill('SIGKILL');child.stdout.destroy();child.stderr.destroy();finish(new Error(reason));},1000);
  };
  const abort=()=>stop('Preview cancelled');
  const timer=setTimeout(()=>stop('Preview timed out'),15000);
  signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)abort();
  function collect(chunk,keep){
   bytes+=chunk.length;
   if(bytes>MAX_OUTPUT){stop('Preview output exceeded limit');return;}
   if(keep&&!reason)stdout.push(chunk);
  }
  child.stdout.on('data',chunk=>collect(chunk,true));
  child.stderr.on('data',chunk=>collect(chunk,false));
  child.once('error',()=>finish(new Error('Could not start Node.js')));
  child.once('close',code=>{
   if(reason||code!==0)return finish(new Error(reason||'Preview failed; check local CLI and input'));
   try{finish(null,JSON.parse(Buffer.concat(stdout).toString('utf8')));}catch{finish(new Error('Invalid preview response'));}
  });
 });
}
module.exports={buildPreviewArgs,preview};
