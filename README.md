# QuotePilot

Student concept, not a Razorpay product. Sample data only.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build`, then `npm start`.

## Deploy

Import this directory into Vercel as a Next.js project. Use the default build and output settings. Offline rules need no environment variables. Live AI uses the server environment settings described below. No database or login is required.

## Current scope

Ravi's phone contains the merchant app navigation: Transactions, Quotations (default), My deals, and Vendors. Quotations is a collapsed inbox: opening a buyer's row reveals the decision, editable plan, approval controls and PDF. Separate Active/Scheduled subtabs and the top deal summary/stepper are no longer shown. Switching merchant tabs changes only the phone content; buyer channels and the live execution diagram stay visible alongside it. Merchant rules and deal sheets are contained in the phone. The desktop workspace places buyer channels on the left, a fixed supervisor/tool diagram in the centre, and Ravi's Android-styled phone on the right. This is one actual LLM supervisor calling deterministic tools, with a code policy guard and human approval; no additional model agents are simulated. The diagram topology stays fixed and only real recorded work is highlighted. Actual responses appear on hover, focus, or click, with a real activity log available below.

All three panels have fixed, viewport-aware heights. Buyer history, the agent diagram/log, and Ravi's app content scroll independently. The latest buyer message/email scrolls to its beginning; long content remains scrollable. The buyer history area is larger and the composer is smaller. The latest visual pass uses a slim rounded phone frame and a small header. Merchant navigation shows only Quotations and My deals; Transactions and Vendors remain implemented but are hidden from navigation.

WhatsApp and Gmail tabs use inline vector logos and larger text. Separate scheduled strips and tabs are removed. Any existing approved dated message is inspectable only inside the expanded quotation, preserving its approval and delivery controls. The advance-payment simulation control is hidden until an approved payment request has actually been sent, and is replaced by the fulfilment task after payment.

The separate workspace intro strip has been removed. The header places “Grow sales. Recover stalled deals.” beside QuotePilot, and the demo clock beside the AI status and Reset demo. `app/workspace-theme.css` supplies the final visual layer: a navy agent header, readable text, clearer contrast, and compact merchant phone tabs.

The clock now synchronises to today's date in Asia/Kolkata on startup and each minute, and Reset uses today. An explicit Jump to due date is labelled Due-date preview, with a Today control to restore the current date. Quote issue dates remain stable for validity calculations.

## Quotation PDFs

Create your quotation format opens a sheet inside Ravi's phone to edit the business name, document title, and footer note. The default blue-and-white Ravi Electronics template includes buyer/reference, dates, item quantity and unit price, GST, total, advance, balance, payment method and validity. All figures come from lib/tools.ts. Cost price, lowest price, profit and agent reasoning are excluded from the buyer document.

Quote, counter-offer, summary and advance-request plans show a PDF attachment for Ravi to review and download before approval. Approval replaces the single current approved quotation for this deal. Buyer messages, Ravi's copy, scheduled plans and quote memory refer to that same quotation reference. Only the latest attachment per buyer channel is displayed; the filename stays QP-1042-quotation.pdf. Unapproved edits do not change the shared copy, and old message text is preserved as history. Previously downloaded files outside the app cannot be replaced or deleted by the app. Downloads generate real PDFs locally using pdf-lib, fontkit, and the bundled open-license Noto Sans font; sending remains simulated. Template customisation is stored in the existing session store.

Notifications appear at the recipient's panel and disappear after five seconds. Buyer-to-Ravi notifications use QuotePilot branding inside Ravi's phone; Ravi-to-buyer notifications use the actual communication channel's logo on the buyer side. Clicking one opens the relevant conversation or deal. Transactions records only simulated advances actually confirmed in the demo and shows known outstanding dues separately. Vendors displays Ravi's sample stock and an explicit empty state for external suppliers. My deals contains the clickable deal draft, matching and quote memory formerly below the main workspace. All these views use the same client store.

Next.js App Router, TypeScript, and Tailwind. All interactive state is in `app/store.ts`; it lives in memory and resets on reload. The buyer side has WhatsApp and Gmail tabs with natural message entry, separate drafts, and per-channel history. Ravi is the recipient in both; `ownerInbox` in `lib/seed.ts` contains clearly labelled sample owner contacts. No real account or phone number is connected. The sample event chips have been removed again at the user’s request; buyer input is free text.

Buyer messages call the server agent and stream real activity steps. The model receives the channel, email subject, body and known-buyer conversation history to interpret intent. The merchant card shows editable messages, terms, alternative options, policy checks, and an approval button. Approved replies and follow-ups retain the original channel and subject. My rules rechecks the card locally without calling AI.

Nothing appears in the buyer thread until approved. One approval can cover a reply and one exact dated follow-up. A new buyer reply cancels drafts and scheduled messages. Jump to due date advances the demo clock, runs code checks, and sends the approved text only if unchanged. The schedule exists only in the open browser session; it is not a background production job. Payments, fulfilment, and delivery to real WhatsApp remain simulated. No tests were written or executed.

## Optional live AI

Gemini is supported directly with `GEMINI_API_KEY`, `GEMINI_MODEL`, and optional `GEMINI_FALLBACK_MODEL` in `.env.local`. No base URL is needed. Leave `LLM_PROVIDER` unset or set it to `gemini`. The adapter uses Google's generateContent API, JSON response mode, server-only credentials, and the same timeout and agent fallback loop. API reference: https://aistudio.google.com/api-reference/generate-content.

For an OpenAI-compatible provider, set `LLM_PROVIDER` to `openai-compatible`, `LLM_BASE_URL` to your provider's API base (ending in `/v1`, without `/chat/completions`), and fill `LLM_API_KEY`, `LLM_MODEL`, and optionally `LLM_FALLBACK_MODEL`. `.env.example` contains names only. Restart the local server after environment changes. On Vercel, add the same names in server environment settings.

The earlier Media.net path was a placeholder. Its provider, variable names, and retry conventions could not be inspected; these names are provisional. No key is returned to the browser. `lib/llm.ts` uses a server-only import boundary and a 20-second timeout per call. The agent validates JSON and tool arguments, allows one repair, and caps model calls at five total, reserving one turn for a configured fallback. If neither model produces a final decision, deterministic offline rules run. The badge and card identify the source of the result. A server configuration check exposes only whether a provider is configured and its main model name; the buyer panel explains when offline rules are active. Offline keyword fallback is not natural-language LLM understanding.

Money, quote options, payment estimates, dates, and message filling are deterministic TypeScript functions. Model output uses placeholders. Unsafe model text is replaced with a safe template; unsafe merchant edits block approval. The API uses NDJSON to stream real steps, not simulated progress timers.

## Payments, learning, and quote memory

An approved payment request must actually be sent before Simulate advance paid becomes available. Payment simulation freezes the calculated amounts, records advance-paid status, and creates the delivery task with the calculated balance. Mark fulfilment complete records the outcome in quote memory. Rejected and opted-out deals also record their item, quantity, final offer, outcome, and stated reason.

If Ravi edits the advance before approving, approval asks once whether to use that percentage for new customers next time. Yes saves the preference; Only this time leaves future preferences alone. Later new enquiries read it through getMerchantPreferences, and My rules can remove it.

Add a deal sends DEAL_ADDED to the same agent API. Code excludes opt-outs and unpaid accounts before the model sees candidates. The agent uses searchQuoteMemory and judges relevance; absent credentials, labelled offline rules do this instead. Each eligible recipient has an exact, neutral message and a separate approval. Consent and dues are rechecked at send time. Re-running an identical deal does not allow a duplicate share to the same recipient.

All preferences, history, payment state, and simulated sends stay in the one in-memory client store. Reload or Reset demo clears them. No database, background job, real payment, or real WhatsApp delivery is connected.

## Layout-only desktop pass

app/layout-polish.css targets 1440x900 and 1920x1080 desktop viewports with no page scrolling, a roughly 27/38/35 column split, a supporting light agent canvas and a slimmer phone. The graph has a fixed topology with connectors routed between nodes, neutral nodes before a run, real-call order badges/results for called tools, and faded uncalled tools. Its activity log is expandable without growing the page. Scrollbars are hidden while internal scrolling is retained. Text is at least 13px in the workspace. next.config.ts hides the idle development indicator. No agent, tool, business or clock rules were changed for this visual pass. Viewport fit has not been browser-verified.

Quotation scheduling requires the earlier acceptance gate: Ravi must first send the quote, then the buyer must explicitly accept the current shared quote. Revised quote content invalidates acceptance; an unchanged payment-request copy preserves it. Scheduling and due-date execution recheck the accepted quote. Ravi's separate approval is still required for any scheduled message. A fees-date chip cannot bypass these gates.

The quotation row is collapsed by default and after approval. A new buyer message collapses it while the agent prepares the next decision. Tapping a QuotePilot notification opens its quotation. Desktop column gutters are equal 18px; the phone fills its grid track rather than being centred inside extra whitespace.

The later reference-style restoration brings back the navy agent header and dark Android frame, status/camera row, merchant heading and QuotePilot app bar. The Buyer label is simplified; Buyer and Ravi's phone headings are centred in dark blue on soft-blue backgrounds. Real tool-call badges include repeated call positions. Collapsed quotation behaviour and business rules remain unchanged.


The latest video-focused presentation pass prioritises the open decision above PDF/status utilities, narrows the agent column and uses a light agent header. The header copy is now Turn quotes into orders. Get paid on time. Header-control text is larger and darker. Existing approval, scheduling and tool logic is unchanged; no browser viewport verification is reported.

