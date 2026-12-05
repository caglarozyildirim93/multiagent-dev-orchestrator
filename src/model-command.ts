import {plan,adapters} from './core.ts';
import type {Agent} from './core.ts';
import {reasoningLevels} from './model-capabilities.ts';
import type {ReasoningLevel} from './model-capabilities.ts';
export type ModelTarget=Readonly<{provider:Agent;model:string;reasoning:ReasoningLevel}>;
/** Only Codex has an explicit experimental mapping here. Never silently
 * substitute a default model or omit the requested reasoning level.
 * Live CLI compatibility still requires an opt-in smoke test.
 */
export function compileModelCommand(target:ModelTarget,goal:string,context:string,limit:number):string[]{
 if(!Object.hasOwn(adapters,target.provider)||typeof target.model!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,199}$/.test(target.model)||!reasoningLevels.includes(target.reasoning))throw new Error('Invalid model target');
 if(target.provider!=='codex')throw new Error('Model argument mapping not supported for '+target.provider);
 const [command,subcommand,prompt]=plan(target.provider,goal,context,limit);
 const effort=target.reasoning==='extra-high'?'xhigh':target.reasoning;
 return [command,subcommand,'--model',target.model,'-c','model_reasoning_effort="'+effort+'"','--',prompt];
}
