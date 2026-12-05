import {accessSync,constants,statSync,realpathSync} from 'node:fs';
import {join,isAbsolute,extname} from 'node:path';
import {adapters} from './core.ts';
import type {Agent} from './core.ts';
export type LauncherStatus='found'|'unsupported_wrapper'|'not_found';
/** Inspect absolute PATH entries without executing provider commands.
 * Windows batch wrappers are reported, never launched through a shell.
 * This is advisory; PATH and executables must still be trusted.
 */
export function inspectLauncher(command:string,env:NodeJS.ProcessEnv=process.env,platform:NodeJS.Platform=process.platform):{status:LauncherStatus;path?:string}{
 if(!/^[a-zA-Z0-9_-]{1,64}$/.test(command))throw new Error('Invalid command name');
 const pathValue=platform==='win32'?Object.entries(env).find(([k])=>k.toUpperCase()==='PATH')?.[1]:env.PATH;
 const paths=(pathValue??'').split(platform==='win32'?';':':').filter(p=>p&&isAbsolute(p)).slice(0,512);
 let wrapper:string|undefined;
 for(const directory of paths){
  const names=platform==='win32'?[command+'.exe',command+'.com',command+'.cmd',command+'.bat',command+'.ps1']:[command];
  for(const name of names){
   try{
    const file=join(directory,name);
    if(!statSync(file).isFile())continue;
    if(platform==='win32'&&['.cmd','.bat','.ps1'].includes(extname(file).toLowerCase())){wrapper??=realpathSync(file);continue;}
    accessSync(file,platform==='win32'?constants.F_OK:constants.X_OK);
    return {status:'found',path:realpathSync(file)};
   }catch{}
  }
 }
 return wrapper?{status:'unsupported_wrapper',path:wrapper}:{status:'not_found'};
}
export function doctor(env:NodeJS.ProcessEnv=process.env){
 const [major,minor]=process.versions.node.split('.').map(Number);
 return {platform:process.platform,architecture:process.arch,node:process.versions.node,nodeSupported:major>22||(major===22&&minor>=6),git:inspectLauncher('git',env),providers:Object.entries(adapters).map(([id,[command]])=>({id:id as Agent,...inspectLauncher(command,env)})),execution:false,authenticationChecked:false};
}
