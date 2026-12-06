# AI Client Management OS Backend v1.4 — Upgrade Notes

This archive is based on the supplied AI Business OS Backend v1.3.1 archive. Existing routes and modules were retained and extended.

## Added client-management capabilities
- Client Intelligence overview, customer engagement health scores, next-action suggestions, lost-client recovery candidates, relationship-growth opportunities and source/campaign attribution.
- Lead and order records now accept optional `sourceDetail` and `campaign` fields.
- Six new authenticated, business-scoped API endpoints are listed in `README.md`.

## Improved AI order conversation
- AI order drafts now collect customer full name, phone number and complete delivery address.
- Known customer details can be reused; missing details can be sent in one labeled message.
- The system displays a complete order summary and waits for a clear affirmative response while the draft is in `AWAITING_APPROVAL`.
- Natural affirmative phrases such as yes, okay, haan, ji and theek hai are supported only in that final approval state.
- Server-side validation still checks product availability and current prices, validates required customer details, reserves stock transactionally and then creates the confirmed order.
- A customer can cancel a pending draft with CANCEL.

## Existing modules retained
Authentication, tenant isolation, business settings, customers, leads, tasks, products, inventory, orders, expenses, invoices, analytics, notifications, inbox, Meta integration scaffolding, mock channels, AI replies, workflows, quick replies, customer memory, Business Brain and admin APIs.

## Install and run (Windows PowerShell)
```powershell
Copy-Item .env.example .env
# Fill your own MONGO_URI, JWT_SECRET, admin credentials and optional provider settings in .env
npm install
npm test
npm run dev
```

Do not replace your existing `.env` with `.env.example`. Keep your own secrets private. This archive does not include your `.env`.

## Validation
- JavaScript syntax check passed for all project `.js` files.
- `npm test`: 30/30 tests passed.
- Postman collection JSON validated and includes the six new Client Intelligence requests.
- No live MongoDB, Gemini/OpenAI, WhatsApp or Instagram provider calls were performed because credentials and a database were not supplied.

## Still provider/deployment dependent
Real Meta onboarding/app review and production delivery, live AI API quota/model access, external campaign verification, courier API polling, payment verification, team/staff permissions, durable webhook queues/retries, monitoring, backup/restore and production load testing are not completed by a code archive alone.
