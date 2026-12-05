import {benchmark} from './benchmark.ts';
import {doctor} from './doctor.ts';
import {authorizeProvider,restrictedEnvironment} from './security.ts';
import { parseConfig, selectProvider } from './config.ts';
import type { Role } from './config.ts';
import type { Agent } from './core.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import {expandWorkflow} from './workflow.ts';
import {summarizeUsage} from './usage.ts';
import { dashboardHtml } from './dashboard.ts';
import {parseMcpServers} from './mcp-policy.ts';
import {planRecovery} from './recovery-plan.ts';
import {inspectCheckpoint} from './checkpoint.ts';
import { saveRunMetadata } from './memory.ts';
import { selectFileContext } from './file-context.ts';
import { runParallel } from './parallel.ts';
import { runPipeline } from './pipeline.ts';
import { planWaves } from './tasks.ts';
import { plan } from './core.ts';
import { parseOptions } from './options.ts';
import { execFileSync, spawnSync } from 'node:child_process';
import { openSync, readSync, closeSync, fstatSync } from 'node:fs';
try {
 const argv=process.argv.slice(2);
 const restrictedEnv=(argv[0]==='run-tasks'||argv[0]==='run-parallel')&&argv.at(-1)==='--restricted-env';
 if(restrictedEnv)argv.pop();
 if(argv[0]==='plan-recovery'){
  if(!argv[1]||!argv[2])throw new Error('Usage: plan-recovery <state.json> <tasks.json> [--config <path>] [--ack <task-id>]...');
  let configPath:string|undefined;const acknowledged:string[]=[];
  for(let i=3;i<argv.length;i+=2){
   const value=argv[i+1];if(!value||value.startsWith('--'))throw new Error('Missing option value');
   if(argv[i]==='--config'&&!configPath)configPath=value;
   else if(argv[i]==='--ack')acknowledged.push(value);
   else throw new Error('Unknown or duplicate option');
  }
  const config=parseConfig(configPath?JSON.parse(readFileSync(configPath,'utf8')):{});
  const revision=execFileSync('git',['rev-parse','--verify','HEAD^{commit}'],{encoding:'utf8',timeout:10000}).trim();
  console.log(JSON.stringify(planRecovery(argv[1],JSON.parse(readFileSync(argv[2],'utf8')),config,revision,acknowledged),null,2));
 } else if(argv[0]==='benchmark'){
  if(argv.length>3||argv.slice(1).some(x=>!/^\d+$/.test(x)))throw new Error('Usage: benchmark [iterations] [task-count]');
  console.log(JSON.stringify(await benchmark(argv[1]===undefined?5:Number(argv[1]),argv[2]===undefined?100:Number(argv[2])),null,2));
 } else if(argv[0]==='doctor'){
  if(argv.length!==1)throw new Error('Usage: doctor');
  console.log(JSON.stringify(doctor(),null,2));
 } else if(argv[0]==='build-workflow'){
  if(!argv[1]||!argv[2]||!argv[3]||!(argv.length===4||(argv.length===6&&argv[4]==='--config'&&argv[5])))throw new Error('Usage: build-workflow <template.json> <values.json> <new-tasks.json> [--config <path>]');
  const config=parseConfig(argv[5]?JSON.parse(readFileSync(argv[5],'utf8')):{});
  const result=expandWorkflow(JSON.parse(readFileSync(argv[1],'utf8')),JSON.parse(readFileSync(argv[2],'utf8')),config);
  writeFileSync(argv[3],JSON.stringify(result.tasks,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log(JSON.stringify(result,null,2));
 } else if(argv[0]==='usage-report'){
  if(argv.length!==3||!argv[1]||!argv[2])throw new Error('Usage: usage-report <usage.json> <pricing.json>');
  console.log(JSON.stringify(summarizeUsage(JSON.parse(readFileSync(argv[1],'utf8')),JSON.parse(readFileSync(argv[2],'utf8'))),null,2));
 } else if(argv[0]==='dashboard'){
  if(argv.length!==3||!argv[1]||!argv[2])throw new Error('Usage: dashboard <run-record-directory> <new-output.html>');
  writeFileSync(argv[2],dashboardHtml(argv[1]),{flag:'wx',mode:0o600});
  console.log('Local dashboard written');
 } else if(argv[0]==='preview-mcp'){
  if(argv.length!==2||!argv[1])throw new Error('Usage: preview-mcp <mcp.json>');
  const servers=parseMcpServers(JSON.parse(readFileSync(argv[1],'utf8')));
  console.log(JSON.stringify({mode:'policy-preview',servers:servers.map(s=>({id:s.id,allowedTools:s.allowedTools})),execution:false},null,2));
 } else if(argv[0]==='inspect-checkpoint'){
  if(!argv[1]||!argv[2]||!(argv.length===3||(argv.length===5&&argv[3]==='--config'&&argv[4])))throw new Error('Usage: inspect-checkpoint <state.json> <tasks.json> [--config <path>]');
  const config=parseConfig(argv[4]?JSON.parse(readFileSync(argv[4],'utf8')):{});
  const revision=execFileSync('git',['rev-parse','--verify','HEAD^{commit}'],{encoding:'utf8',timeout:10000}).trim();
  console.log(JSON.stringify(inspectCheckpoint(argv[1],JSON.parse(readFileSync(argv[2],'utf8')),config,revision),null,2));
 } else if(argv[0]==='run-parallel'){
  if(!argv[1]||argv[2]!=='--execute'||argv[3]!=='--concurrency'||!/^\d+$/.test(argv[4]??'')||!(argv.length===5||(argv.length===7&&argv[5]==='--config'&&argv[6])))throw new Error('Usage: run-parallel <tasks.json> --execute --concurrency <1..16> [--config <path>] [--restricted-env]');
  const config=parseConfig(argv[6]?JSON.parse(readFileSync(argv[6],'utf8')):{});
  const controller=new AbortController();
  const interrupt=()=>controller.abort();
  process.once('SIGINT',interrupt);
  try{
   const result=await runParallel(JSON.parse(readFileSync(argv[1],'utf8')),config,process.cwd(),{execute:true,maxConcurrency:Number(argv[4]),signal:controller.signal,restrictedEnv});
   console.log(JSON.stringify(result,null,2));
   if(result.tasks.some(t=>t.status!=='succeeded'))process.exitCode=1;
  }finally{process.removeListener('SIGINT',interrupt);}
 } else if(argv[0]==='preview-context'){
  if(argv.length!==3||!argv[1]||!/^\d+$/.test(argv[2]))throw new Error('Usage: preview-context <goal> <character-limit>');
  console.log(JSON.stringify(selectFileContext(process.cwd(),argv[1],Number(argv[2])),null,2));
 } else if(argv[0]==='run-tasks'){
  if(!argv[1]||argv[2]!=='--execute')throw new Error('Usage: run-tasks <tasks.json> --execute [--config <path>] [--record <directory>] [--checkpoint <directory>] [--failover] [--restricted-env]');
  let configPath:string|undefined,recordDir:string|undefined,checkpointDir:string|undefined,allowFailover=false;
  for(let i=3;i<argv.length;){
   if(argv[i]==='--failover'&&!allowFailover){allowFailover=true;i++;continue;}
   const value=argv[i+1];
   if(!value||value.startsWith('--'))throw new Error('Missing option value');
   if(argv[i]==='--config'&&!configPath)configPath=value;
   else if(argv[i]==='--record'&&!recordDir)recordDir=value;
   else if(argv[i]==='--checkpoint'&&!checkpointDir)checkpointDir=value;
   else throw new Error('Unknown or duplicate option: '+argv[i]);
   i+=2;
  }
  const config=parseConfig(configPath?JSON.parse(readFileSync(configPath,'utf8')):{});
  const controller=new AbortController();
  const interrupt=()=>controller.abort();
  process.once('SIGINT',interrupt);
  try {
   const result=await runPipeline(JSON.parse(readFileSync(argv[1],'utf8')),config,process.cwd(),{execute:true,signal:controller.signal,allowFailover,checkpointDir,restrictedEnv});
   console.log(JSON.stringify(result,null,2));
   if(recordDir)console.error('Local metadata: '+saveRunMetadata(recordDir,result));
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
  authorizeProvider(agent as Agent,config.providers,o.execute);
  const result=spawnSync(command,args,{stdio:'inherit',shell:false,timeout});
  if(result.error) throw result.error;
  process.exitCode=result.status ?? 1;
 }
 }
} catch(error){console.error(error instanceof Error ? error.message : String(error));process.exitCode=1;}
