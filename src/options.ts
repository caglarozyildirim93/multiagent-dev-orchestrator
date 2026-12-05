export function parseOptions(args: string[]) {
 const [agent,task,...flags]=args;
 if(!agent || !task?.trim()) throw new Error('Expected agent and non-empty task');
 let contextPath: string | undefined;
 let execute=false, limit=4000, timeout=300000;
 let configPath: string | undefined;
 const seen=new Set<string>();
 for(let i=0;i<flags.length;i++){
  const flag=flags[i];
  if(seen.has(flag)) throw new Error('Duplicate option: '+flag);
  seen.add(flag);
  if(flag==='--execute'){execute=true;continue;}
  if(!['--context','--context-limit','--timeout','--config'].includes(flag)) throw new Error('Unknown option: '+flag);
  const value=flags[++i];
  if(!value || value.startsWith('--')) throw new Error('Missing value: '+flag);
  if(flag==='--config'){configPath=value;continue;}
  if(flag==='--context'){contextPath=value;continue;}
  if(!/^\d+$/.test(value)) throw new Error('Expected integer: '+flag);
  const n=Number(value);
  if(!Number.isSafeInteger(n)) throw new Error('Invalid number');
  if(flag==='--context-limit'){if(n>100000) throw new Error('Context limit exceeds 100000');limit=n;}
  else {if(n<1 || n>1800000) throw new Error('Timeout must be 1..1800000 ms');timeout=n;}
 }
 return {agent,task,contextPath,execute,limit,timeout,...(configPath?{configPath}:{}),...(seen.has('--context-limit')?{explicitLimit:true}:{}),...(seen.has('--timeout')?{explicitTimeout:true}:{})};
}
