import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseMcpServers,authorizeTool,filterDiscoveredTools} from '../src/mcp-policy.ts';
const raw=[{id:'local',command:'node',args:['server.js'],allowedTools:['read_file']}];
test('explicit per-tool allowlist and approval are both required',()=>{
 const servers=parseMcpServers(raw);
 assert.deepEqual(authorizeTool(servers,'local','read_file'),{allowed:false,reason:'approval_required'});
 assert.equal(authorizeTool(servers,'local','read_file',true).allowed,true);
 assert.equal(authorizeTool(servers,'local','write_file',true).allowed,false);
 assert.equal(authorizeTool(servers,'other','read_file',true).allowed,false);
 assert.deepEqual(filterDiscoveredTools(servers,'local',['write_file','read_file','read_file']),['read_file']);
});
test('rejects invalid configuration and wildcard permissions',()=>{
 for(const x of [[...raw,...raw],[{...raw[0],allowedTools:['*']}],[{...raw[0],env:{SECRET:'value'}}],[{...raw[0],args:[1]}],[{...raw[0],id:'../escape'}]])assert.throws(()=>parseMcpServers(x));
 assert.throws(()=>filterDiscoveredTools(parseMcpServers(raw),'local',[{}]));
});
test('empty allowlist denies all tools',()=>assert.equal(authorizeTool(parseMcpServers([{...raw[0],allowedTools:[]}]),'local','read_file',true).allowed,false));
