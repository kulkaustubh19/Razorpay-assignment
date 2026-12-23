'use client';
import { actions,currentQuotation,draftQuotation,quotationNeeded,useStore } from './store';
import type { QuotationDocument } from '../lib/seed';
import { formatMoney,quotationTemplateProblem,shortDate } from '../lib/tools';

export function PDFDownload({quotation:provided,reference,draft=false}:{quotation?:QuotationDocument;reference?:string;draft?:boolean}){
 const s=useStore();const quotation=draft?provided:reference?currentQuotation(reference):provided;if(!quotation)return null;
 return <button type="button" className="pdf-download" disabled={!!s.pdfBusyId} onClick={()=>void actions.downloadPDF(quotation)}><span className="pdf-icon" aria-hidden="true">PDF</span><span><strong>{s.pdfBusyId===quotation.id?'Creating PDF…':draft?'Download draft quotation':'Download quotation'}</strong><small>{quotation.filename}</small></span><span aria-hidden="true">↓</span></button>;
}
export function QuotationAttachment(){
 const s=useStore();if(!s.card||!quotationNeeded(s.card))return null;
 const quotation=draftQuotation(s);
 return <section className="quote-attachment" aria-label="Quotation PDF attachment"><span className="eyebrow">ATTACHED ON APPROVAL</span><h4>Quotation PDF · {quotation?.buyer.reference}</h4>{quotation?<><p>{quotation.item.quantity} × {quotation.item.name}</p><div className="pdf-figures"><span>Total <strong>{formatMoney(quotation.amounts.total)}</strong></span><span>Advance <strong>{formatMoney(quotation.amounts.advance)}</strong></span></div><p>Valid until {shortDate(quotation.validUntil)} · GST included</p><PDFDownload quotation={quotation} draft/><small>The exact quotation above is shared only when you approve this reply.</small></>:<p className="approval-problems">{quotationTemplateProblem(s.quotationTemplate)}</p>}</section>;
}
export function QuotationTools(){
 const s=useStore();return <><div className="quotation-link-row">{s.latestQuotation&&<button className="pdf-inline-link" disabled={!!s.pdfBusyId} onClick={()=>void actions.downloadPDF(s.latestQuotation!)}>Quotation PDF ↓</button>}<button onClick={actions.toggleFormat}>Quotation format ↗</button></div>{s.pdfError&&<p className="approval-problems" role="alert">{s.pdfError}</p>}</>;
}
export function QuotationFormatSheet(){
 const s=useStore();if(!s.formatOpen)return null;const quotation=draftQuotation(s),problem=quotationTemplateProblem(s.quotationTemplate);
 return <section className="quotation-format-sheet" aria-label="Create your quotation format"><div className="rules-heading"><div><span className="eyebrow">YOUR BUYER-FACING PDF</span><h2>Quotation format</h2></div><button aria-label="Close quotation format" onClick={actions.toggleFormat}>×</button></div><p className="muted">Start with Ravi’s blue-and-white quotation template. Figures always come from the selected offer.</p>{([['businessName','Business name',65],['title','Document title',35],['note','Footer note',240]] as const).map(([key,label,max])=><label key={key}>{label}{key==='note'?<textarea value={s.quotationTemplate[key]} rows={3} maxLength={max} onChange={e=>actions.templateField(key,e.target.value)}/>:<input value={s.quotationTemplate[key]} maxLength={max} onChange={e=>actions.templateField(key,e.target.value)}/>}</label>)}<div className="pdf-template-preview"><span>{s.quotationTemplate.businessName||'Business name'}</span><strong>{s.quotationTemplate.title||'QUOTATION'}</strong><div>Buyer & quotation reference</div><div>Item · Quantity · Unit price · GST</div><div>Total · Advance · Balance · Validity</div><small>{s.quotationTemplate.note}</small></div>{problem&&<p className="approval-problems">{problem}</p>}{quotation&&<PDFDownload quotation={quotation} draft/>}<button className="primary" disabled={!!problem} onClick={actions.toggleFormat}>Use this format</button><p className="muted">Changes apply to new drafts. Once approved, the current shared PDF is replaced for Ravi, the buyer, scheduled plans and quote memory. No old copies are listed.</p></section>;
}
