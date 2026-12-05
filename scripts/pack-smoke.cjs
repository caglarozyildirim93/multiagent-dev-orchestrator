'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const npm=process.env.npm_execpath;
if(!npm)throw new Error('Run via npm run test:pack');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'orchestrator-pack-'));
const run=(command,args,cwd)=>execFileSync(command,args,{cwd,encoding:'utf8',timeout:120000,stdio:['ignore','pipe','pipe']});
const npmRun=(args,cwd)=>run(process.execPath,[npm,...args],cwd);
try{
 // No package publication, remote dependencies or installation scripts.
 const [packed]=JSON.parse(npmRun(['pack','--json','--ignore-scripts','--pack-destination',temp],root));
 const files=packed.files.map(f=>f.path);
 assert.ok(files.includes('dist/cli.js'));assert.ok(files.includes('bin/orchestrator.cjs'));
 assert.ok(!files.some(f=>f.startsWith('src/')||f.startsWith('test/')||f.startsWith('.git')||f.endsWith('.ts')));
 const install=path.join(temp,'install');fs.mkdirSync(install);
 fs.writeFileSync(path.join(install,'package.json'),JSON.stringify({name:'orchestrator-local-smoke',private:true}));
 npmRun(['install','--offline','--ignore-scripts','--no-audit','--no-fund','--package-lock=false',path.join(temp,packed.filename)],install);
 const entry=path.join(install,'node_modules','multiagent-dev-orchestrator','bin','orchestrator.cjs');
 const doctor=JSON.parse(run(process.execPath,[entry,'doctor'],install));
 assert.equal(doctor.execution,false);
 const preview=JSON.parse(run(process.execPath,[entry,'claude','Synthetic preview'],install));
 assert.equal(preview.command,'claude');assert.ok(preview.args.includes('Synthetic preview'));
 const shim=path.join(install,'node_modules','.bin',process.platform==='win32'?'orchestrator.cmd':'orchestrator');
 assert.ok(fs.existsSync(shim));
 assert.equal(JSON.parse(npmRun(['exec','--offline','--','orchestrator','doctor'],install)).execution,false);
 console.log('Local tarball installation and preview smoke tests passed.');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
