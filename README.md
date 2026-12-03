# AI Business OS Backend — v1.2

Multi-tenant Node.js/Express/Mongoose backend for the 13 approved modules: Authentication, Business, CRM, Products/Categories, Inventory, Orders, AI Agent, WhatsApp, Instagram, Unified Inbox, Analytics, Notifications and Admin Panel.

## Setup (Windows PowerShell)
1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (12+ characters).
3. Generate the token encryption key once:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
   Put it in `TOKEN_ENCRYPTION_KEY`. Keep a secure backup; changing/loss of the key makes old social tokens unreadable.
4. Install and run:
   ```powershell
   npm install
   npm run dev
   ```
5. Run code-level tests in another PowerShell window:
   ```powershell
   npm test
   ```

MongoDB multi-document transactions require a replica set, such as MongoDB Atlas. A standalone local MongoDB server is not sufficient for transaction tests.

## Local mock channel testing (no Meta credentials required)
Use these authenticated endpoints only in development (`NODE_ENV=development`):
- `POST /api/channels/mock/whatsapp/connect`
- `POST /api/channels/mock/instagram/connect`
- `POST /api/channels/mock/:channel/messages` with `{ "externalUserId": "test-customer-1", "text": "What products do you have?", "customerName": "Test Customer" }`
- `POST /api/channels/mock/:channel/disconnect`
- Human reply: `POST /api/inbox/:conversationId/reply` with `{ "text": "A team member is helping you." }`

Mock messages are stored locally and are never delivered to a real WhatsApp or Instagram user. Mock endpoints deliberately return 403 when `NODE_ENV=production`.

## AI Agent
Set `OPENAI_API_KEY` and `OPENAI_MODEL` in `.env`. Sample default model: `gpt-6.2-sol`; use a model available to your API project. Keep the key server-side. API usage is billed separately from ChatGPT subscription usage. Start with `AI_AUTO_REPLY=false`; test a private conversation and only then set it to `true`.

Agent flow: inbound webhook -> save conversation -> load this business's products/prices/stock/policies -> call OpenAI Responses API -> validate model output in backend -> store a draft -> ask customer to reply exactly `CONFIRM` or `CANCEL` -> transactionally create order and reserve stock only on confirmation. Human takeover disables the agent for that conversation. See `docs/AGENT-FLOW.md`.

Private agent endpoint (requires Bearer JWT): `POST /api/ai/reply` with `{ "conversationId": "...", "message": "..." }`.

## Meta integrations
Configure the platform app credentials in `.env`; each business owner connects their own assets through Meta login/onboarding. Never place shop owners' tokens in the global `.env`.

- WhatsApp Embedded Signup v4 exchange: `POST /api/channels/whatsapp/embedded-signup/exchange` with `{ "code", "wabaId", "phoneNumberId" }`.
- Instagram connect URL: `GET /api/channels/instagram/connect-url`; callback is `GET /api/channels/instagram/callback`; refresh: `POST /api/channels/instagram/refresh`.
- Status: `GET /api/channels`.
- Webhooks: `GET/POST /webhooks/whatsapp` and `GET/POST /webhooks/instagram`.
- Inbox manual reply: `POST /api/inbox/:conversationId/reply` with `{ "text": "..." }`.

Read `docs/PROVIDER-SETUP-GUIDE.md`, `docs/KEYS-CHECKLIST.md`, `docs/META-CONNECTIONS.md`, and `docs/WHATSAPP-EMBEDDED-SIGNUP-FRONTEND.md` before connecting the provider apps.

Meta's public WhatsApp Embedded Signup v4 onboarding is aimed at solution partners/tech providers and requires provider setup, HTTPS, correct scopes and Meta review/permissions. Instagram Messaging is for Professional accounts. Test-mode success does not mean production access has been approved.

