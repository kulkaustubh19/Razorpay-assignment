'use client';
import { useSyncExternalStore } from 'react';
import { seed,newDealSeed,quotationTemplateSeed,type QuotationTemplate,type QuotationDocument,type NewDeal,type MemoryEntry,type Offer,type Seed } from '../lib/seed';
import type { AgentResult,BuyerEvent,ActivityStep,MemoryMatch,Channel } from '../lib/agent-types';
import * as t from '../lib/tools';

type Message={quotationRef?:string;channel:Channel;subject?:string;id:number;from:'buyer'|'merchant';text:string;sent?:boolean};
type Card={channel:Channel;subject?:string;initialAdvance:number;advanceEdited:boolean;learningAsked:boolean;result:AgentResult;offer:Offer;baseOffer:Offer;reply:string|null;follow:string|null;date:string|null;revision:number;notice:string|null;manual:boolean};
type Planned={timing:boolean;quotationRef?:string;channel:Channel;subject?:string;date:string;text:string;reason:string;snapshot:string;revision:number;created:string;offer:Offer;originalBuyerDate:string|null};
export type MainTab='transactions'|'quotations'|'deals'|'vendors';
export type Notification={id:number;title:string;body:string;channel?:Channel;recipient:'buyer'|'ravi';createdAt:number;kind:'received'|'sent'};
type Transaction={id:string;date:string;buyer:string;reference:string;amount:number;rail:string;status:'Advance paid (simulated)'};
type State={quotationExpanded:boolean;buyerAcceptance:{quotationId:string;evidence:string}|null;clockReady:boolean;clockPreview:boolean;quotationTemplate:QuotationTemplate;formatOpen:boolean;pdfBusyId:string|null;pdfError:string;latestQuotation:QuotationDocument|null;mainTab:MainTab;quoteTab:'active'|'scheduled';selectedActivity:number|null;notifications:Notification[];transactions:Transaction[];activeChannel:Channel;drafts:Record<Channel,string>;emailSubject:string;aiConfig:{configured:boolean;mainModel:string|null}|null;quoteMemory:MemoryEntry[];memoryArchived:boolean;memorySheetOpen:boolean;newDeal:NewDeal;memoryError:string;memoryMatches:MemoryMatch[];matchedDeal:NewDeal|null;outreach:{id:string;name:string;text:string;dealKey:string}[];learningPrompt:number|null;paymentRequest:Offer|null;paidQuote:ReturnType<typeof t.calcQuote>|null;fulfilled:boolean;messages:Message[];activity:ActivityStep[];activityOpen:boolean;busy:boolean;progress:string;status:AgentResult['status'];card:Card|null;offer:Offer;preferences:Seed['preferences'];demoDate:string;quoteDate:string;revision:number;scheduled:Planned|null;optedOut:boolean;closingSent:boolean;paused:boolean;followUpsSent:number;notice:string;rulesOpen:boolean;termsOpen:boolean;rulesError:string};
const initial:State={quotationExpanded:false,buyerAcceptance:null,clockReady:false,clockPreview:false,quotationTemplate:{...quotationTemplateSeed},formatOpen:false,pdfBusyId:null,pdfError:'',latestQuotation:null,mainTab:'quotations',quoteTab:'active',selectedActivity:null,notifications:[],transactions:[],activeChannel:'whatsapp',drafts:{whatsapp:'',gmail:''},emailSubject:'',aiConfig:null,quoteMemory:seed.quoteMemory.map(m=>({...m})),memoryArchived:false,memorySheetOpen:false,newDeal:{...newDealSeed},memoryError:'',memoryMatches:[],matchedDeal:null,outreach:[],learningPrompt:null,paymentRequest:null,paidQuote:null,fulfilled:false,messages:[],activity:[],activityOpen:false,busy:false,progress:'',status:{mode:'offline',model:null},card:null,offer:{...seed.currentOffer},preferences:{...seed.preferences},demoDate:seed.demoClock,quoteDate:seed.demoClock,revision:0,scheduled:null,optedOut:false,closingSent:false,paused:false,followUpsSent:0,notice:'',rulesOpen:false,termsOpen:false,rulesError:''};
const notificationTimers=new Map<number,ReturnType<typeof setTimeout>>();
let state:State=initial;const listeners=new Set<()=>void>();let generation=0;let controller:AbortController|null=null;let sequence=0;
function update(next:State){state=next;listeners.forEach(l=>l());}
function patch(next:Partial<State>){update({...state,...next});}
function log(step:ActivityStep){patch({activity:[...state.activity,step]});}
export function context(s:State=state):Seed{return {...seed,preferences:s.preferences,currentOffer:s.offer,demoClock:s.demoDate,quoteMemory:s.quoteMemory};}
function fingerprint(s:State=state){return JSON.stringify({offer:s.offer,preferences:s.preferences,quoteDate:s.quoteDate,optedOut:s.optedOut,paused:s.paused,stock:seed.item.stock,quotationVersion:s.latestQuotation?.id});}
function notify(title:string,body:string,kind:Notification['kind'],channel?:Channel){
 const id=++sequence;const recipient:Notification['recipient']=kind==='received'?'ravi':'buyer';
 patch({notifications:[...state.notifications,{id,title,body,kind,channel,recipient,createdAt:Date.now()}].slice(-4)});
 notificationTimers.set(id,setTimeout(()=>{patch({notifications:state.notifications.filter(n=>n.id!==id)});notificationTimers.delete(id);},5000));
}
function merchantMessage(text:string,channel:Channel,subject?:string,quotationRef?:string):Message{notify(`New ${channel==='gmail'?'email':'WhatsApp message'} from Ravi`,text,'sent',channel);return {id:++sequence,from:'merchant',text,sent:true,channel,subject,quotationRef};}
export function currentQuotation(reference?:string):QuotationDocument|null{return state.latestQuotation&&(!reference||state.latestQuotation.buyer.reference===reference)?state.latestQuotation:null;}
export function cardView(s:State){
 const c=s.card;if(!c)return null;const data=context(s);const quote=t.calcQuote(c.offer.discountPct,c.offer.advancePct,data);const gap=quote.unitPrice-s.preferences.lowestPrice;
 const policy=t.checkPolicy({optedOut:s.optedOut,confidence:c.manual?1:c.result.decision.confidence,unitPrice:quote.unitPrice},data);
 const closing=c.result.decision.intent==='OPT_OUT';const low=!c.manual&&c.result.decision.confidence<seed.settings.confidenceThreshold;
 const problems:string[]=[];
 if(s.paidQuote&&!closing)problems.push('Advance already paid. Continue with fulfilment.');
 if(s.rulesError)problems.push(s.rulesError);
 if(quotationNeeded(c)){const templateProblem=t.quotationTemplateProblem(s.quotationTemplate);if(templateProblem)problems.push(templateProblem);}
 if(!closing)problems.push(...policy.reasons);
 else if(s.closingSent)problems.push('Closing message already sent.');
 if(s.paused)problems.push('Deal is paused.');
 if(t.addDays(s.quoteDate,c.offer.validDays)<s.demoDate&&!closing)problems.push('Quote has expired. Edit validity to renew it.');
 if(c.follow&&c.result.decision.intent!=='DELAY_TIMING'&&!t.canScheduleAcceptedQuote({quotation:s.latestQuotation,acceptedQuotationId:s.buyerAcceptance?.quotationId??null,offer:c.offer,date:s.demoDate,optedOut:s.optedOut}))problems.push('The buyer must accept this quotation before a follow-up can be scheduled.');
 if(c.follow&&(!c.date||c.date<=s.demoDate))problems.push('Follow-up must be on a future date.');
 for(const template of [c.reply,c.follow]){if(template){const problem=t.messageProblem(template,{offer:c.offer,data,followDate:c.date??undefined});if(problem)problems.push(problem);}}
 if(!c.reply&&!c.follow)problems.push('No messages in this plan.');
 return {quote,gap,policy,closing,low,problems,payment:t.selectPaymentRail(quote.advance,data),priceReason:gap===0?'At your lowest price':`${t.formatMoney(Math.abs(gap))} ${gap<0?'below':'above'} your lowest price`,reply:c.reply?t.renderMessage(c.reply,c.offer,data,c.date??undefined):null,follow:c.follow?t.renderMessage(c.follow,c.offer,data,c.date??undefined):null,options:t.buildOptions(t.requestedDiscount(c.result.decision.evidence,c.baseOffer.discountPct),c.baseOffer,data)};
}
async function wake(event:BuyerEvent){
 controller?.abort();const token=++generation;controller=new AbortController();
 const memoryEvent=event.type==='DEAL_ADDED';
 const wasOpen=!!state.card||!!state.scheduled||state.busy;
 const offer=state.offer;
 const channel=event.type==='message'?(event.channel??'whatsapp'):state.activeChannel;
 const subject=event.type==='message'?event.subject:undefined;
 if(event.type==='message')notify('QuotePilot · New buyer message',event.text,'received',channel);
 const revision=event.type==='message'?state.revision+1:state.revision;
 const messages=event.type==='message'?[...state.messages,{id:++sequence,from:'buyer' as const,text:event.text,channel,subject}]:state.messages;
 patch({paymentRequest:memoryEvent?state.paymentRequest:null,messages,drafts:event.type==='message'?{...state.drafts,[channel]:''}:state.drafts,quotationExpanded:memoryEvent?state.quotationExpanded:false,card:memoryEvent?state.card:null,learningPrompt:null,scheduled:memoryEvent?state.scheduled:null,revision,selectedActivity:null,busy:true,progress:'Reading buyer event',offer,termsOpen:false,notice:memoryEvent?'Finding relevant buyers…':wasOpen?'New reply came in. Old draft cancelled.':'',activity:state.activity});
 try{
  const response=await fetch('/api/agent',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({event,thread:messages.slice(-80).map(({from,text,channel,subject})=>({from,text,channel,subject})),deal:{offer,optedOut:state.optedOut,followUpsSent:state.followUpsSent,sharedQuotation:state.latestQuotation?{id:state.latestQuotation.id,offer:state.latestQuotation.offer,validUntil:state.latestQuotation.validUntil}:null,acceptedQuotationId:state.buyerAcceptance?.quotationId??null},preferences:state.preferences,rules:{merchantApprovalRequired:true},demoDate:state.demoDate,quoteMemory:state.quoteMemory})});
  if(!response.ok||!response.body)throw Error('Could not prepare a decision.');
  const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='';let received=false;
  while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});const lines=buffer.split('\n');buffer=lines.pop()??'';
   for(const line of lines){if(!line.trim())continue;const packet=JSON.parse(line);if(token!==generation)return;
    if(packet.type==='step'){log(packet.step);patch({progress:packet.step.detail});}
    if(packet.type==='error')throw Error(packet.error);
    if(packet.type==='result'){
     const result=packet.result as AgentResult;
     if(memoryEvent){patch({memoryMatches:(result.memoryMatches??[]).map(m=>({...m,sent:state.outreach.some(sent=>sent.id===m.id&&sent.dealKey===t.dealKey(event.deal))})),matchedDeal:event.deal,memorySheetOpen:false,status:result.status,busy:false,progress:'',notice:'Deal matches ready. Review each message.'});received=true;continue;}
     const option=result.options.find(o=>o.id===result.decision.recommendedOptionId);const chosen=result.appliedOffer??(option?{...offer,discountPct:option.discountPct,advancePct:option.advancePct}:offer);
     const opt=result.decision.intent==='OPT_OUT';
     patch({buyerAcceptance:result.acceptedQuotationId?{quotationId:result.acceptedQuotationId,evidence:result.acceptanceEvidence??state.buyerAcceptance?.evidence??''}:null});
     patch({card:{channel,subject,initialAdvance:chosen.advancePct,advanceEdited:false,learningAsked:false,result,offer:chosen,baseOffer:offer,reply:result.decision.replyNow??(!['UNCLEAR','OPT_OUT'].includes(result.decision.intent)?t.planTemplate(result.decision.intent):null),follow:result.decision.followUp?.message??null,date:result.decision.followUp?.date??null,revision,notice:null,manual:false},status:result.status,optedOut:state.optedOut||opt,scheduled:null,busy:false,progress:''});received=true;
     if(opt||result.decision.intent==='REJECTED_LOST')saveOutcome(opt?'opted-out':'rejected',result.decision.evidence||result.decision.reasoning);
    }
   }if(done)break;
  }if(!received)throw Error('The agent response was incomplete.');
 }catch(error){if(token!==generation)return;patch({busy:false,progress:'',notice:error instanceof Error?error.message:'Could not prepare this decision.'});}
}
function saveOutcome(outcome:MemoryEntry['outcome'],reason:string){
 const id='bright-future-qp1042';
 if(state.memoryArchived){if(outcome==='opted-out')patch({quoteMemory:state.quoteMemory.map(m=>m.id===id?{...m,consent:'opted-out'}:m)});return;}
 const quote=t.calcQuote(state.offer.discountPct,state.offer.advancePct,context());
 const record:MemoryEntry={id,name:seed.buyer.name,item:seed.item.name,quantity:seed.item.quantity,quotationRef:state.latestQuotation?.buyer.reference,finalOffer:{...state.offer,unitPrice:quote.unitPrice},outcome,reason,interests:['laptops'],consent:outcome==='opted-out'?'opted-out':'unknown',outstanding:state.paidQuote?state.paidQuote.balance:0};
 patch({memoryArchived:true,quoteMemory:[...state.quoteMemory.filter(m=>m.id!==id),record]});
 log({kind:'guard',source:'Code',detail:'Saved ended deal in quote memory',summary:reason,result:record});
}
export function quotationNeeded(card:Card){return !!card.reply&&!card.manual&&['SEND_QUOTE','COUNTER_OFFER','SEND_SUMMARY','REQUEST_ADVANCE'].includes(card.result.decision.nextAction);}
export function draftQuotation(s:State=state):QuotationDocument|null{try{return t.buildQuotation(s.card?.offer??s.offer,s.quoteDate,s.quotationTemplate,seed.buyer.reference+'-draft',context(s));}catch{return null;}}
export const actions={
 toggleQuotation(){patch({quotationExpanded:!state.quotationExpanded});},
 syncClock(force=false){if(state.clockPreview&&!force)return;const today=t.dateInIST(new Date());if(state.clockReady&&state.demoDate===today&&!force)return;patch({demoDate:today,quoteDate:state.clockReady?state.quoteDate:today,clockReady:true,clockPreview:false});},
 toggleFormat(){patch({formatOpen:!state.formatOpen,rulesOpen:false,memorySheetOpen:false});},
 templateField(key:keyof QuotationTemplate,value:string){patch({quotationTemplate:{...state.quotationTemplate,[key]:value},pdfError:''});},
 async downloadPDF(document:QuotationDocument){
  if(state.pdfBusyId)return;patch({pdfBusyId:document.id,pdfError:''});
  try{const [{createQuotationPDF},response]=await Promise.all([import('../lib/quotation-pdf.mjs'),fetch('/fonts/NotoSans-Regular.ttf')]);if(!response.ok)throw Error();const bytes=await createQuotationPDF(document,new Uint8Array(await response.arrayBuffer()));const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});const url=URL.createObjectURL(blob);const link=window.document.createElement('a');link.href=url;link.download=document.filename;window.document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  catch{patch({pdfError:'Could not create the PDF. Please try again.'});}
  finally{patch({pdfBusyId:null});}
 },
 setMainTab(mainTab:MainTab){patch({mainTab});},setQuoteTab(quoteTab:'active'|'scheduled'){patch({quoteTab});},
 selectActivity(selectedActivity:number|null){patch({selectedActivity});},
 dismissNotification(id:number){const timer=notificationTimers.get(id);if(timer)clearTimeout(timer);notificationTimers.delete(id);patch({notifications:state.notifications.filter(n=>n.id!==id)});},
 openNotification(id:number){const n=state.notifications.find(n=>n.id===id);if(!n)return;actions.dismissNotification(id);patch({quotationExpanded:n.recipient==='ravi'?true:state.quotationExpanded,mainTab:n.channel?'quotations':'deals',quoteTab:'active',activeChannel:n.channel??state.activeChannel});},
 setChannel(activeChannel:Channel){patch({activeChannel});},setSubject(emailSubject:string){patch({emailSubject});},
 async loadAIConfig(){try{const response=await fetch('/api/agent',{cache:'no-store'});if(!response.ok)return;const aiConfig=await response.json();patch({aiConfig});}catch{patch({aiConfig:{configured:false,mainModel:null}});}},
 setDraft(draft:string){patch({drafts:{...state.drafts,[state.activeChannel]:draft}});},toggleActivity(){patch({activityOpen:!state.activityOpen});},toggleRules(){patch({rulesOpen:!state.rulesOpen,memorySheetOpen:false,formatOpen:false});},toggleTerms(){patch({termsOpen:!state.termsOpen});},
 send(text:string){if(text.trim())void wake({type:'message',text:text.trim(),channel:state.activeChannel,subject:state.activeChannel==='gmail'?state.emailSubject.trim():undefined});},event(event:BuyerEvent){
  if(state.busy)return;
  if(event.type==='time'){
   const next=t.addDays(state.demoDate,event.daysWithoutReply);
   if(state.scheduled){
    if(next>=state.scheduled.date){actions.jump();return;}
    patch({demoDate:next,notice:`Still quiet until ${t.shortDate(state.scheduled.date)}. The approved follow-up is unchanged.`});
    log({kind:'policy',detail:'Time advanced. Follow-up is not due; nothing sent.'});return;
   }
   patch({demoDate:next});
  }
  void wake(event);
 },
 reset(){notificationTimers.forEach(timer=>clearTimeout(timer));notificationTimers.clear();controller?.abort();generation++;sequence=0;update({...initial,clockReady:true,demoDate:t.dateInIST(new Date()),quoteDate:t.dateInIST(new Date()),quotationTemplate:{...quotationTemplateSeed},aiConfig:state.aiConfig,quoteMemory:seed.quoteMemory.map(m=>({...m})),newDeal:{...newDealSeed},memoryMatches:[],outreach:[],messages:[],activity:[],preferences:{...seed.preferences},offer:{...seed.currentOffer}});},
 editMessage(field:'reply'|'follow',text:string){if(!state.card)return;const c=state.card;patch({card:{...c,[field]:t.templateFromEdit(text,c.offer,context(),c.date??undefined),notice:'Message changed. Review before approving.'}});},
 removeMessage(field:'reply'|'follow'){if(state.card)patch({card:{...state.card,[field]:null,notice:'Plan changed. Review before approving.'}});},
 setDate(date:string){if(!state.card)return;try{t.addDays(date,0);patch({card:{...state.card,date}});}catch{}},
 terms(key:keyof Offer,value:number){if(!state.card||!Number.isFinite(value))return;const min=key==='validDays'?1:0,max=key==='validDays'?365:100;if(value<min||value>max)return;patch({learningPrompt:state.learningPrompt!==null&&key==='advancePct'?value:state.learningPrompt,card:{...state.card,offer:{...state.card.offer,[key]:value},advanceEdited:state.card.advanceEdited||key==='advancePct',notice:'Terms changed. A new approval is required.'}});},
 pick(id:string){const view=cardView(state);const option=view?.options.find(o=>o.id===id);if(!option||option.status==='blocked'||!state.card)return;patch({learningPrompt:state.learningPrompt!==null?option.advancePct:null,card:{...state.card,offer:{discountPct:option.discountPct,advancePct:option.advancePct,validDays:state.card.offer.validDays},reply:state.card.result.decision.intent==='PRICE_OBJECTION'?t.blockedCounterTemplate(t.requestedDiscount(state.card.result.decision.evidence,state.card.baseOffer.discountPct)):state.card.reply??t.planTemplate(state.card.result.decision.intent),notice:'Option changed. Figures and messages updated.'}});},
 rules(key:'lowestPrice'|'costPrice',raw:string){
  if(key==='costPrice'&&!raw.trim()){patch({preferences:{...state.preferences,costPrice:null},rulesError:''});return;}
  const n=Number(raw);if(!raw.trim()||!Number.isFinite(n)||n<(key==='lowestPrice'?1:0)||n>10000000){patch({rulesError:key==='lowestPrice'?'Enter a valid required lowest price.':'Enter a valid cost price, or leave it empty.'});return;}
  patch({preferences:{...state.preferences,[key]:n},rulesError:'',card:state.card?{...state.card,notice:'Your rules changed. Price checked again in code.'}:null});
 },
 pause(){controller?.abort();generation++;patch({paused:true,card:null,learningPrompt:null,scheduled:null,busy:false,notice:'Paused. Draft and follow-up cancelled.'});},
 resume(){patch({paused:false,notice:'Resumed. New plans still need approval.'});},
 stop(){controller?.abort();generation++;saveOutcome('opted-out','Ravi stopped the deal.');patch({buyerAcceptance:null,learningPrompt:null,paymentRequest:null,optedOut:true,scheduled:null,card:null,busy:false,notice:'Deal stopped. All follow-ups cancelled.'});log({kind:'policy',detail:'Ravi stopped this deal.'});},
 dismiss(){patch({card:null,learningPrompt:null,notice:'Ravi will handle it. Nothing sent.'});},
 clarify(){if(!state.card)return;patch({card:{...state.card,manual:true,reply:t.safeTemplates.ask,follow:null,date:null,notice:'Review this clarification before sending.'}});},
 wait(){if(!state.card)return;patch({card:null,demoDate:t.addDays(state.demoDate,3),notice:'Waited 3 days. No buyer message sent.'});log({kind:'policy',source:'Code',detail:'Wait without scheduling',summary:'No automatic buyer message has been planned.'});},
 approve(){
  if(state.busy||!state.card)return;const c=state.card,v=cardView(state)!;
  if(v.problems.length||c.revision!==state.revision)return;
  if(!c.learningAsked&&c.advanceEdited&&c.offer.advancePct!==c.initialAdvance&&seed.buyer.newCustomer&&!v.closing){patch({learningPrompt:c.offer.advancePct});return;}
  const reply=v.reply,follow=v.follow;const closing=v.closing;
  const unchanged=state.latestQuotation&&t.sameQuotationContent(state.latestQuotation,c.offer,state.quoteDate,state.quotationTemplate);
  const attachment=!closing&&!c.manual&&(quotationNeeded(c)||!state.latestQuotation||!t.sameOffer(state.latestQuotation.offer,c.offer))?unchanged?state.latestQuotation!:t.buildQuotation(c.offer,state.quoteDate,state.quotationTemplate,`${seed.buyer.reference}-r${state.revision}-${sequence+1}`,context()):undefined;
  if(attachment){if(attachment.id!==state.latestQuotation?.id)patch({buyerAcceptance:null});attachment.filename=seed.buyer.reference+'-quotation.pdf';patch({latestQuotation:attachment,quoteMemory:state.quoteMemory.map(m=>m.id==='bright-future-qp1042'?{...m,quotationRef:seed.buyer.reference,finalOffer:{...c.offer,unitPrice:attachment.amounts.unitPrice}}:m)});}
  const requested=!!reply&&['REQUEST_ADVANCE','SWITCH_PAYMENT'].includes(c.result.decision.nextAction)&&t.isPaymentRequest(reply,v.quote.advance);
  patch({paymentRequest:requested?{...c.offer}:null});
  patch({quotationExpanded:false,offer:{...c.offer},messages:reply?[...state.messages,merchantMessage(reply,c.channel,c.subject,attachment?.buyer.reference)]:state.messages,card:null,termsOpen:false,closingSent:state.closingSent||closing,notice:reply?'Sent (simulated)':'Plan approved. Nothing sent yet.'});
  if(reply)log({kind:'guard',detail:'Sent (simulated). Ravi approved this exact message.'});
  if(follow&&c.date&&!closing&&!state.optedOut&&(c.result.decision.intent==='DELAY_TIMING'||t.canScheduleAcceptedQuote({quotation:state.latestQuotation,acceptedQuotationId:state.buyerAcceptance?.quotationId??null,offer:c.offer,date:state.demoDate,optedOut:state.optedOut}))){
   const buyerDay=c.result.decision.evidence.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/);let originalBuyerDate:string|null=null;
   if(buyerDay)originalBuyerDate=t.resolveDate(Number(buyerDay[1]),context());
   patch({scheduled:{timing:c.result.decision.intent==='DELAY_TIMING',quotationRef:state.latestQuotation?.buyer.reference,channel:c.channel,subject:c.subject,date:c.date,text:follow,reason:c.result.decision.evidence||c.result.decision.reasoning,snapshot:fingerprint(),revision:state.revision,created:state.demoDate,offer:{...state.offer},originalBuyerDate}});log({kind:'guard',detail:`One follow-up approved for ${t.shortDate(c.date)}.`});
  }
 },
 toggleMemory(){patch({memorySheetOpen:!state.memorySheetOpen,rulesOpen:false,formatOpen:false});},
 dealField(key:keyof NewDeal,value:string){patch({newDeal:{...state.newDeal,[key]:key==='item'?value:Number(value)},memoryMatches:[],matchedDeal:null,memoryError:''});},
 addDeal(){if(state.busy)return;try{t.validateNewDeal(state.newDeal);}catch(error){patch({memoryError:error instanceof Error?error.message:'Check the deal fields.'});return;}patch({memoryError:'',memoryMatches:[],matchedDeal:null});void wake({type:'DEAL_ADDED',deal:{...state.newDeal}});},
 approveMatch(id:string){
  const match=state.memoryMatches.find(m=>m.id===id),entry=state.quoteMemory.find(m=>m.id===id),deal=state.matchedDeal;
  if(state.busy||!match?.message||match.sent||state.outreach.some(sent=>sent.id===id&&deal&&sent.dealKey===t.dealKey(deal))||!entry||!deal||entry.consent!=='agreed'||entry.outstanding>0||!['suits','partial'].includes(match.fit))return;
  try{t.validateNewDeal(deal);}catch{return;}
  const exact=t.dealShareMessage(deal);if(exact!==match.message||t.messageProblem(exact,{data:context(),deal}))return;
  patch({memoryMatches:state.memoryMatches.map(m=>m.id===id?{...m,sent:true}:m),outreach:[...state.outreach,{id,name:entry.name,text:exact,dealKey:t.dealKey(deal)}]});
  notify('Deal message sent to '+entry.name,exact,'sent');
  log({kind:'guard',source:'Code',detail:'Sent (simulated) to '+entry.name,summary:'Ravi approved this one deal message.',result:{recipient:entry.name,message:exact}});
 },
 learn(yes:boolean){const c=state.card;if(!c||state.learningPrompt===null)return;if(yes){patch({preferences:{...state.preferences,newCustomerAdvancePct:c.offer.advancePct}});log({kind:'guard',source:'Code',detail:`Saved ${c.offer.advancePct}% advance for new customers.`});}patch({learningPrompt:null,card:{...c,learningAsked:true}});actions.approve();},
 removeLearning(){patch({preferences:{...state.preferences,newCustomerAdvancePct:null}});log({kind:'guard',source:'Code',detail:'Removed saved advance preference.'});},
 simulatePaid(){
  const requested=state.paymentRequest;if(!requested||state.paidQuote||state.optedOut||state.paused||state.busy||JSON.stringify(requested)!==JSON.stringify(state.offer)||state.rulesError)return;
  const quote=t.calcQuote(requested.discountPct,requested.advancePct,context());
  if(quote.unitPrice<state.preferences.lowestPrice||t.addDays(state.quoteDate,requested.validDays)<state.demoDate)return;
  patch({transactions:[...state.transactions,{id:`QP-ADV-${state.transactions.length+1}`,date:state.demoDate,buyer:seed.buyer.name,reference:seed.buyer.reference,amount:quote.advance,rail:t.selectPaymentRail(quote.advance,context()).rail,status:'Advance paid (simulated)'}],paidQuote:quote,paymentRequest:null,scheduled:null,card:null,notice:'Advance paid (simulated).'});log({kind:'guard',source:'Code',detail:'Advance paid (simulated)',summary:t.fulfilmentTask(quote.balance,context())});
 },
 fulfil(){if(!state.paidQuote||state.fulfilled)return;saveOutcome('bought','Ravi marked fulfilment complete (simulated).');patch({fulfilled:true,notice:'Fulfilment marked complete (simulated).'});log({kind:'guard',source:'Code',detail:'Fulfilment complete (simulated)'});},
 jump(){
  const planned=state.scheduled;if(!planned||state.busy)return;
  patch({demoDate:planned.date,clockPreview:true,scheduled:null});
  const quote=t.calcQuote(state.offer.discountPct,state.offer.advancePct,context());
  const checks=[['buyer acceptance or approved payment timing',planned.timing||t.canScheduleAcceptedQuote({quotation:state.latestQuotation,acceptedQuotationId:state.buyerAcceptance?.quotationId??null,offer:planned.offer,date:state.demoDate,optedOut:state.optedOut})],['new reply',planned.revision===state.revision],['deal status',!state.paused],['price and terms',JSON.stringify(state.offer)===JSON.stringify(planned.offer)],['lowest price',quote.unitPrice>=state.preferences.lowestPrice],['quote validity',t.addDays(state.quoteDate,state.offer.validDays)>=state.demoDate],['opt-out',!state.optedOut],['merchant rules and stock',planned.snapshot===fingerprint()&&!state.rulesError&&t.getStock(context()).sufficient]] as const;
  checks.forEach(([name,safe])=>log({kind:'policy',detail:`Due-date check: ${name} — ${safe?'unchanged / safe':'changed / blocked'}`}));
  const failed=checks.filter(([,safe])=>!safe).map(([name])=>name);
  if(failed.length){
   const result:AgentResult={decision:{type:'final',intent:'NO_REPLY',confidence:1,evidence:'',reasoning:`Changed since approval: ${failed.join(', ')}. Review before sending.`,nextAction:'ASK_MERCHANT',recommendedOptionId:null,replyNow:null,followUp:null},status:state.status,steps:[],options:[],policy:{blocked:true,reasons:failed},quote};
   patch({card:{channel:planned.channel,subject:planned.subject,initialAdvance:state.offer.advancePct,advanceEdited:false,learningAsked:false,result,offer:{...state.offer},baseOffer:{...state.offer},reply:t.templateFromEdit(planned.text,planned.offer,context(),planned.date),follow:null,date:null,revision:state.revision,notice:`Not sent. Changed: ${failed.join(', ')}. A new approval is required.`,manual:true},notice:'Follow-up held for review.'});
   return;
  }
  patch({messages:[...state.messages,merchantMessage(planned.text,planned.channel,planned.subject,planned.quotationRef)],followUpsSent:state.followUpsSent+1,paymentRequest:t.isPaymentRequest(planned.text,quote.advance)?{...state.offer}:null,notice:`Sent as approved on ${t.shortDate(state.demoDate)}`});log({kind:'guard',detail:`Sent as approved on ${t.shortDate(state.demoDate)}. No further follow-up is planned.`});
 }
};
export function useStore(){return useSyncExternalStore(listener=>{listeners.add(listener);return()=>{listeners.delete(listener);};},()=>state,()=>initial);}
