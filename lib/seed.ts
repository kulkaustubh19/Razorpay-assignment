export const ownerInbox = { name: 'Ravi', business: 'Ravi Electronics', whatsapp: '+91-XXXXXXXXXX', email: 'ravi@example.com', buyerEmail: 'buyer@example.com' };
export type Offer = { discountPct: number; advancePct: number; validDays: number };
export type QuotationTemplate = { businessName: string; title: string; note: string };
export const quotationTemplateSeed: QuotationTemplate = { businessName: 'Ravi Electronics', title: 'QUOTATION', note: 'Delivery to Indore. Delivery arrangements will be confirmed by Ravi.' };
export type QuotationDocument = {
  id: string; filename: string; issuedDate: string; validUntil: string;
  merchant: { name: string; city: string; owner: string }; buyer: { name: string; reference: string; phone: string };
  item: { name: string; quantity: number; gstPct: number }; offer: Offer;
  amounts: { unitPrice: number; preGst: number; gst: number; total: number; advance: number; balance: number };
  paymentMethod: string; template: QuotationTemplate;
};
export type NewDeal = { item: string; unitPrice: number; lowestPrice: number; minimumQuantity: number };
export const newDealSeed: NewDeal = { item: 'i5 laptops', unitPrice: 42750, lowestPrice: 42000, minimumQuantity: 10 };
export type MemoryEntry = {
  id: string; name: string; outcome: 'rejected' | 'bought' | 'enquiry' | 'unpaid' | 'opted-out';
  item: string | null; quantity: number | null; reason: string | null;
  interests: readonly string[]; consent: 'agreed' | 'unknown' | 'opted-out'; outstanding: number;
  quotationRef?: string;
  finalOffer?: Offer & { unitPrice: number };
};
export type Seed = {
  merchant: { name: string; city: string; owner: string };
  buyer: { name: string; reference: string; phone: string; newCustomer: boolean; optedOut: boolean };
  item: { name: string; quantity: number; listPrice: number; gstPct: number; stock: number };
  preferences: { lowestPrice: number; costPrice: number | null; newCustomerAdvancePct?: number | null };
  currentOffer: Offer;
  settings: { confidenceThreshold: number; bankTransferThreshold: number };
  assumptions: { cardFeePct: number; upiLimit: number };
  demoClock: string;
  quoteMemory: readonly MemoryEntry[];
};

export const seed: Seed = {
  merchant: { name: 'Ravi Electronics', city: 'Indore', owner: 'Ravi' },
  buyer: { name: 'Bright Future Coaching', reference: 'QP-1042', phone: '+91-98260-XXXXX', newCustomer: true, optedOut: false },
  item: { name: 'i5 laptop (13th Gen)', quantity: 10, listPrice: 45000, gstPct: 18, stock: 14 },
  preferences: { lowestPrice: 43200, costPrice: null, newCustomerAdvancePct: null },
  currentOffer: { discountPct: 2, advancePct: 40, validDays: 15 },
  settings: { confidenceThreshold: 0.75, bankTransferThreshold: 25000 },
  assumptions: { cardFeePct: 2, upiLimit: 100000 },
  demoClock: '2026-12-23',
  quoteMemory: [
    { id: 'sunrise', name: 'Sunrise Academy', outcome: 'rejected', item: 'laptops', quantity: 10, reason: 'price', interests: ['laptops'], consent: 'agreed', outstanding: 0 },
    { id: 'mehta', name: 'Mehta and Sons', outcome: 'bought', item: 'monitors', quantity: 6, reason: null, interests: ['laptops'], consent: 'agreed', outstanding: 0 },
    { id: 'city-dental', name: 'City Dental', outcome: 'enquiry', item: 'printers', quantity: null, reason: null, interests: ['printers'], consent: 'unknown', outstanding: 0 },
    { id: 'sharma', name: 'Sharma Traders', outcome: 'unpaid', item: null, quantity: null, reason: null, interests: [], consent: 'unknown', outstanding: 140000 },
    { id: 'green-park', name: 'Green Park School', outcome: 'opted-out', item: null, quantity: null, reason: null, interests: [], consent: 'opted-out', outstanding: 0 },
  ],
};
