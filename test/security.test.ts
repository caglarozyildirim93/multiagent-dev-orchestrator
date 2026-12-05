import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restrictedEnvironment,authorizeProvider} from '../src/security.ts';
import {runProcess} from '../src/process.ts';
test('restricted environment excludes unrelated credentials and injection variables',()=>{
 const env={PATH:'path',HOME:'home',OPENAI_API_KEY:'fake-openai',ANTHROPIC_API_KEY:'fake-anthropic',GITHUB_TOKEN:'fake-github',NODE_OPTIONS:'--require arbitrary',LD_PRELOAD:'arbitrary',CUSTOM_SECRET:'fake'};
 const result=restrictedEnvironment('codex',env,true);
 assert.equal(result.PATH,'path');assert.equal(result.OPENAI_API_KEY,'fake-openai');
 for(const name of ['ANTHROPIC_API_KEY','GITHUB_TOKEN','NODE_OPTIONS','LD_PRELOAD','CUSTOM_SECRET'])assert.equal(result[name],undefined);
 assert.equal(restrictedEnvironment('codex',env).OPENAI_API_KEY,undefined);
});
test('requires explicit provider authorization',()=>{
 assert.doesNotThrow(()=>authorizeProvider('codex',['codex'],true));
 assert.throws(()=>authorizeProvider('claude',['codex'],true));
 assert.throws(()=>authorizeProvider('codex',['codex'],false));
});
test('actual subprocess receives only supplied environment',async()=>{
 const result=await runProcess(process.execPath,['-e','console.log(JSON.stringify({keep:process.env.KEEP,secret:process.env.TEST_PRIVATE_SECRET??null}))'],{cwd:process.cwd(),timeoutMs:10000,env:{...restrictedEnvironment('codex'),KEEP:'yes'}});
 assert.equal(result.status,'succeeded');assert.deepEqual(JSON.parse(result.stdout),{keep:'yes',secret:null});
});
