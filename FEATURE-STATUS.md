# Feature status and honest limitations

## Included in this archive
- Existing authentication, business profile, customers, products, categories, inventory, orders, inbox, notifications, analytics, Meta OAuth/webhook integration scaffolding and mock channels.
- CRM leads and lead conversion.
- Customer 360 profile, activity timeline and customer segments/comeback candidates.
- Promise/follow-up task records, including creating a promise from an inbox conversation.
- Business Health Radar, profit estimate, demand estimate and daily summary API.
- Predefined workflow rules and event runner.
- Voice transcript interpretation preview (not microphone capture or automatic execution).
- Quick replies, payment metadata, courier tracking metadata and invoice data records.
- Customer language prompt supports Urdu, Roman Urdu and English.

## Not included / requires a later integration
- Real Meta production onboarding, app review, approved templates and verified live message delivery.
- Automatic outbound COD confirmation and bulk broadcast sending.
- Courier provider API polling; this version stores courier/tracking details and links.
- Bank/payment-provider verification of screenshots; this version stores payment method, status, reference and HTTPS proof URL.
- PDF file rendering; invoice endpoint returns structured data for frontend PDF rendering.
- Browser microphone/speech recognition; frontend sends a transcript to `/api/assistant/interpret`.
- Automatic natural-language promise extraction from arbitrary chats; promises are recorded through tasks or `/api/inbox/:id/promises`.
- Staff/team accounts and granular team permissions; current account model remains owner + platform admin.
- Durable webhook queue/retries, observability, production deployment, backup/restore drills and live end-to-end tests.

## Validation performed for this archive
- `npm test`: 30/30 code-level tests passed.
- All JavaScript files passed `node --check`.
- Security scan found no `.env`, captured JWT, API key or saved Postman account credential in the output archive.
- Database-backed integration tests were not run because no database URI or user `.env` was provided. Real Meta and AI-provider calls were not tested.


## v1.4 AI Client Management additions
- Client Intelligence overview endpoint.
- Transparent customer engagement health scores.
- Prioritized next-action suggestions for customers, leads, orders and tasks.
- Lost-client recovery candidate list with suggested, unsent check-in copy.
- Repeat-customer and relationship expansion opportunity suggestions.
- Lead and order campaign/source metadata plus attribution aggregation.
- All new endpoints are authenticated and tenant-scoped through the existing business router.

These are decision-support features, not autonomous outreach. Recommendations require business review. Campaign attribution is based on recorded metadata and is not independently verified against advertising platforms.

- AI order flow now collects/validates customer name, phone and delivery address, shows a complete order summary, and accepts natural-language affirmative approval only in the final approval state.
