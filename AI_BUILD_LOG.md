# QuotePilot — AI Build Log

Submission version · 23 December 2026 · Source: BUILD_LOG.md

## 1. Tools used

| Tool | Used for | Where it runs |
|---|---|---|
| Codex (exact model unrecorded) | Implementation, fixes and documentation | Build assistance |
| Claude; second tool unnamed | Product planning | Planning only |
| PowerShell, Node.js, npm, Git/GitHub | File changes, dependencies, builds and publication | Build assistance |
| Next.js, React, TypeScript, Tailwind | Interface, client store and business logic | Product |
| Gemini via server-only fetch | Intent, tool selection and deal relevance; fallback model and offline rules | Product server |
| pdf-lib, fontkit, Noto Sans | Downloadable quotation PDFs | Product |
| PDF skill, Poppler, image inspection | Quotation layout review | Build assistance |

## 2. Six key decisions

| AI suggestion or contribution | Kaustubh’s decision | Recorded reason |
|---|---|---|
| Cash-gap and counter-sales-control ideas | Reject both; compare 6–7 ideas and improve quote → reminder → payment | Counter-sales control was an organisational problem. Cash-gap rejection reason unrecorded. |
| Approval snapshots and stale-response rejection | Ravi approves exact messages; revised terms need fresh approval | Nothing reaches the buyer without merchant approval. |
| ISO dates and deterministic tool implementation | Code calculates money, dates and policies; AI interprets meaning and chooses tools | Calculations must never depend on AI. |
| Scheduling safeguards | Follow up around the buyer’s payment timing; prepare both messages for one approval | Avoid fixed-day reminders and approval fatigue. |
| Duplicate-share prevention and eligibility filtering | Share relevant deals; exclude opt-outs and unpaid accounts; approve individually | Replace “push them to buy” with relevant offers. |
| Sample contacts and channel-aware drafts | Add simulated WhatsApp/Gmail, then focus the merchant app on Quotations/My deals | Natural buyer input and clearer merchant workflow; Gmail expanded the initial scope. |

## 3. Build steps, in order

1. Recorded product choices; built the Next.js shell and single in-memory store.
2. Centralised seed data, pricing, GST, advance, balance, policies and dates.
3. Built the server tool loop, JSON validation, repair, model fallback and offline rules.
4. Added editable decision cards, exact-text approvals and stale-draft cancellation.
5. Added dated plans, due-date checks, payment-gated fulfilment and opt-in learning.
6. Added quote memory, eligible-buyer matching and separately approved deal shares.
7. Connected Gemini configuration and natural WhatsApp/Gmail simulation.
8. Refined the Android merchant view, agent map, readability and notifications.
9. Added a current shared quotation PDF for merchant and buyer.
10. Fixed timing priority, balanced counters, empty plans and offline intent precedence.
11. Synchronized approved terms across quotation, PDF, payment and balance; enforced enquiry tools and closed status.
12. Added fresh fallback context, ten-second calls, a twenty-five-second deadline and one delayed Gemini 429/503 retry; published code to GitHub.

## 4. What went wrong and how it was fixed

- Build rejected CommonJS configuration → switched the package to module format.
- Saved Gemini settings were unrecognised → added native Gemini support and GEMINI_* configuration.
- Message bubbles inherited panel height → separated buyer/merchant message classes.
- Acceptance checks removed timing plans; empty drafts blocked approval → added timing safeguards and safe message completion.
- Approved terms could leave stale PDFs → synchronized the current document during approval.
- Clipped diagram labels and weak disabled text → adjusted wrapping and contrast.

Production builds completed. No automated tests were written or run. Browser confirmation and live retry verification are not reported. An earlier live sample completed through the configured fallback model; this does not establish main-model reliability.

## 5. Live, calculated and simulated

**Live implementation:** server-side AI interpretation and tool selection, validated tool execution, streamed real activity, code policy checks, approval controls, editable offers, learning preferences, memory matching and PDF downloads. Credentials stay server-only and outside Git. The badge reports the completed run’s actual AI/offline source.

**Calculated by code:** prices, discounts, GST, totals, advance, balance, optional profit, fee estimates, stock/history retrieval, eligibility and calendar dates. The AI never calculates these. Approved timing plans retain due-date validity, price, opt-out and revision checks.

**Simulated:** buyer channels, sending, payment, delivery and browser-session scheduling. No database or login; state resets on reload. Real WhatsApp/Gmail, payment processing and background scheduling are not integrated. Vercel deployment is not confirmed in the source log.

**Remaining TO FILL:** second planning tool’s name; exact Codex model; actual earlier Media.net project path/integration details; unrecorded decision reasons. No credentials are required in this submission.
