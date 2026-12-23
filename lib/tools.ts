import { seed, type Seed, type Offer, type NewDeal, type MemoryEntry, type QuotationTemplate, type QuotationDocument } from './seed';

export const formatMoney = (amount: number): string => `₹${Math.round(amount).toLocaleString('en-IN')}`;
function finite(value: number, name: string) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite.`);
}
function percent(value: number, name: string) {
  finite(value, name);
  if (value < 0 || value > 100) throw new RangeError(`${name} must be between 0 and 100.`);
}
function validate(data: Seed) {
  for (const [name, value] of Object.entries({ listPrice: data.item.listPrice, lowestPrice: data.preferences.lowestPrice, quantity: data.item.quantity, gstPct: data.item.gstPct })) {
    finite(value, name);
    if (value < 0) throw new RangeError(`${name} cannot be negative.`);
  }
  if (!data.item.listPrice || !Number.isInteger(data.item.quantity) || data.item.quantity < 1) throw new RangeError('A positive list price and whole quantity are required.');
  if (data.preferences.costPrice !== null) {
    finite(data.preferences.costPrice, 'costPrice');
    if (data.preferences.costPrice < 0) throw new RangeError('costPrice cannot be negative.');
  }
}

/** All amounts are whole rupees. Profit excludes GST and exists only with a cost price. */
export function calcQuote(discountPct: number, advancePct: number, data: Seed = seed) {
  validate(data); percent(discountPct, 'discountPct'); percent(advancePct, 'advancePct');
  const unitPrice = Math.round(data.item.listPrice * (1 - discountPct / 100));
  const preGst = unitPrice * data.item.quantity;
  const gst = Math.round(preGst * data.item.gstPct / 100);
  const total = preGst + gst;
  const advance = Math.round(total * advancePct / 100);
  const amounts = { unitPrice, preGst, gst, total, advance, balance: total - advance };
  if (data.preferences.costPrice === null) return amounts;
  const profit = Math.round(preGst - data.preferences.costPrice * data.item.quantity);
  return { ...amounts, profit, profitPct: preGst === 0 ? null : profit / preGst };
}

export function maxSafeDiscount(data: Seed = seed): number {
  validate(data);
  return 100 * (1 - data.preferences.lowestPrice / data.item.listPrice);
}

export function buildOptions(requestedDiscount: number, currentOffer: Offer = seed.currentOffer, data: Seed = seed) {
  const make = (id: 'A' | 'B' | 'C', label: string, discountPct: number, advancePct: number) => {
    const quote = calcQuote(discountPct, advancePct, data);
    const gap = quote.unitPrice - data.preferences.lowestPrice;
    return { id, label, discountPct, advancePct, validDays: currentOffer.validDays, ...quote,
      status: gap < 0 ? 'blocked' as const : 'safe' as const, gap,
      reason: gap === 0 ? 'At your lowest price' : `${formatMoney(Math.abs(gap))} ${gap < 0 ? 'below' : 'above'} your lowest price`,
    };
  };
  const options = [make('A', "Accept buyer’s ask", requestedDiscount, currentOffer.advancePct), make('B', 'Hold current offer', currentOffer.discountPct, currentOffer.advancePct)];
  const maximum = maxSafeDiscount(data);
  const midpoint = (currentOffer.discountPct + maximum) / 2;
  // Tolerance repairs binary representation at half-percent boundaries before flooring.
  const balanced = Math.min(maximum, Math.floor(midpoint * 2 + 1e-10) / 2);
  if (balanced > currentOffer.discountPct + 1e-10 && balanced >= 0 && balanced <= 100) options.push(make('C', 'Balanced counter', balanced, 60));
  return options;
}

export function selectPaymentRail(advance: number, data: Seed = seed) {
  finite(advance, 'advance');
  if (advance < 0) throw new RangeError('advance cannot be negative.');
  return {
    rail: advance >= data.settings.bankTransferThreshold ? 'Bank transfer (NEFT/RTGS)' as const : 'Payment link' as const,
    estimatedCardFeeAvoided: Math.round(advance * data.assumptions.cardFeePct / 100),
    upiOverLimit: advance > data.assumptions.upiLimit,
    disclaimer: `Estimate. Assumes a ${data.assumptions.cardFeePct}% card fee, before any bank transfer charges.`,
  };
}

export function checkPolicy(input: { optedOut: boolean; confidence: number; unitPrice: number }, data: Seed = seed) {
  const reasons: string[] = [];
  if (input.optedOut) reasons.push('Buyer opted out.');
  if (!Number.isFinite(input.confidence) || input.confidence < data.settings.confidenceThreshold || input.confidence > 1) reasons.push('Confidence is below the required threshold or invalid.');
  if (!Number.isFinite(input.unitPrice) || input.unitPrice < data.preferences.lowestPrice) reasons.push('Price is below your lowest price or invalid.');
  return { blocked: reasons.length > 0, status: reasons.length ? 'blocked' as const : 'safe' as const, reasons };
}

export function getCustomerHistory(name: string = seed.buyer.name, data: Seed = seed) {
  const matches = data.quoteMemory.filter(entry => entry.name.toLowerCase() === name.trim().toLowerCase());
  return { name, newCustomer: name.toLowerCase() === data.buyer.name.toLowerCase() ? data.buyer.newCustomer : matches.length === 0, records: matches.map(entry => ({ ...entry, interests: [...entry.interests] })) };
}
export function getStock(data: Seed = seed) { return { item: data.item.name, available: data.item.stock, requested: data.item.quantity, sufficient: data.item.stock >= data.item.quantity }; }
export function getMerchantPreferences(data: Seed = seed) {
  return { ...data.preferences, currentOffer: { ...data.currentOffer }, settings: { ...data.settings }, assumptions: { ...data.assumptions } };
}
/** Search is retrieval only: a match never grants permission to contact someone. */
export function searchQuoteMemory(query: string, data: Seed = seed) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return data.quoteMemory.filter(entry => {
    const text = [entry.name, entry.item, entry.reason, entry.outcome, ...entry.interests].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }).map(entry => ({ ...entry, interests: [...entry.interests] }));
}

// Calendar-only ISO dates use UTC internally to avoid host/Vercel timezone differences.
function parseDate(date: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError('Use a calendar date in YYYY-MM-DD format.');
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new RangeError('Invalid calendar date.');
  return parsed;
}
export function resolveDate(dayOfMonth: number, data: Seed = seed): string {
  if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) throw new RangeError('Day must be between 1 and 31.');
  const clock = parseDate(data.demoClock);
  for (let offset = 0; offset < 24; offset++) {
    const first = new Date(Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth() + offset, 1));
    const candidate = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), dayOfMonth));
    if (candidate.getUTCMonth() === first.getUTCMonth() && candidate >= clock) return candidate.toISOString().slice(0, 10);
  }
  throw new RangeError('Could not resolve the next calendar date.');
}
export function planFollowUp(date: string): string {
  const next = parseDate(date);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  if (!Number.isInteger(days) || days < 0 || days > 3660) throw new RangeError('Invalid day count.');
  const next = parseDate(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}
export function shortDate(date: string): string {
  return parseDate(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
export function requestedDiscount(text: string, fallback: number): number {
  const match = text.match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Math.min(100, Number(match[1])) : fallback;
}
export const safeTemplates = {
  enquiry: 'Thank you for your enquiry. For {{QUANTITY}} i5 laptops delivered to Indore, we can offer {{DISCOUNT}} off. Total {{TOTAL}}, advance {{ADVANCE}} ({{ADVANCE_PCT}}). Ref QP-1042.',
  quote: 'Hi! {{DISCOUNT}} off. Total {{TOTAL}}, with {{ADVANCE_PCT}} advance of {{ADVANCE}}. Ref QP-1042.',
  counter: 'We can offer {{DISCOUNT}} off with {{ADVANCE_PCT}} advance. Total {{TOTAL}}; advance {{ADVANCE}}. Ref QP-1042.',
  delay: 'Noted, thank you. We will share the payment details on {{FOLLOWUP_DATE}}. Ref QP-1042.',
  follow: 'Hi! Ready to take this ahead? Total {{TOTAL}}, advance {{ADVANCE}} via {{PAYMENT_METHOD}}. Ref QP-1042.',
  summary: 'Please share this with your director: {{DISCOUNT}} off, total {{TOTAL}}, advance {{ADVANCE}}. Ref QP-1042.',
  payment: 'Please pay the advance of {{ADVANCE}} via {{PAYMENT_METHOD}} when ready. Ref QP-1042.',
  failed: 'The UPI limit may be the cause, though we can’t confirm. You can use {{PAYMENT_METHOD}} for {{ADVANCE}}. Ref QP-1042.',
  failedOther: 'Sorry the link is failing. You can use {{PAYMENT_METHOD}} for {{ADVANCE}} instead. Ref QP-1042.',
  close: 'Understood, we’ll stop messaging. Thank you for letting us know. Ref QP-1042.',
  ask: 'Aap thoda clarify kar denge—kya aapko aur waqt chahiye? Ref QP-1042.',
};
export function messageValues(offer: Offer, data: Seed, followDate?: string) {
  const quote = calcQuote(offer.discountPct, offer.advancePct, data);
  const payment = selectPaymentRail(quote.advance, data);
  return { QUANTITY: String(data.item.quantity), DISCOUNT: `${offer.discountPct}%`, TOTAL: formatMoney(quote.total), ADVANCE: formatMoney(quote.advance), ADVANCE_PCT: `${offer.advancePct}%`, BALANCE: formatMoney(quote.balance), PAYMENT_METHOD: payment.rail, FOLLOWUP_DATE: followDate ? shortDate(followDate) : '' };
}
export function renderMessage(template: string, offer: Offer, data: Seed, followDate?: string): string {
  const values = messageValues(offer, data, followDate);
  return template.replace(/{{(\w+)}}/g, (token, key: keyof typeof values) => values[key] ?? token);
}
export function templateFromEdit(text: string, offer: Offer, data: Seed, date?: string): string {
  let result = text;
  for (const [key, value] of Object.entries(messageValues(offer, data, date)).sort((a,b) => b[1].length-a[1].length)) {
    if (value) result = result.replace(new RegExp('(?<![\\p{L}\\p{N}])'+escapePattern(value)+'(?![\\p{L}\\p{N}])','gu'),()=>`{{${key}}}`);
  }
  return result;
}
export type MessageContext={offer?:Offer;data?:Seed;followDate?:string;paymentDate?:string;deal?:NewDeal};
function escapePattern(value:string){return [...value].map(c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('');}
/** One validator for templates, rendered messages and merchant edits. */
export function messageProblem(template:string,context:MessageContext={}):string|null {
 const data=context.data??seed,offer=context.offer??data.currentOffer;
 const numericError='Use the displayed quote figures; typed amounts or dates need a terms change.';
 const reference=new RegExp('\\b(?:Ref\\s+)?'+escapePattern(data.buyer.reference)+'\\b','gi');
 if(!context.deal&&!new RegExp('\\b'+escapePattern(data.buyer.reference)+'\\b','i').test(template))return 'Include Ref '+data.buyer.reference+'.';
 let text=template.replace(reference,'').replace(/\bi[3579]\b/gi,'');
 // Generation labels are product identifiers, not prices or dates.
 const generation=data.item.name.match(/\b\d+(?:st|nd|rd|th)?\s*Gen\b/i)?.[0];
 if(generation)text=text.replace(new RegExp(escapePattern(generation),'gi'),'');
 text=text.replace(/{{(QUANTITY|DISCOUNT|TOTAL|ADVANCE|ADVANCE_PCT|BALANCE|PAYMENT_METHOD|FOLLOWUP_DATE)}}/g,'');
 if(/[{}]/.test(text))return 'Unknown message placeholder.';
 if(/margin|profit|cost|lowest\s*price|internal|मुनाफ|लागत|सबसे\s*कम/i.test(text))return 'Remove private pricing or internal information.';
 if(template.length>1200)return 'Keep the message short.';
 const dates=new Set<string>();
 const normalize=(v:string)=>v.toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ').trim();
 const addDate=(iso:string)=>{const date=parseDate(iso),day=date.getUTCDate(),month=date.getUTCMonth()+1,year=date.getUTCFullYear();const suffix=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'} as Record<number,string>)[day%10]??'th';
  dates.add(normalize(iso));dates.add(day+suffix);
  for(const style of ['short','long'] as const){const name=date.toLocaleDateString('en-GB',{month:style,timeZone:'UTC'});for(const d of [String(day),String(day).padStart(2,'0'),day+suffix])for(const value of [d+' '+name,d+' '+name+' '+year,name+' '+d,name+' '+d+' '+year])dates.add(normalize(value));}
  for(const sep of ['/','-'])for(const d of [String(day),String(day).padStart(2,'0')])for(const m of [String(month),String(month).padStart(2,'0')])dates.add(d+sep+m+sep+year);
 };
 for(const date of [context.followDate,context.paymentDate])if(date){try{addDate(date);}catch{return numericError;}}
 if(context.followDate&&!context.paymentDate){const date=parseDate(context.followDate);date.setUTCDate(date.getUTCDate()-1);addDate(date.toISOString().slice(0,10));}
 const months='(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
 const datePattern=new RegExp('\\b(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}|\\d{1,2}(?:st|nd|rd|th)?\\s+'+months+'(?:[ ,]+\\d{4})?|'+months+'\\s+\\d{1,2}(?:st|nd|rd|th)?(?:[ ,]+\\d{4})?|\\d{1,2}(?:st|nd|rd|th))\\b','gi');
 let invalid=false;text=text.replace(datePattern,value=>{if(!dates.has(normalize(value)))invalid=true;return '';});
 const quote=calcQuote(offer.discountPct,offer.advancePct,data);
 const values=context.deal?[context.deal.unitPrice,context.deal.minimumQuantity]:[data.item.quantity,offer.discountPct,offer.advancePct,quote.unitPrice,quote.preGst,data.item.gstPct,quote.gst,quote.total,quote.advance,quote.balance];
 const percentages=context.deal?[]:[offer.discountPct,offer.advancePct,data.item.gstPct];
 text=text.replace(/(?:₹\s*)?\d+(?:[ ,\u00a0\u202f]*\d)*(?:\.\d+)?\s*%?/g,token=>{const percent=token.trim().endsWith('%');const value=Number(token.replace(/[₹,%\s\u00a0\u202f]/g,''));if(!(percent?percentages:values).some(n=>Math.abs(n-value)<1e-8))invalid=true;return '';});
 if(invalid||/[\p{N}₹$%]/u.test(text))return numericError;
 return null;
}

export function toolTitle(tool: string): string {
  return ({getStock:'Checking stock',getMerchantPreferences:'Reading your preferences',getCustomerHistory:'Reading buyer history',calcQuote:'Calculating the quote',maxSafeDiscount:'Checking the discount limit',buildOptions:'Comparing offers',selectPaymentRail:'Choosing a payment method',checkPolicy:'Checking your rules',searchQuoteMemory:'Searching quote memory',resolveDate:'Finding the buyer’s date',planFollowUp:'Planning a helpful follow-up'} as Record<string,string>)[tool] ?? tool;
}
export function toolSummary(tool: string, result: any): string {
  if(tool==='getStock') return `${result.available} in stock; ${result.requested} needed.`;
  if(tool==='calcQuote') return `Total ${formatMoney(result.total)}. Advance ${formatMoney(result.advance)}.`;
  if(tool==='buildOptions') return `${result.filter((o:any)=>o.status==='safe').length} safe options; ${result.filter((o:any)=>o.status==='blocked').length} blocked.`;
  if(tool==='getMerchantPreferences') return `Lowest price ${formatMoney(result.lowestPrice)}.${result.newCustomerAdvancePct!=null?` Saved advance for new customers: ${result.newCustomerAdvancePct}%.`:''}`;
  if(tool==='selectPaymentRail') return `${result.rail}. Estimated card fee avoided: ${formatMoney(result.estimatedCardFeeAvoided)}.`;
  if(tool==='checkPolicy') return result.blocked?result.reasons.join(' '):'All policy checks passed.';
  if(tool==='searchQuoteMemory') return `${result.length} quote-memory records found.`;
  if(tool==='getCustomerHistory') return result.newCustomer?'New customer.':`${result.records.length} history records.`;
  if(tool==='maxSafeDiscount') return `Maximum safe discount: ${Number(result.toFixed(4))}%.`;
  if(tool==='resolveDate'||tool==='planFollowUp') return shortDate(result);
  return 'Check completed.';
}

export function fulfilmentTask(balance: number, data: Seed = seed): string {
  return `Arrange ${data.item.quantity} laptops and schedule ${data.merchant.city} delivery. Balance due: ${formatMoney(balance)}.`;
}
export function isPaymentRequest(text: string, advance: number): boolean {
  return text.includes(formatMoney(advance)) && /pay|advance|bank transfer|payment link/i.test(text);
}

export function validateNewDeal(deal: NewDeal): void {
  if(typeof deal.item!=='string'||!deal.item.trim()||deal.item.length>80||/[{}]|margin|profit|cost|lowest/i.test(deal.item)) throw Error('Enter a short item name without private notes.');
  for(const key of ['unitPrice','lowestPrice','minimumQuantity'] as const) if(!Number.isFinite(deal[key])||deal[key]<=0) throw Error('Prices and minimum quantity must be positive.');
  if(!Number.isInteger(deal.minimumQuantity)||deal.minimumQuantity>10000)throw Error('Minimum quantity must be a whole number.');
  if(deal.unitPrice<deal.lowestPrice)throw Error('Deal price is below its lowest price.');
}
export function eligibleMemory(memory: readonly MemoryEntry[]) {
  return {eligible:memory.filter(m=>m.consent!=='opted-out'&&m.outstanding<=0),excluded:memory.filter(m=>m.consent==='opted-out'||m.outstanding>0)};
}
export function offlineDealFit(entry: MemoryEntry, deal: NewDeal): {fit:'suits'|'partial'|'irrelevant';reason:string} {
  const category=deal.item.toLowerCase().includes('laptop')?'laptop':deal.item.toLowerCase().replace(/s$/,'');
  const interested=[entry.item??'',...entry.interests].some(item=>item.toLowerCase().includes(category));
  if(!interested)return {fit:'irrelevant',reason:`Only asked about ${entry.item??'other items'}; this deal is not relevant.`};
  if(entry.item?.toLowerCase().includes(category)&&entry.quantity!==null&&entry.quantity>=deal.minimumQuantity)return {fit:'suits',reason:`Previously wanted ${entry.quantity} laptops and declined on price; this deal meets the ${deal.minimumQuantity}-unit condition.`};
  return {fit:'partial',reason:`Asked about laptops, but the ${deal.minimumQuantity}-unit minimum is not confirmed.`};
}
export function dealShareMessage(deal: NewDeal): string {
  validateNewDeal(deal);
  return `Sharing a deal in case it’s useful: ${deal.item}, ${formatMoney(deal.unitPrice)} per unit before GST, minimum ${deal.minimumQuantity} units. No need to reply if it’s not relevant now.`;
}
export function dealKey(deal: NewDeal): string {
  return JSON.stringify([deal.item.trim().toLowerCase(),deal.unitPrice,deal.lowestPrice,deal.minimumQuantity]);
}

export function dateInIST(instant: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
  const part = (name: string) => parts.find(p=>p.type===name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function quotationTemplateProblem(template: QuotationTemplate): string | null {
  if(!template.businessName.trim()||template.businessName.length>65)return 'Enter a business name of up to 65 characters.';
  if(!template.title.trim()||template.title.length>35)return 'Enter a title of up to 35 characters.';
  if(template.note.length>240)return 'Keep the footer note under 240 characters.';
  if(/lowest\s*price|cost\s*price|profit|margin|internal/i.test([template.businessName,template.title,template.note].join(' ')))return 'Keep private pricing and internal notes out of the buyer template.';
  return null;
}
export function buildQuotation(offer:Offer,issuedDate:string,template:QuotationTemplate,id:string,data:Seed=seed):QuotationDocument {
  const problem=quotationTemplateProblem(template);if(problem)throw Error(problem);
  const {unitPrice,preGst,gst,total,advance,balance}=calcQuote(offer.discountPct,offer.advancePct,data);
  return {id,filename:`${id}-quotation.pdf`,issuedDate,validUntil:addDays(issuedDate,offer.validDays),merchant:{...data.merchant,name:template.businessName},buyer:{name:data.buyer.name,reference:data.buyer.reference,phone:data.buyer.phone},item:{name:data.item.name,quantity:data.item.quantity,gstPct:data.item.gstPct},offer:{...offer},amounts:{unitPrice,preGst,gst,total,advance,balance},paymentMethod:selectPaymentRail(advance,data).rail,template:{...template}};
}

export function sameOffer(a:Offer,b:Offer):boolean {
  return a.discountPct===b.discountPct&&a.advancePct===b.advancePct&&a.validDays===b.validDays;
}
export function sameQuotationContent(document:QuotationDocument,offer:Offer,date:string,template:QuotationTemplate):boolean {
  return sameOffer(document.offer,offer)&&document.issuedDate===date&&document.template.businessName===template.businessName&&document.template.title===template.title&&document.template.note===template.note;
}
export function canScheduleAcceptedQuote(input:{quotation:Pick<QuotationDocument,'id'|'offer'|'validUntil'>|null;acceptedQuotationId:string|null;offer:Offer;date:string;optedOut:boolean}):boolean {
  return !!input.quotation&&!input.optedOut&&input.acceptedQuotationId===input.quotation.id&&sameOffer(input.quotation.offer,input.offer)&&input.quotation.validUntil>=input.date;
}
export function offlineAcceptance(text:string):boolean {
  if(/\b(no|not|don't|cannot|can't|if|director|boss|partner|approval|reduce|discount)\b|nahi|nahin|नहीं/i.test(text))return false;
  return /\b(okay|ok|yes|accepted|agreed|confirmed|locked|go ahead|haan)\b|मंजूर|हाँ/i.test(text);
}

/** Calendar interpretation stays in code; an undated funding event needs clarification. */
export function paymentTiming(text:string,data:Seed=seed):{dayOfMonth?:number;date?:string}|null {
 const iso=text.match(/\b(\d{4}-\d{2}-\d{2})\b/);if(iso){try{parseDate(iso[1]);if(iso[1]>data.demoClock)return {date:iso[1]};}catch{}}
 const named=text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i);
 if(named){const month=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(named[2].slice(0,3).toLowerCase())+1;let year=parseDate(data.demoClock).getUTCFullYear();let date=year+'-'+String(month).padStart(2,'0')+'-'+named[1].padStart(2,'0');if(date<data.demoClock)date=(++year)+date.slice(4);try{parseDate(date);return {date};}catch{}}
 const day=text.match(/\b(\d{1,2})(?:st|nd|rd|th)\b|\b(?:on|by|until|after)\s+(?:the\s+)?(\d{1,2})\b/i);
 if(day){const n=Number(day[1]??day[2]);if(n>=1&&n<=31)return {dayOfMonth:n};}
 if(/tomorrow/i.test(text))return {date:addDays(data.demoClock,1)};
 const days=text.match(/(?:in|after)\s+(\d{1,3})\s+days?/i);if(days)return {date:addDays(data.demoClock,Number(days[1]))};
 const weekday=text.match(/\b(?:on|after|next|by)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
 if(weekday){const target=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'].indexOf(weekday[1].toLowerCase());const delta=(target-parseDate(data.demoClock).getUTCDay()+7)%7||7;return {date:addDays(data.demoClock,delta)};}
 if(/fees.*(?:come|arriv|collect)|salary|funds.*(?:come|arriv|release)|when.*(?:paid|payment)|after.*(?:payday|funding)/i.test(text))return {};
 return null;
}
export function blockedCounterTemplate(_requested:number):string {
 return "We can't match that discount, but we can offer {{DISCOUNT}} off with a {{ADVANCE_PCT}} advance. Total {{TOTAL}}, advance {{ADVANCE}}. Ref QP-1042.";
}
export function planTemplate(intent:string):string {
 return intent==='NEW_ENQUIRY'?safeTemplates.enquiry:intent==='PRICE_OBJECTION'?safeTemplates.counter:intent==='DELAY_TIMING'?safeTemplates.delay:intent==='ACCEPT'?safeTemplates.payment:intent==='NEEDS_APPROVAL'?safeTemplates.summary:intent==='PAYMENT_FAILED'?safeTemplates.failedOther:['NO_REPLY','REJECTED_LOST'].includes(intent)?safeTemplates.close:safeTemplates.quote;
}
