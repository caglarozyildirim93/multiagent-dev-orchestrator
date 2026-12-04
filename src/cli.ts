import { plan } from './core.ts';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
try {
 const [agent, task, ...flags] = process.argv.slice(2);
 if (!agent || !task) throw new Error('Usage: npm start -- <claude|codex|gemini|opencode> "task" [--context file] [--execute]');
 let context = '', execute = false;
 for (let i=0;i<flags.length;i++) {
  if (flags[i]==='--execute') execute=true;
  else if (flags[i]==='--context' && flags[i+1]) context=readFileSync(flags[++i],'utf8');
  else throw new Error('Unknown or incomplete option: '+flags[i]);
 }
 const [command,...args]=plan(agent,task,context);
 if (!execute) console.log(JSON.stringify({command,args},null,2));
 else {
  const result=spawnSync(command,args,{stdio:'inherit',shell:false,timeout:300000});
  if(result.error) throw result.error;
  process.exitCode=result.status ?? 1;
 }
} catch(error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode=1; }
