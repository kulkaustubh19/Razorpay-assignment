# QuotePilot — AI build log

Submission summary · Source: BUILD_LOG.md · 23 December 2026

## 1. Tools used

| Tool | Use | Build assistance or product? |
|---|---|---|
| Codex; exact model unknown | Coding and build-log maintenance | Build assistance |
| Claude; other planning tool unnamed | Product planning | Planning; runtime use not established |
| PowerShell, file editing tools, Node.js scripts | File changes and time checks | Build assistance |
| npm and Next.js compiler | Dependencies and production builds | Build tools |
| Next.js, React, TypeScript, Tailwind | Interface and deterministic logic | Product |
| Server-only fetch transport | Optional model calls; 20-second timeout | Product; credentials not configured |

## 2. Six key decisions

“Not recorded” means the source does not establish that suggestion or reason.

| AI suggested | Kaustubh decided | Why |
|---|---|---|
| Cash-gap and counter-sales-control tools | Reject both; request 6–7 ideas | Compare ideas; counter-sales control was an organisational problem. Cash-gap rejection reason not recorded. |
| Alternative flow/scope suggestion not recorded | Improve quote → reminder → payment; exclude Gmail, shared inbox and unknown-number matching | Reason not recorded. |
| Approval snapshots and rejection of stale responses | Approve exact messages; changed terms require approval; lock opted-out deals | Merchant approval required before messages or terms reach buyers. |
| Timing suggestion not recorded | Follow up based on what the buyer said, rather than fixed days | Further reason not recorded. |
| Prevent duplicate deal shares; preserve plans during memory searches | Share relevant deals rather than push purchases; filter opt-outs and dues; approve separately | Relevance replaced the earlier “push them to buy” approach. |
| Seed overrides and ISO calendar dates | Code calculates money, dates and rules; save learned preferences only after “Yes” | Decision rationale not recorded. AI’s ISO-date choice avoids host-timezone differences. |

## 3. Build steps, in order

1. Created the ongoing build log and recorded product decisions.
2. Built the responsive shell, buyer simulation and single client store.
3. Added seed data and deterministic business tools.
4. Added server-only LLM transport, configuration placeholders and agent API.
5. Added decisions, approvals, editable terms, rules and demo follow-up checks.
6. Added real activity, payment-gated fulfilment, advance learning and quote memory.

## 4. Problems and fixes

- CommonJS configuration blocked the build → switched package type to module.
- Sandbox dependency download failed → authorised installation succeeded.
- Patch rejected duplicate route operations → wrote the route separately.
- Python executable unavailable → used Node.js scripts.

Production builds completed. No tests were written or executed; no user testing was reported.

## 5. Implemented, calculated and simulated

- **Implemented:** interface, server tool loop, JSON/argument validation, repair/fallback handling, streamed activity, approvals, preferences and history. Live AI credentials are absent; labelled Offline rules handle decisions and matching.
- **Calculated by code:** quote, GST, advance, balance, optional profit, discounts, payment estimates, policy checks, stock/history lookup, memory search and calendar dates. AI performs none of these calculations.
- **Simulated:** buyer messaging, payments, fulfilment/delivery and browser-session scheduling. State resets on reload. Real messaging, payment processing and background scheduling are not integrated. Vercel deployment remains pending.

**Remaining TO FILL items:** other planning tool name; exact Codex model identifier; actual Media.net project path and prior integration details; live provider/model configuration and credentials. Credentials belong in private configuration, never this log.