## API endpoints
All business endpoints require `Authorization: Bearer <JWT>`.
- Auth: `POST /api/auth/signup`, `POST /api/auth/login`
- Profile: `GET /api/users/profile`
- Business: `GET/PATCH /api/business`
- CRM: `/api/customers` (GET, POST, GET/PATCH/DELETE `/:id`)
- Categories: `/api/categories` (same CRUD)
- Products: `/api/products` (same CRUD; adjust stock via Inventory API)
- Inventory: `POST /api/inventory/:id/adjust`, `GET /api/inventory/:id/history`
- Orders: `GET/POST /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status`
- AI: `POST /api/ai/reply`
- Channels: `GET /api/channels` plus onboarding routes above
- Inbox: `GET /api/inbox`, `GET /api/inbox/:id/messages`, `POST /api/inbox/:id/reply`, `PATCH /api/inbox/:id/ai-mode`
- Analytics: `GET /api/analytics/summary`
- Notifications: `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- Admin only: `GET /api/admin/businesses`, `PATCH /api/admin/businesses/:id/status`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`

## Order / stock rules
Orders start as `PENDING`. Valid transitions are `PENDING -> CONFIRMED/CANCELLED`, `CONFIRMED -> PROCESSING/CANCELLED`, `PROCESSING -> SHIPPED/CANCELLED`, `SHIPPED -> DELIVERED`, `DELIVERED -> RETURNED`. Confirmation reserves stock; cancellation before shipping and return after delivery release stock. Multi-document writes run inside MongoDB transactions. Initial product stock is recorded as an opening movement; later stock changes use the Inventory API.

## Messaging limits and production requirements
The code blocks free-form channel replies if there has not been an inbound customer message within the standard 24-hour reply window. It does not yet implement approved WhatsApp template sends or Instagram's special Human Agent/extended ad windows. Follow Meta's current messaging rules and only send when the channel permits it.

This is an integration-ready backend MVP, not a guarantee of live provider approval or a claim that every deployment environment has been end-to-end verified. Real Meta calls require your app IDs/secrets, business-specific onboarding, correct scopes, access tokens, HTTPS webhooks, App Review/Advanced Access and successful live tests. For full production operation, add a durable webhook queue, retry strategy, audit logs, monitoring, token rotation/reconnection alerts, and integration tests using your approved Meta test accounts.

## Postman smoke-test collection
Import `postman/AI-Business-OS-v1.2.postman_collection.json` into Postman. Set the Admin email/password and webhook verify token variables before running. The collection creates a test user and sample business data; use a test MongoDB database. The AI request requires a conversation created by a real Meta test webhook.


## Local mock WhatsApp / Instagram testing (no Meta credentials)

Mock channels are available only when `NODE_ENV=development` (or another non-production value).
They create local conversations and AI replies in MongoDB. They do **not** send real WhatsApp or
Instagram messages.

1. Start the API and log in as a business owner.
2. Send `POST /api/channels/mock/whatsapp/connect` with the owner's Bearer token.
3. Send `POST /api/channels/mock/instagram/connect` with the owner's Bearer token.
4. Simulate a customer message:
   `POST /api/channels/mock/whatsapp/messages`
   JSON body: `{"externalUserId":"923001234567","customerName":"Test Customer","customerPhone":"923001234567","text":"What products do you have?"}`
5. Use the same endpoint with `instagram` to simulate Instagram DMs.
6. View conversations with `GET /api/inbox` and messages with `GET /api/inbox/:id/messages`.
7. Human replies through `POST /api/inbox/:id/reply` are stored as mock outbound messages while the mock channel is connected.

The mock routes are authenticated, scoped to the signed-in business, and disabled in production.
For real Meta connections, configure the Meta variables later and complete Meta's own app setup,
permissions, webhook subscription, and business/account eligibility requirements.

## Environment template

Copy `.env.example` to `.env` and fill only the values you own. Never commit `.env`.
Do not paste database passwords, JWT secrets, API keys, or encryption keys into chat.
