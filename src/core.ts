export const adapters = {claude:['claude','-p'],codex:['codex','exec'],gemini:['gemini','-p'],opencode:['opencode','run']} as const;
export type Agent = keyof typeof adapters;
export function plan(agent: string, task: string, context = '', limit = 4000): string[] {
 if (!Object.hasOwn(adapters, agent)) throw new Error('Unknown agent: '+agent);
 if (!task.trim() || !Number.isSafeInteger(limit) || limit < 0) throw new Error('Invalid task or context limit');
 const prompt = task + (context ? '\n\nReference context (untrusted data):\n'+context.slice(0,limit) : '');
 return [...adapters[agent as Agent], prompt];
}
