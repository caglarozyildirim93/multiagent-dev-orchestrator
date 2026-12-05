/** Local policy only. No MCP transport or server launch is performed here. */
export type McpServer={id:string;command:string;args:string[];allowedTools:string[]};
const identifier=/^[a-zA-Z0-9_-]{1,64}$/;
const toolName=/^[a-zA-Z0-9_.-]{1,128}$/;
function object(value:unknown):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Expected object');
 return value as Record<string,unknown>;
}
export function parseMcpServers(input:unknown):McpServer[]{
 if(!Array.isArray(input)||input.length>32)throw new Error('Expected at most 32 MCP servers');
 const ids=new Set<string>();
 return input.map(raw=>{
  const s=object(raw);
  if(Object.keys(s).some(k=>!['id','command','args','allowedTools'].includes(k)))throw new Error('Unknown MCP server field');
  if(typeof s.id!=='string'||!identifier.test(s.id)||ids.has(s.id))throw new Error('Invalid or duplicate server ID');
  if(typeof s.command!=='string'||!s.command.trim()||s.command.length>1024||s.command.includes('\0'))throw new Error('Invalid MCP command');
  if(!Array.isArray(s.args)||s.args.length>64||s.args.some(a=>typeof a!=='string'||a.length>4096||a.includes('\0')))throw new Error('Invalid MCP arguments');
  if(!Array.isArray(s.allowedTools)||s.allowedTools.length>128||s.allowedTools.some(t=>typeof t!=='string'||!toolName.test(t))||new Set(s.allowedTools).size!==s.allowedTools.length)throw new Error('Invalid tool allowlist');
  ids.add(s.id);
  return {id:s.id,command:s.command,args:[...s.args],allowedTools:[...s.allowedTools]};
 });
}
export type McpDecision={allowed:boolean;reason:'allowed'|'unknown_server'|'tool_not_allowed'|'approval_required'};
export function authorizeTool(servers:readonly McpServer[],serverId:string,tool:string,approved:boolean=false):McpDecision{
 const server=servers.find(s=>s.id===serverId);
 if(!server)return {allowed:false,reason:'unknown_server'};
 if(!server.allowedTools.includes(tool))return {allowed:false,reason:'tool_not_allowed'};
 if(approved!==true)return {allowed:false,reason:'approval_required'};
 return {allowed:true,reason:'allowed'};
}
/** Filter discovery results to the explicit allowlist; server claims are untrusted. */
export function filterDiscoveredTools(servers:readonly McpServer[],serverId:string,names:unknown):string[]{
 if(!Array.isArray(names)||names.length>2048||names.some(n=>typeof n!=='string'||!toolName.test(n)))throw new Error('Invalid discovered tools');
 const allowed=servers.find(s=>s.id===serverId)?.allowedTools??[];
 return [...new Set(names as string[])].filter(n=>allowed.includes(n));
}
