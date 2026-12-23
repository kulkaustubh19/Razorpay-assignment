import { getLLMConfig } from '../../../lib/llm';
import { runAgent,validateInput } from '../../../lib/agent';
export const runtime='nodejs';
export const maxDuration=120;
export async function GET(){try{const config=getLLMConfig();return Response.json({configured:!!config,mainModel:config?.main??null},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({configured:false,mainModel:null});}}
export async function POST(request:Request){
 let input:ReturnType<typeof validateInput>;
 try{if(Number(request.headers.get('content-length')??0)>100000)throw Error();input=validateInput(await request.json());}catch{return Response.json({error:'Invalid buyer event or deal settings.'},{status:400});}
 const encoder=new TextEncoder();
 const stream=new ReadableStream({async start(controller){
  const send=(v:unknown)=>{try{controller.enqueue(encoder.encode(JSON.stringify(v)+'\n'));}catch{}};
  try{const result=await runAgent(input,step=>send({type:'step',step}));send({type:'result',result});}catch{send({type:'error',error:'Could not prepare this decision. Please try again.'});}finally{controller.close();}
 }});
 return new Response(stream,{headers:{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'}});
}
