# Backend feature map — AI Business OS v1.3.1

This document separates implemented backend functionality from provider-dependent or frontend-dependent work. Do not treat a route/model existing as proof of live third-party integration.

## Implemented backend modules

| Area | Backend implementation |
|---|---|
| Authentication | Signup/login, JWT protection, platform admin bootstrap |
| Tenant isolation | Business-scoped queries and role checks on protected routes |
| Business profile | Business profile/settings endpoints |
| CRM customers | Customer CRUD, notes, customer profile, customer segments |
| Leads | Lead CRUD, pipeline status, lead-to-customer conversion |
| Customer 360 | Customer profile joins orders, conversations, tasks and activity history |
| Customer memory | Customer-linked message/activity memory |
| Tasks / Promise Tracker | Create/list/update tasks; promise tasks can be created from inbox conversations |
| Products | Product/category CRUD |
| Inventory | Stock adjustment and stock movement history |
| Orders | Create/list/get, lifecycle transitions, payment metadata, shipping metadata |
| AI messaging | AI-assisted reply, customer detail collection, order summary, natural-language final approval/cancel, human takeover |
| Channels | Meta OAuth/embedded-signup and webhook integration scaffolding; local mock channels |
| Inbox | Conversation list/history, manual reply, AI mode, promise task creation |
| Business Brain | Health signals, profit estimate, demand estimate, daily summary |
| Expenses | Expense create/list/delete |
| Workflows | Predefined safe triggers/actions and workflow run records |
| Quick replies | Saved response snippets |
| Invoices | Invoice data records generated from orders |
| Admin | Platform admin endpoints for platform-level management |
| Notifications / analytics | Notifications and business analytics summary |
| Client Intelligence | Client health score, prioritized next actions, lost-client recovery candidates, growth opportunity suggestions and source/campaign attribution |
| Voice assistant backend | Transcript interpretation preview; no microphone capture |

## v1.4 client intelligence routes
- `GET /api/client-intelligence/overview`
- `GET /api/client-intelligence/health-scores`
- `GET /api/client-intelligence/next-actions`
- `GET /api/client-intelligence/lost-client-recovery?days=60`
- `GET /api/client-intelligence/opportunities`
- `GET /api/client-intelligence/attribution`

The health score is an operational engagement estimate only. Next actions and recovery messages are suggestions; no outreach is sent automatically. Source/campaign attribution depends on the metadata entered by the business.

## Important boundaries

- Real WhatsApp/Instagram messaging requires valid Meta app configuration, approved permissions/assets, eligible business accounts and provider-side setup. The included code is not proof of app approval or live delivery.
- AI provider calls require a valid API key, available quota and supported model configuration.
- Promise tasks can be created from inbox conversations, but arbitrary chat messages are not yet automatically mined for commitments.
- Voice support accepts text transcripts; microphone capture and speech-to-text belong to the client application.
- Payment fields record payment metadata. They do not independently verify bank or wallet payments.
- Shipping fields record courier/tracking metadata. They do not poll courier systems for live tracking.
- Invoice endpoints return structured invoice data; a client or separate PDF renderer must generate a downloadable PDF.
- Demand forecast is a simple historical sales-rate estimate, not a machine-learning guarantee.
- Profit output is an operational estimate based on available order cost snapshots and recorded expenses; incomplete historical cost data can affect accuracy.
- Workflow engine supports the documented predefined actions only; it does not execute arbitrary user code.
- Staff/team member accounts and granular per-staff permissions are not implemented in this release.
- Bulk broadcasts and automatic COD template campaigns are not implemented in this release.
- A production deployment still needs durable webhook queues/retries, monitoring, backup/restore drills, rate-limit review, privacy/data-retention processes and live end-to-end testing.

## Validation performed on this archive

- `npm test`: 30 tests passed.
- `node --check` on every JavaScript file: passed.
- No `.env` file is included. `.env.example` contains placeholders only.
- Postman collection contains no saved login credentials or captured JWTs.
- No live MongoDB, Meta, courier or payment-provider integration test was performed as no user credentials were supplied.
