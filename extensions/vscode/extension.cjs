'use strict';
const vscode=require('vscode');
const fs=require('node:fs');
const {buildPreviewArgs,preview}=require('./preview.cjs');
function activate(context){
 const output=vscode.window.createOutputChannel('MultiAgent Orchestrator');
 context.subscriptions.push(output);
 const items=[
  ['Preview task graph','orchestrator.previewTasks'],
  ['Preview MCP policy','orchestrator.previewMcp'],
  ['Show output','orchestrator.showOutput']
 ];
 const tree={getTreeItem(item){return item;},getChildren(parent){return parent?[]:items.map(([label,command])=>{const item=new vscode.TreeItem(label);item.command={command,title:label};return item;});}};
 context.subscriptions.push(vscode.window.registerTreeDataProvider('orchestrator.commands',tree));
 let busy=false;
 const localPick=async(label,folder=false)=>{
  const selection=await vscode.window.showOpenDialog({title:label,canSelectFiles:!folder,canSelectFolders:folder,canSelectMany:false,openLabel:'Select'});
  const uri=selection?.[0];if(!uri)return;
  if(uri.scheme!=='file')throw new Error('Local filesystem required');
  return fs.realpathSync(uri.fsPath);
 };
 async function run(mode){
  if(!vscode.workspace.isTrusted){vscode.window.showWarningMessage('A trusted workspace is required.');return;}
  if(busy){vscode.window.showInformationMessage('A preview is already running.');return;}
  busy=true;
  try{
   const root=await localPick('Select trusted orchestrator source checkout',true);if(!root)return;
   const node=await localPick('Select trusted Node.js 22.6+ executable');if(!node)return;
   const input=await localPick(mode==='plan-tasks'?'Select tasks JSON':'Select MCP registry JSON');if(!input)return;
   let config;
   if(mode==='plan-tasks'&&await vscode.window.showQuickPick(['Default configuration','Select configuration file'])==='Select configuration file'){config=await localPick('Select orchestrator configuration JSON');if(!config)return;}
   const args=buildPreviewArgs(root,mode,input,config);
   const confirmed=await vscode.window.showWarningMessage('Execute local Node.js and CLI code from the selected checkout? Only choose code you trust. No provider execution flag is supplied.',{modal:true,detail:root+'\n'+node},'Run preview');
   if(confirmed!=='Run preview')return;
   await vscode.window.withProgress({location:vscode.ProgressLocation.Notification,title:'Orchestrator preview',cancellable:true},async(_,token)=>{
    const controller=new AbortController();const sub=token.onCancellationRequested(()=>controller.abort());
    if(token.isCancellationRequested)controller.abort();
    try{const result=await preview(node,args,root,controller.signal);output.clear();output.appendLine(JSON.stringify(result,null,2));output.show(true);}finally{sub.dispose();}
   });
  }catch(error){vscode.window.showErrorMessage('Orchestrator: '+(error instanceof Error?error.message:'Preview failed'));}
  finally{busy=false;}
 }
 context.subscriptions.push(vscode.commands.registerCommand('orchestrator.previewTasks',()=>run('plan-tasks')),vscode.commands.registerCommand('orchestrator.previewMcp',()=>run('preview-mcp')),vscode.commands.registerCommand('orchestrator.showOutput',()=>output.show()));
}
module.exports={activate};
