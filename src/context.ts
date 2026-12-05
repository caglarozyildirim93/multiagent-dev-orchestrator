export type Reference = {id:string;output:string};
/** Best-effort masking, not a guarantee against disclosure. */
export function redact(text:string):string {
 return text.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,'[REDACTED KEY]')
 .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g,'[REDACTED TOKEN]')
 .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,'Bearer [REDACTED]')
 .replace(/((?:password|api[_-]?key|access[_-]?token|secret)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,'$1[REDACTED]');
}
/** Fair character budget across dependencies; complete JSON records only. */
export function buildContext(refs:readonly Reference[],limit:number):{text:string;inputChars:number;outputChars:number;included:number}{
 if(!Number.isSafeInteger(limit)||limit<0||limit>100000)throw new Error('Invalid context limit');
 const inputChars=refs.reduce((n,r)=>n+r.output.length,0);
 const unique=[...new Map(refs.map(r=>[r.id,r])).values()];
 const lines:string[]=[];let remaining=limit;
 for(let i=0;i<unique.length;i++){
  const r=unique[i], clean=redact(r.output);
  const budget=Math.floor(remaining/(unique.length-i))-(lines.length?1:0);
  const encode=(n:number)=>JSON.stringify({task:r.id,output:clean.slice(0,n)});
  if(encode(0).length>budget)continue;
  let lo=0,hi=Math.min(clean.length,budget);
  while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(encode(mid).length<=budget)lo=mid;else hi=mid-1;}
  const line=encode(lo);remaining-=line.length+(lines.length?1:0);lines.push(line);
 }
 const text=lines.join('\n');return {text,inputChars,outputChars:text.length,included:lines.length};
}
