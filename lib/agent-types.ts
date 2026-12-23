import type { Offer, Seed, NewDeal, MemoryEntry } from './seed';

export const intents = ['NEW_ENQUIRY', 'PRICE_OBJECTION', 'DELAY_TIMING', 'NEEDS_APPROVAL', 'ACCEPT', 'PAYMENT_FAILED', 'REJECTED_LOST', 'OPT_OUT', 'NO_REPLY', 'UNCLEAR', 'DEAL_ADDED'] as const;
export const nextActions = ['SEND_QUOTE', 'COUNTER_OFFER', 'SCHEDULE_FOLLOW_UP', 'SEND_SUMMARY', 'REQUEST_ADVANCE', 'SWITCH_PAYMENT', 'CLOSE_POLITELY', 'STOP_ALL', 'ASK_BUYER', 'ASK_MERCHANT', 'WAIT'] as const;
export type Intent = typeof intents[number];
export type NextAction = typeof nextActions[number];
export type Channel = 'whatsapp' | 'gmail';
export type BuyerEvent = { type: 'message'; text: string; channel?: Channel; subject?: string } | { type: 'time'; daysWithoutReply: number } | { type: 'DEAL_ADDED'; deal: NewDeal };
export type MemoryMatch = { id: string; name: string; fit: 'suits' | 'partial' | 'irrelevant' | 'excluded'; reason: string; message: string | null; sent?: boolean };
export type AgentInput = {
  event: BuyerEvent;
  thread: { from: 'buyer' | 'merchant'; text: string; channel?: Channel; subject?: string }[];
  deal: { offer: Offer; optedOut: boolean; followUpsSent?: number; sharedQuotation?: {id:string;offer:Offer;validUntil:string}|null; acceptedQuotationId?:string|null };
  preferences: Seed['preferences'];
  rules: { merchantApprovalRequired: true };
  demoDate: string;
  quoteMemory?: MemoryEntry[];
};
export type AgentFinal = {
  type: 'final'; intent: Intent; confidence: number; evidence: string; reasoning: string;
  nextAction: NextAction; recommendedOptionId: 'A' | 'B' | 'C' | null;
  replyNow: string | null; followUp: { date: string; message: string } | null;
  matches?: { id: string; fit: 'suits' | 'partial' | 'irrelevant'; reason: string }[];
  buyerAccepted?: boolean;
  acceptanceEvidence?: string | null;
};
export type ToolCall = { tool: string; args: Record<string, unknown> };
export type AgentTurn = { type: 'tools'; note: string; calls: ToolCall[] } | AgentFinal;
export type ActivityStep = { kind: 'model' | 'tool' | 'repair' | 'fallback' | 'policy' | 'guard' | 'event' | 'decision' | 'waiting'; source?: string; reason?: string; summary?: string; elapsedMs?: number; model?: string | null; detail: string; tool?: string; args?: Record<string, unknown>; result?: unknown };
export type AgentResult = {
  acceptedQuotationId?:string|null;
  acceptanceEvidence?:string|null;
  appliedOffer?: Offer;
  preferenceNote?: string;
  memoryMatches?: MemoryMatch[];
  elapsedMs?: number;
  decision: AgentFinal;
  status: { mode: 'live' | 'fallback' | 'offline'; model: string | null };
  steps: ActivityStep[];
  options: ReturnType<typeof import('./tools').buildOptions>;
  policy: { blocked: boolean; reasons: string[] };
  quote: { unitPrice: number; total: number; advance: number; balance: number };
};
