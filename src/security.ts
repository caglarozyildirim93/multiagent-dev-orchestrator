import {adapters} from './core.ts';
import type {Agent} from './core.ts';
const baseNames=new Set(['PATH','HOME','USERPROFILE','HOMEDRIVE','HOMEPATH','SYSTEMROOT','WINDIR','COMSPEC','PATHEXT','TEMP','TMP','TMPDIR','APPDATA','LOCALAPPDATA','LANG','LC_ALL','TERM','COLORTERM','XDG_CONFIG_HOME','XDG_CACHE_HOME','XDG_DATA_HOME']);
const credentials:Record<Agent,readonly string[]>={claude:['ANTHROPIC_API_KEY'],codex:['OPENAI_API_KEY'],gemini:['GEMINI_API_KEY','GOOGLE_API_KEY'],opencode:[]};
/** Opt-in reduced environment, not an OS sandbox. Home and PATH remain trusted. */
export function restrictedEnvironment(provider:Agent,source:NodeJS.ProcessEnv=process.env,includeProviderKey=false):NodeJS.ProcessEnv{
 if(!Object.hasOwn(adapters,provider))throw new Error('Unknown provider');
 const allowed=new Set([...baseNames,...(includeProviderKey===true?credentials[provider]:[])]);
 const result:NodeJS.ProcessEnv=Object.create(null);
 const seen=new Set<string>();
 for(const [name,value] of Object.entries(source)){
  const normalized=process.platform==='win32'?name.toUpperCase():name;
  if(!allowed.has(normalized)||value===undefined)continue;
  if(seen.has(normalized))throw new Error('Ambiguous environment variable');
  seen.add(normalized);result[name]=value;
 }
 return result;
}
export function authorizeProvider(provider:Agent,allowed:readonly Agent[],execute:boolean):void{
 if(execute!==true)throw new Error('Explicit execution approval required');
 if(!Object.hasOwn(adapters,provider)||!allowed.includes(provider))throw new Error('Provider not authorized');
}
