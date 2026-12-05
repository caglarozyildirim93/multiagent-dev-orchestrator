import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function git(cwd:string,args:string[]):string {
 return execFileSync('git',args,{cwd,encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}}).trim();
}
export type Workspace = Readonly<{path:string; baseCommit:string; taskId:string}>;
/** Local trusted Git repository only. Worktrees are not security sandboxes. */
export class WorkspaceManager {
 readonly #repo:string;
 readonly #base:string;
 readonly #root:string;
 readonly #owned=new Map<string,Workspace>();
 #closed=false;
 constructor(repo:string){
  this.#repo=realpathSync.native(git(realpathSync.native(repo),['rev-parse','--show-toplevel']));
  this.#base=git(this.#repo,['rev-parse','--verify','HEAD^{commit}']);
  this.#root=mkdtempSync(join(tmpdir(),'orchestrator-'));
 }
 create(taskId:string):Workspace {
  if(this.#closed) throw new Error('Workspace manager closed');
  if(!/^[a-zA-Z0-9_-]{1,64}$/.test(taskId)||this.#owned.has(taskId)) throw new Error('Invalid or duplicate task ID');
  const path=join(this.#root,'task-'+taskId);
  git(this.#repo,['worktree','add','--detach','--',path,this.#base]);
  const workspace=Object.freeze({path,baseCommit:this.#base,taskId});
  this.#owned.set(taskId,workspace);
  return workspace;
 }
 remove(taskId:string):void {
  const w=this.#owned.get(taskId);
  if(!w) throw new Error('Unknown workspace');
  if(git(w.path,['rev-parse','HEAD'])!==w.baseCommit) throw new Error('Workspace contains commits; retain for review');
  if(git(w.path,['status','--porcelain=v1','--untracked-files=all','--ignored'])) throw new Error('Workspace contains changes; retain for review');
  git(this.#repo,['worktree','remove','--',w.path]);
  this.#owned.delete(taskId);
 }
 close():void {
  if(this.#closed)return;
  if(this.#owned.size) throw new Error('Workspaces remain; review before cleanup');
  rmdirSync(this.#root);
  this.#closed=true;
 }
}

/** Read-only identity check for a retained detached worktree in a trusted local
 * repository. Does not authenticate task outputs or authorize execution.
 */
export function verifyRetainedWorkspace(repo:string,workspace:string,baseCommit:string):Workspace {
 if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(baseCommit))throw new Error('Invalid base commit');
 const root=realpathSync.native(git(realpathSync.native(repo),['rev-parse','--show-toplevel']));
 const path=realpathSync.native(workspace);
 if(path===root||realpathSync.native(git(path,['rev-parse','--show-toplevel']))!==path)throw new Error('Expected separate worktree root');
 const common=(cwd:string)=>realpathSync.native(git(cwd,['rev-parse','--path-format=absolute','--git-common-dir']));
 if(common(root)!==common(path))throw new Error('Workspace repository mismatch');
 if(git(path,['rev-parse','--verify','HEAD^{commit}'])!==baseCommit)throw new Error('Workspace revision mismatch');
 if(git(path,['rev-parse','--abbrev-ref','HEAD'])!=='HEAD')throw new Error('Expected detached worktree');
 return Object.freeze({path,baseCommit,taskId:'pipeline'});
}
