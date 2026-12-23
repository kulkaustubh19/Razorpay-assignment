'use client';
import { actions,useStore } from './store';
import type { ActivityStep } from '../lib/agent-types';
import { formatMoney,shortDate } from '../lib/tools';
const nodes=[
 {id:'inbox',name:'Buyer inbox',icon:'↳',x:50,y:9},
 {id:'supervisor',name:'Decision supervisor',icon:'✧',x:50,y:29},
 {id:'stock',name:'Stock checker',icon:'▦',x:16,y:29},
 {id:'quote',name:'Quote calculator',icon:'₹',x:84,y:29},
 {id:'preferences',name:'Merchant rules',icon:'≡',x:16,y:49},
 {id:'offers',name:'Offer planner',icon:'◇',x:84,y:49},
 {id:'calendar',name:'Follow-up calendar',icon:'▤',x:16,y:69},
 {id:'payment',name:'Payment router',icon:'↗',x:84,y:69},
 {id:'memory',name:'Quote memory',icon:'⌘',x:16,y:90},
 {id:'policy',name:'Policy guard',icon:'✓',x:50,y:69},
 {id:'approval',name:'Ravi’s approval',icon:'●',x:50,y:90},
];
function nodeFor(step:ActivityStep){
 if(step.kind==='event')return 'inbox';
 if(['model','repair','fallback','decision'].includes(step.kind))return 'supervisor';
 if(step.kind==='tool')return ({calcQuote:'quote',buildOptions:'offers',maxSafeDiscount:'offers',getStock:'stock',getMerchantPreferences:'preferences',getCustomerHistory:'memory',searchQuoteMemory:'memory',resolveDate:'calendar',planFollowUp:'calendar',selectPaymentRail:'payment',checkPolicy:'policy'} as Record<string,string>)[step.tool??'']??'supervisor';
 if(step.kind==='policy')return 'policy';return 'approval';
}
function shortResult(step:ActivityStep):string{
 const value=step.result as any;
 if(step.tool==='getStock'&&value)return `${value.available} in stock`;
 if(step.tool==='calcQuote'&&value)return formatMoney(value.total);
 if(step.tool==='buildOptions'&&Array.isArray(value))return `${value.filter(o=>o.status==='safe').length} safe offers`;
 if(step.tool==='maxSafeDiscount'&&typeof value==='number')return `${Number(value.toFixed(2))}% limit`;
 if(step.tool==='selectPaymentRail'&&value)return value.rail.includes('Bank')?'Bank transfer':'Payment link';
 if(['resolveDate','planFollowUp'].includes(step.tool??'')&&typeof value==='string')return shortDate(value);
 if(step.tool==='getMerchantPreferences'&&value)return `Min ${formatMoney(value.lowestPrice)}`;
 if(step.tool==='searchQuoteMemory'&&Array.isArray(value))return `${value.length} records`;
 if(step.kind==='waiting')return 'Approval needed';
 if(step.kind==='policy')return value?.blocked?'Blocked':'Checked';
 if(step.kind==='decision')return 'Decision ready';
 if(step.kind==='event')return 'Received';
 return step.source==='Offline rules'?'Offline rules':step.kind==='model'?'Model response':'Complete';
}
export function Activity(){
 const s=useStore();let start=0;for(let i=s.activity.length-1;i>=0;i--)if(s.activity[i].kind==='event'){start=i;break;}
 const current=s.activity.slice(start),latest=current.at(-1),active=latest?nodeFor(latest):null;
 const touched=new Set(current.map(nodeFor));const calls=current.filter(step=>step.kind==='tool');
 const selected=s.selectedActivity!==null?s.activity[s.selectedActivity]:null,selectedNode=selected?nodeFor(selected):null;
 return <section className="agent-workspace panel" aria-labelledby="agent-workspace-title"><div className="agent-heading"><div><span className="eyebrow">TASK ORCHESTRATION</span><h2 id="agent-workspace-title">Agentic layer</h2></div><span className={`run-state ${s.busy?'running':''}`}><i/>{s.busy?'Working':'Ready'}</span></div><p className="agent-explainer">Understands buyer intent, coordinates each task and prepares the next action for Ravi’s approval.</p><div className="diagram-status" role="status">{latest?<><strong>{nodes.find(n=>n.id===active)?.name}</strong><span>{s.busy?'Working now':latest.kind==='waiting'?'Waiting for Ravi':'Latest step'}</span></>:<span>Send a buyer event to begin</span>}</div>
 <div className="agent-scroll-region"><div className={`supervisor-map ${current.length?'diagram-has-run':''}`} aria-label="Supervisor architecture with actual tool activity"><svg className="supervisor-connections" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 16 V22"/>{nodes.filter(n=>!['inbox','supervisor','approval'].includes(n.id)).map(n=>{const d=n.id==='policy'?'M50 36 V61':n.x<50?`M34.75 29 H33 V${n.y} H31.5`:`M65.25 29 H67 V${n.y} H68.5`;return <path key={n.id} d={d} className={touched.has(n.id)?'edge-called':''}/>;})}<path d="M50 77 V83"/></svg>
 {nodes.map(node=>{
  let local=-1;for(let i=current.length-1;i>=0;i--)if(nodeFor(current[i])===node.id){local=i;break;}
  const entry=local>=0?current[local]:null,index=local>=0?start+local:null,working=s.busy&&active===node.id,visited=touched.has(node.id),open=selectedNode===node.id;
  const callNumbers=calls.flatMap((step,index)=>nodeFor(step)===node.id?[index+1]:[]);const numberLabel=callNumbers.length>3?`${callNumbers[0]}…${callNumbers.at(-1)}`:callNumbers.join(', ');
  return <div key={node.id} data-node={node.id} className={`diagram-node node-${node.id} ${working?'node-working':''} ${visited?'node-visited':'node-idle'} ${open?'node-open':''}`} style={{left:node.x+'%',top:node.y+'%'}}><button className="diagram-node-button" onClick={()=>actions.selectActivity(open?null:index)} aria-expanded={open} title={node.name}><span className="diagram-icon" aria-hidden="true">{visited&&!working?'✓':node.icon}</span><strong>{node.name}</strong><small title={entry?entry.summary:undefined}>{working?'Working…':entry?shortResult(entry):current.length?'Not called':'Ready'}</small>{callNumbers.length>0&&<b className="tool-call-order" title={`Actual tool calls: ${callNumbers.map(n=>'#'+n).join(', ')}`}>{numberLabel}</b>}</button><div className="diagram-node-response"><strong>{node.name}</strong>{entry?<><p>{entry.reason??entry.detail}</p>{entry.summary&&<p>{entry.summary}</p>}<small>{entry.model??entry.source??'Code'}{entry.elapsedMs!=null?` · +${(entry.elapsedMs/1000).toFixed(2)}s`:''}</small>{entry.result!==undefined&&<details><summary>Raw response</summary><pre>{JSON.stringify(entry.result,null,2)}</pre></details>}</>:<p>No call to this node in the current run.</p>}</div></div>;
 })}</div><div className="diagram-caption">Numbers show actual tool-call order; repeated calls share a node.</div><details className="execution-log"><summary>Activity details · {current.length} real steps</summary><ol>{current.map((entry,i)=><li key={start+i}><button onClick={()=>actions.selectActivity(start+i)}><strong>{entry.detail}</strong><small>{entry.source??'Code'}{entry.elapsedMs!=null?` · ${(entry.elapsedMs/1000).toFixed(2)}s`:''}</small></button><p>{entry.summary??entry.reason}</p></li>)}</ol></details></div><p className="flow-hint">Hover or select a node to see its real response.</p></section>;
}
