import 'server-only';
export class ModelHTTPError extends Error {
  constructor(public readonly status:number){super(`Model request failed (HTTP ${status}).`);this.name='ModelHTTPError';}
}
export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };
export function getLLMConfig() {
  const provider=process.env.LLM_PROVIDER?.trim();
  const geminiKey=process.env.GEMINI_API_KEY?.trim();
  const geminiModel=process.env.GEMINI_MODEL?.trim();
  if((!provider||provider==='gemini')&&geminiKey&&geminiModel){
    return {provider:'gemini' as const,key:geminiKey,main:geminiModel.replace(/^models\//,''),fallback:process.env.GEMINI_FALLBACK_MODEL?.trim().replace(/^models\//,''),url:'https://generativelanguage.googleapis.com/v1beta'};
  }
  const baseURL=process.env.LLM_BASE_URL?.trim().replace(/\/$/,'');
  const key=process.env.LLM_API_KEY?.trim();
  const main=process.env.LLM_MODEL?.trim();
  const fallback=process.env.LLM_FALLBACK_MODEL?.trim();
  if(provider!=='openai-compatible'||!baseURL||!key||!main)return null;
  const url=new URL(baseURL);
  if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))return null;
  return {provider:'openai-compatible' as const,url:`${baseURL}/chat/completions`,key,main,fallback};
}
export async function callLLM(model:string,messages:ChatMessage[],timeoutMs=10000):Promise<string>{
  const config=getLLMConfig();if(!config)throw new Error('LLM is not configured.');
  const gemini=config.provider==='gemini';
  const body=gemini?{
    systemInstruction:{parts:[{text:messages.filter(m=>m.role==='system').map(m=>m.content).join('\n')}]},
    contents:messages.filter(m=>m.role!=='system').map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),
    generationConfig:{responseMimeType:'application/json',temperature:0},
  }:{model,messages,response_format:{type:'json_object'},temperature:0};
  let response:Response;
  try{response=await fetch(gemini?`${config.url}/models/${encodeURIComponent(model)}:generateContent`:config.url,{
    method:'POST',cache:'no-store',signal:AbortSignal.timeout(Math.max(1,Math.min(10000,Math.floor(timeoutMs)))),
    headers:gemini?{'x-goog-api-key':config.key,'Content-Type':'application/json'}:{Authorization:`Bearer ${config.key}`,'Content-Type':'application/json'},
    body:JSON.stringify(body),
  });
  }catch(error){
    const e=error as {name?:string;cause?:{code?:string}};
    const code=e.name==='TimeoutError'?'TIMEOUT':e.cause?.code;
    console.error('[QuotePilot LLM]',{code:typeof code==='string'&&/^[A-Z0-9_]{1,60}$/.test(code)?code:'NETWORK_ERROR'});
    throw new Error('Model transport failed.');
  }
  // Never include raw provider errors, request headers or credentials in logs or browser responses.
  if(!response.ok){console.error('[QuotePilot LLM]',{code:response.status});throw new ModelHTTPError(response.status);}
  const result=await response.json();
  const content=gemini?result?.candidates?.[0]?.content?.parts?.filter((p:{text?:string;thought?:boolean})=>typeof p.text==='string'&&!p.thought).map((p:{text:string})=>p.text).join(''):result?.choices?.[0]?.message?.content;
  if(typeof content!=='string'||!content.trim()||content.length>30_000)throw new Error('Invalid model response.');
  return content;
}
