import { PDFDocument,rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

/** Buyer-facing PDF renderer. All figures and dates arrive precomputed by tools.ts. */
export async function createQuotationPDF(quotation,fontBytes){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const font=await pdf.embedFont(fontBytes,{subset:true});
 const page=pdf.addPage([595.28,841.89]);
 const navy=rgb(.08,.18,.32),blue=rgb(.13,.34,.72),ink=rgb(.12,.2,.31),muted=rgb(.37,.44,.54),light=rgb(.94,.96,.99),line=rgb(.85,.89,.94),white=rgb(1,1,1);
 const text=(value,x,y,size=11,color=ink)=>page.drawText(String(value),{x,y,size,font,color});
 const right=(value,x,y,size=11,color=ink)=>text(value,x-font.widthOfTextAtSize(String(value),size),y,size,color);
 const wrap=(value,x,y,width,size=11,color=ink,leading=16)=>{
  const words=String(value).replace(/\s+/g,' ').trim().split(' ');let row='';
  for(const word of words){const next=row?row+' '+word:word;if(font.widthOfTextAtSize(next,size)>width&&row){text(row,x,y,size,color);y-=leading;row=word;}else row=next;}
  if(row)text(row,x,y,size,color);return y-leading;
 };
 const money=n=>'₹'+Number(n).toLocaleString('en-IN');
 const date=value=>new Date(value+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const q=quotation.amounts;
 pdf.setTitle(`${quotation.buyer.reference} | ${quotation.template.title}`);pdf.setAuthor(quotation.merchant.name);pdf.setSubject('Buyer quotation - sample concept');
 page.drawRectangle({x:0,y:718,width:595.28,height:123.89,color:navy});
 wrap(quotation.merchant.name,44,792,285,22,white,25);
 text(`${quotation.merchant.city}  |  Owner: ${quotation.merchant.owner}`,44,749,10,rgb(.77,.84,.94));
 right(quotation.template.title,551,792,15,white);right(quotation.buyer.reference,551,767,12,rgb(.77,.84,.94));
 text('PREPARED FOR',44,686,9,muted);wrap(quotation.buyer.name,44,664,300,16,ink,20);text(quotation.buyer.phone,44,633,10,muted);
 right('Issued '+date(quotation.issuedDate),551,682,10,muted);right('Valid until '+date(quotation.validUntil),551,660,10,muted);
 page.drawLine({start:{x:44,y:611},end:{x:551,y:611},color:line,thickness:1});
 text('YOUR QUOTATION',44,586,10,blue);
 page.drawRectangle({x:44,y:542,width:507,height:29,color:light});
 text('ITEM',55,552,9,muted);right('QTY',322,552,9,muted);right('UNIT PRICE',428,552,9,muted);right('AMOUNT',540,552,9,muted);
 wrap(quotation.item.name,55,522,230,11,ink,16);text('Before GST',55,493,9,muted);right(quotation.item.quantity,322,522);right(money(q.unitPrice),428,522);right(money(q.preGst),540,522);
 page.drawLine({start:{x:44,y:478},end:{x:551,y:478},color:line,thickness:1});
 page.drawRectangle({x:44,y:281,width:245,height:175,color:light});
 text('PAYMENT & VALIDITY',58,434,10,blue);
 text(`${quotation.offer.advancePct}% advance: ${money(q.advance)}`,58,411,12,ink);
 wrap(quotation.paymentMethod,58,387,215,11,muted,16);
 text(`Balance: ${money(q.balance)}`,58,352,11,ink);
 text(`Discount: ${quotation.offer.discountPct}% off list price`,58,329,10,muted);
 text(`Valid for ${quotation.offer.validDays} days`,58,306,10,muted);
 text('Subtotal',320,443,11,muted);right(money(q.preGst),551,443);
 text(`GST (${quotation.item.gstPct}%)`,320,416,11,muted);right(money(q.gst),551,416);
 page.drawRectangle({x:308,y:357,width:243,height:43,color:blue});text('TOTAL',321,373,11,white);right(money(q.total),539,371,17,white);
 text('Advance',320,332,11,muted);right(money(q.advance),551,332,11,ink);
 text('Balance due',320,307,11,muted);right(money(q.balance),551,307,12,ink);
 text('NOTE',44,247,10,blue);wrap(quotation.template.note||'Please contact Ravi to confirm your order.',44,225,507,11,muted,17);
 page.drawLine({start:{x:44,y:152},end:{x:551,y:152},color:line,thickness:1});
 text('Prepared by '+quotation.merchant.owner,44,128,11,ink);right(quotation.merchant.name,551,128,10,muted);
 wrap('Student concept, not a Razorpay product. Sample quotation only. This is not a tax invoice.',44,87,507,9,muted,14);
 text(quotation.id,44,50,8,muted);right('1 / 1',551,50,8,muted);
 return pdf.save();
}
