import { parseConfig, selectProvider } from './config.ts';
import type { Role } from './config.ts';
import type { Agent } from './core.ts';
import { readFileSync } from 'node:fs';
import { runPipeline } from './pipeline.ts';
import { planWaves } from './tasks.ts';
import { plan } from './core.ts';
import { parseOptions } from './options.ts';
import { spawnSync } from 'node:child_process';
import { openSync, readSync, closeSync, fstatSync } from 'node:fs';
try {
 const argv=process.argv.slice(2);
 if(argv[0]==='run-tasks'){
  if(!argv[1]||!argv[2]||argv[2]!=='--execute'||!(argv.length===3||(argv.length===5&&argv[3]==='--config'&&argv[4]))) throw new Error('Usage: run-tasks <tasks.json> --execute [--config <config.json>]');
  const config=parseConfig(argv[4]?JSON.parse(readFileSync(argv[4],'utf8')):{});
  const controller=new AbortController();
  const interrupt=()=>controller.abort();
  process.once('SIGINT',interrupt);
  try {
   const result=await runPipeline(JSON.parse(readFileSync(argv[1],'utf8')),config,process.cwd(),{execute:true,signal:controller.signal});
   console.log(JSON.stringify(result,null,2));
   if(result.tasks.some(t=>t.status!=='succeeded'))process.exitCode=1;
  } finally {process.removeListener('SIGINT',interrupt);}
 } else if(argv[0]==='plan-tasks'){
  if(!argv[1]||!(argv.length===2||(argv.length===4&&argv[2]==='--config'&&argv[3]))) throw new Error('Usage: plan-tasks <tasks.json> [--config <config.json>]');
  const config=parseConfig(argv[3]?JSON.parse(readFileSync(argv[3],'utf8')):{});
  console.log(JSON.stringify({mode:'preview',waves:planWaves(JSON.parse(readFileSync(argv[1],'utf8')),config)},null,2));
 } else {
 const o=parseOptions(argv);
 const config=parseConfig(o.configPath?JSON.parse(readFileSync(o.configPath,'utf8')):{});
 const agent=o.agent.startsWith('role:')?selectProvider(config,o.agent.slice(5) as Role):o.agent;
 if(!config.providers.includes(agent as Agent)) throw new Error('Provider not enabled: '+agent);
 const limit=o.explicitLimit?o.limit:config.contextLimit;
 const timeout=o.explicitTimeout?o.timeout:config.timeoutMs;
 let context='';
 if(o.contextPath && limit>0){
  const fd=openSync(o.contextPath,'r');
  try {
   if(!fstatSync(fd).isFile()) throw new Error('Context must be a regular file');
   const buffer=Buffer.alloc(limit*4);
   const n=readSync(fd,buffer,0,buffer.length,0);
   context=buffer.subarray(0,n).toString('utf8');
  } finally {closeSync(fd);}
 }
 const [command,...args]=plan(agent,o.task,context,limit);
 if(!o.execute) console.log(JSON.stringify({command,args,timeout},null,2));
 else {
  const result=spawnSync(command,args,{stdio:'inherit',shell:false,timeout});
  if(result.error) throw result.error;
  process.exitCode=result.status ?? 1;
 }
 }
} catch(error){console.error(error instanceof Error ? error.message : String(error));process.exitCode=1;}
