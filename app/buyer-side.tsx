'use client';
import { useEffect,useRef } from 'react';
import { ChannelLogo } from './channel-logo';
import { Notifications } from './navigation';
import { PDFDownload } from './quotation';
import { actions,useStore } from './store';
import { ownerInbox,seed } from '../lib/seed';
import { shortDate } from '../lib/tools';
export function BuyerSide(){
 const s=useStore(),channel=s.activeChannel,email=channel==='gmail';
 const messages=s.messages.filter(m=>m.channel===channel);
 const draft=s.drafts[channel];
 const history=useRef<HTMLDivElement>(null);
 const latestId=messages.at(-1)?.id;
 const latestPDF=messages.filter(m=>m.quotationRef).at(-1)?.id;
 useEffect(()=>{const element=history.current;if(!element)return;const latest=element.querySelector<HTMLElement>('[data-message]:last-child');element.scrollTop=latest?latest.offsetTop:element.scrollHeight;},[latestId,channel]);
 useEffect(()=>{actions.syncClock();void actions.loadAIConfig();const interval=setInterval(()=>actions.syncClock(),60000);return()=>clearInterval(interval);},[]);
 return <section className={`buyer panel channel-${channel}`} aria-labelledby="buyer-title"><Notifications recipient="buyer"/>
  <div className="panel-heading"><h2 id="buyer-title">Buyer</h2></div>
  <div className="channel-tabs" role="tablist" aria-label="Buyer channel" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?'whatsapp':e.key==='End'?'gmail':email?'whatsapp':'gmail';actions.setChannel(next);document.getElementById(`tab-${next}`)?.focus();}}>
   <button id="tab-whatsapp" role="tab" aria-selected={!email} aria-controls="buyer-whatsapp" tabIndex={!email?0:-1} onClick={()=>actions.setChannel('whatsapp')}><ChannelLogo channel="whatsapp"/> WhatsApp</button>
   <button id="tab-gmail" role="tab" aria-selected={email} aria-controls="buyer-gmail" tabIndex={email?0:-1} onClick={()=>actions.setChannel('gmail')}><ChannelLogo channel="gmail"/> Gmail</button>
  </div>
  <div id={`buyer-${channel}`} role="tabpanel" aria-labelledby={`tab-${channel}`} tabIndex={0}>
   <div className="owner-inbox"><div className="avatar">RE</div><div><strong>To: {ownerInbox.name} · {ownerInbox.business}</strong><p>{email?ownerInbox.email:ownerInbox.whatsapp}</p><small>Owner’s {email?'email inbox':'WhatsApp'} · sample {email?'address':'number'}</small></div><span className="simulation-tag">Simulated</span></div>
   {email&&<div className="email-envelope"><p><span>From</span>{seed.buyer.name} &lt;{ownerInbox.buyerEmail}&gt;</p></div>}
   <div ref={history} className={`thread ${!messages.length?'is-empty':'has-messages'} ${email?'email-thread':''}`} aria-live="polite" aria-label={`${email?'Gmail':'WhatsApp'} conversation`}><span className="day">{shortDate(s.demoDate).toUpperCase()} · SAMPLE DATA</span>
    {!messages.length&&<div className="conversation-empty"><span aria-hidden="true">{email?'✉':'◌'}</span><strong>{email?'Write an email to Ravi':'Start a conversation with Ravi'}</strong><p>Write naturally below. Approved replies appear here.</p></div>}
    {messages.map(m=><article className={`bubble from-${m.from} ${email?'email-message':''}`} key={m.id} data-message={m.id}><span className="sender">{m.from==='merchant'?'Ravi · Ravi Electronics':seed.buyer.name}</span>{email&&m.subject&&<h3>{m.from==='merchant'&&!/^re:/i.test(m.subject)?'Re: ':''}{m.subject}</h3>}<p>{m.text}</p>{m.quotationRef&&m.id===latestPDF&&<PDFDownload reference={m.quotationRef}/>}<span className="message-note">{m.sent?'Sent (simulated)':'Received by Ravi (simulated)'}</span></article>)}
   </div>

   <form className="natural-composer" onSubmit={e=>{e.preventDefault();actions.send(draft);}}>
    {email&&<label className="subject-field">Subject<input value={s.emailSubject} onChange={e=>actions.setSubject(e.target.value)} maxLength={200} placeholder="Add a subject"/></label>}
    <label className="sr-only" htmlFor={`compose-${channel}`}>{email?'Email body':'WhatsApp message'} to Ravi</label>
    {/* Writing extensions may inject data-ft-* attributes before hydration. Suppress only this native field’s attribute warning. */}
    <textarea suppressHydrationWarning id={`compose-${channel}`} value={draft} onChange={e=>actions.setDraft(e.target.value)} maxLength={2000} rows={email?2:1} placeholder={email?'Write your email to Ravi…':'Type a message to Ravi…'} onKeyDown={e=>{if(!email&&e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(draft.trim())actions.send(draft);}}}/>
    <div className="composer-footer"><small>{email?'Buyer email':'Enter to send · Shift+Enter for a new line'}</small><button type="submit" className="primary" disabled={!draft.trim()}>Send to Ravi <span aria-hidden="true">↗</span></button></div>
   </form>
  </div>
  <div className="buyer-connection"><p>No real {email?'Gmail account':'WhatsApp number'} is connected. These are sample owner details.</p>{s.aiConfig?.configured===false&&<p className="ai-unavailable">Offline rules are active. Live AI needs the server’s LLM settings to understand natural language.</p>}{s.aiConfig?.configured&&s.messages.length===0&&<p>AI configured: {s.aiConfig.mainModel}. Send a message to start.</p>}{s.busy&&<p role="status">Reading the latest message… You can send another reply.</p>}</div>
 </section>;
}
