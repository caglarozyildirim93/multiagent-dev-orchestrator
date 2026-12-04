#!/usr/bin/env node
'use strict';
const {spawn}=require('node:child_process');
const {join}=require('node:path');
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<6)){
 console.error('MultiAgent Orchestrator requires Node.js 22.6 or newer.');
 process.exitCode=1;
}else{
 const child=spawn(process.execPath,['--experimental-strip-types',join(__dirname,'..','src','cli.ts'),...process.argv.slice(2)],{stdio:'inherit',shell:false,windowsHide:true});
 let interrupted=false;
 const interrupt=()=>{if(!interrupted){interrupted=true;child.kill('SIGINT');}};
 process.on('SIGINT',interrupt);
 child.once('error',()=>{console.error('Could not start Orchestrator CLI');process.exitCode=1;});
 child.once('close',(code)=>{process.removeListener('SIGINT',interrupt);process.exitCode=interrupted?130:(code??1);});
}
