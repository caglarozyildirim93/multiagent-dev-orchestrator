import {execFileSync} from 'node:child_process';
import {lstatSync,realpathSync,readFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {redact,buildContext} from './context.ts';

const allowed=new Set(['.ts','.tsx','.js','.jsx','.mjs','.cjs','.py','.go','.rs','.java','.cs','.md','.css','.html','.sql']);
const denied=/(?:^|[\/\\])(?:\.git|node_modules|vendor|dist|build|secrets?|credentials?|private|\.env[^\/\\]*)(?:[\/\\]|$)|(?:secret|credential|password|token|private[-_]?key)/i;
const words=(s:string)=>new Set(s.toLowerCase().match(/[a-z0-9_]{3,}/g)??[]);
export function selectFileContext(repo:string,goal:string,limit:number){
 if(!Number.isSafeInteger(limit)||limit<0||limit>100000)throw new Error('Invalid file context limit');
 if(limit===0)return {text:'',selected:0,scannedChars:0,outputChars:0,duplicateFiles:0};
 const root=realpathSync(repo);
 const paths=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',timeout:10000,maxBuffer:4194304,stdio:['ignore','pipe','pipe']}).split('\0').filter(Boolean);
 const query=words(goal);
 const ranked=[...new Set(paths)].filter(p=>allowed.has(extname(p).toLowerCase())&&!denied.test(p)).map(p=>({p,score:[...words(p.replace(/[^a-z0-9_]/gi,' '))].filter(w=>query.has(w)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||(a.p<b.p?-1:a.p>b.p?1:0)).slice(0,24);
 const refs:{id:string;output:string}[]=[];const hashes=new Set<string>();let scannedChars=0,duplicateFiles=0;
 for(const {p} of ranked){
  try{
   const file=resolve(root,p);const rel=relative(root,file);
   if(!rel||rel==='..'||rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))||isAbsolute(rel))continue;
   const stat=lstatSync(file);
   if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32768||realpathSync(file)!==file)continue;
   const raw=readFileSync(file,'utf8');if(raw.includes('\0')||raw.includes('\uFFFD'))continue;
   scannedChars+=raw.length;
   const clean=redact(raw);
   const hash=createHash('sha256').update(clean).digest('hex');
   if(hashes.has(hash)){duplicateFiles++;continue;}hashes.add(hash);
   refs.push({id:'file:'+p,output:clean});
   if(refs.length>=8)break;
  }catch{ /* unreadable or changed files are skipped */ }
 }
 const result=buildContext(refs,limit);
 return {text:result.text,selected:result.included,scannedChars,outputChars:result.outputChars,duplicateFiles};
}
