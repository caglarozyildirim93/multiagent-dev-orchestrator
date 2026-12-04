#!/usr/bin/env node
'use strict';
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<6)){
 console.error('MultiAgent Dev Orchestrator requires Node.js 22.6 or newer.');
 process.exitCode=1;
}else{
 import('../dist/cli.js').catch(error=>{
  console.error('Unable to start installed CLI: '+(error instanceof Error?error.message:String(error)));
  process.exitCode=1;
 });
}
