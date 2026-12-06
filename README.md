# AI Client Management OS Backend v1.4 — AI CRM + Client Autopilot + Business Operations

Multi-tenant Node.js / Express / Mongoose backend. It combines customer relationship management, sales operations, inventory, messaging and AI-assisted business insights.

## Modules

### AI Client Management OS additions (v1.4)
- Client Intelligence overview combining customer health, lead pipeline, conversations, tasks and orders.
- Client Health Scores: transparent operational engagement estimate based on purchase recency, repeat orders, recorded spend, contact recency and overdue tasks. It is not a credit or personal-risk score.
- AI Client Autopilot action queue: prioritized suggestions for stale leads, pending orders, overdue tasks and customer re-engagement. Suggestions do not send messages or mutate records automatically.
- Lost Client Recovery candidates with editable suggested check-in text; no automatic campaign sending.
- Growth opportunities based on repeat purchases and existing customer relationships; recommendations are not purchase-intent guarantees.
- Lead/order source and campaign fields for basic attribution reporting.
- Campaign attribution groups recorded lead and order source/campaign values; it cannot independently verify ad clicks or campaign tracking.

### Existing core
- Authentication and platform admin bootstrap
- Multi-tenant business profiles and settings
- Customers, categories and products
- Inventory movements and stock thresholds
- Orders with explicit lifecycle transitions and transactional stock reservation
- WhatsApp / Instagram connection scaffolding, webhooks and local mock channels
- Unified inbox, manual takeover and AI-assisted replies
- Notifications and basic analytics

### CRM and client management additions
- Lead pipeline: NEW, CONTACTED, QUALIFIED, PROPOSAL, WON, LOST
- Lead-to-customer conversion
- Customer 360 profile: customer details, orders, conversations, tasks, notes and activity timeline
- Customer segments: NEW, REPEAT, VIP, INACTIVE (thresholds documented in API response implementation)
- Comeback candidate list for customers with previous orders and no recent order
- Follow-up tasks and Promise Tracker tasks with due dates, priorities and completion state
- Customer notes and activity timeline\n- Customer memory is linked to inbound/outbound social messages

### Business Brain additions
- Business Health Radar: low stock, overdue tasks, stale leads, old pending orders and re-engagement signals
- Profit Intelligence: revenue, cost of goods, gross profit, recorded operating expenses and estimated net profit\n- Daily summary endpoint for sales, pending orders, low stock and overdue tasks
- Demand Predictor: simple historical sales-rate estimate, not a guarantee
- Workflow Builder: safe predefined triggers/actions; no arbitrary code execution
- Voice command interpretation endpoint: accepts a transcript from a client-side speech-to-text feature and returns an action preview. It never executes a command automatically.

## Requirements

- Node.js 20+ recommended
- MongoDB Atlas or another MongoDB replica set. Transactions require replica-set support.
- Optional Gemini or OpenAI API key for live AI features.
- Meta app credentials and approved access for real WhatsApp / Instagram integrations.

## Setup (Windows PowerShell)

1. In this folder:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Edit `.env` locally. Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Generate `TOKEN_ENCRYPTION_KEY` once:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
   Keep a secure backup. Changing/loss of this key makes stored social tokens unreadable.
4. Install and run:
   ```powershell
   npm install
   npm run dev
   ```
5. Run code-level tests:
   ```powershell
   npm test
   ```

Never commit `.env` or share database passwords, API keys, access tokens, JWT secrets, admin passwords or encryption keys. Only use your own provider accounts and comply with provider age, identity, permission and billing requirements.

## API conventions

- Base URL: `http://localhost:4000`
- Business routes require `Authorization: Bearer <JWT>` and are scoped to the signed-in business.
- All JSON responses use `{ success, data?, message? }`.
- Admin routes use the platform ADMIN role.
- Use a test MongoDB database when running Postman collections.

## Main API routes

### Authentication / account
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/users/profile`
- `GET/PATCH /api/business`

### Client Intelligence (v1.4)
- `GET /api/client-intelligence/overview`
- `GET /api/client-intelligence/health-scores`
- `GET /api/client-intelligence/next-actions`
- `GET /api/client-intelligence/lost-client-recovery?days=60`
- `GET /api/client-intelligence/opportunities`
- `GET /api/client-intelligence/attribution`

These endpoints are business-scoped and require the same bearer JWT as other business routes. They provide recommendations and reports only; they do not autonomously contact clients, alter prices, issue refunds or change order status.

Lead creation/update accepts optional `sourceDetail` and `campaign`. Dashboard order creation accepts optional `sourceDetail` and `campaign`. The attribution report only reflects these recorded values.

### Customers and CRM
- `GET/POST /api/customers`
- `GET/PATCH/DELETE /api/customers/:id`
- `GET /api/customers/:id/profile`
- `POST /api/customers/:id/notes`
- `GET /api/customers/segments`
- `GET /api/customers/comeback-candidates?days=30`
- `GET/POST /api/leads`
- `PATCH/DELETE /api/leads/:id`
- `POST /api/leads/:id/convert`

### Tasks / Promise Tracker
- `GET/POST /api/tasks`
- `PATCH /api/tasks/:id`
- Create a promise with `type: "PROMISE"`, a `title`, and `dueAt`.
- Task types: `PROMISE`, `FOLLOW_UP`, `GENERAL`, `PAYMENT`, `DELIVERY`.
- Task statuses: `OPEN`, `IN_PROGRESS`, `DONE`, `CANCELLED`.

### Products / inventory / orders
- `GET/POST /api/categories`
- `GET/POST /api/products`
- `GET/PATCH/DELETE /api/products/:id`
- `POST /api/inventory/:id/adjust`
- `GET /api/inventory/:id/history`
- `GET/POST /api/orders`
- `GET /api/orders/:id`
- `PATCH /api/orders/:id/status`\n- `PATCH /api/orders/:id/payment` (COD, bank transfer, JazzCash, Easypaisa, payment reference/proof URL)\n- `PATCH /api/orders/:id/shipping` (courier name, tracking number and tracking URL)\n- `POST /api/orders/:orderId/invoice` and `GET /api/invoices` (invoice data; frontend renders PDF)

### Profit Intelligence / Business Brain
- `GET /api/business-brain/health`
- `GET /api/business-brain/profit?days=30`
- `GET /api/business-brain/demand-forecast?days=30`\n- `GET /api/business-brain/daily-summary`
- `GET/POST /api/expenses`
- `DELETE /api/expenses/:id`
- `GET /api/analytics/summary`

Profit calculations use the stored cost-price snapshot for new order lines; older order lines without a snapshot fall back to the product's current cost price. Expense entries must be recorded for operating expenses. This is an operational estimate, not a replacement for accounting software or tax advice. Demand estimates use historical average sales and are not guaranteed forecasts.

### Quick replies\n- `GET/POST /api/quick-replies`\n- `PATCH/DELETE /api/quick-replies/:id`\n\nQuick replies are saved text snippets. Sending them still follows the channel messaging-window and provider rules.\n\n### Workflows
- `GET/POST /api/workflows`
- `PATCH/DELETE /api/workflows/:id`
- `GET /api/workflows/runs`

Supported triggers: `LEAD_CREATED`, `ORDER_CREATED`, `ORDER_CONFIRMED`, `ORDER_DELIVERED`, `LOW_STOCK`.

Supported actions: `CREATE_FOLLOW_UP`, `CREATE_PROMISE_TASK`, `CREATE_NOTIFICATION`.

Example:
```json
{
  "name": "Follow up after new lead",
  "trigger": "LEAD_CREATED",
  "action": "CREATE_FOLLOW_UP",
  "taskTitle": "Contact new lead",
  "delayMinutes": 60,
  "isActive": true
}
```
Workflows run on supported backend events. They do not send bulk messages or execute user-supplied code.

### Voice assistant / AI
- `POST /api/assistant/interpret` with `{ "transcript": "Show pending orders" }`
- The endpoint returns a preview. It does not mutate data or execute tasks.
- `POST /api/ai/reply` with `{ "conversationId": "...", "message": "..." }`

Client-side voice capture / speech-to-text is not included in this backend archive. Use a supported browser or mobile speech recognition feature and send its transcript to the interpretation endpoint.\n\nOrder payment fields and courier tracking fields are records only: the archive does not yet verify payment screenshots with a bank, or query courier APIs for live tracking. Invoice API returns structured invoice data; PDF rendering is expected in the frontend. Bulk broadcast delivery, automated COD outbound confirmations and staff/team permission management remain later integrations; real channel messaging needs approved templates/permissions.

### Inbox / messaging / channels
- `GET /api/inbox`
- `GET /api/inbox/:id/messages`
- `POST /api/inbox/:id/reply`
- `PATCH /api/inbox/:id/ai-mode`
- `GET /api/channels`
- `POST /api/channels/whatsapp/embedded-signup/exchange`
- `GET /api/channels/instagram/connect-url`
- `POST /api/channels/instagram/refresh`
- Webhooks: `GET/POST /webhooks/whatsapp`, `GET/POST /webhooks/instagram`

Local mock routes are available only outside production:
- `POST /api/channels/mock/whatsapp/connect`
- `POST /api/channels/mock/instagram/connect`
- `POST /api/channels/mock/:channel/messages`
- `POST /api/channels/mock/:channel/disconnect`

Mock messages are local database records only. They are never delivered to a real WhatsApp or Instagram user.

## AI Agent safety and limitations

- AI provider configuration is optional. Without a valid provider key and model, the backend uses a limited catalogue fallback for customer messages and the voice interpreter returns 503.
- The AI sees only the authenticated business's catalogue, policies and linked customer memory.
- Product identity, price, stock and quantity are validated by the server.
- AI-created orders remain drafts while the agent collects full name, phone number and complete delivery address. The agent then shows the complete summary and accepts a clear affirmative only in the `AWAITING_APPROVAL` state. `CANCEL` clears the draft.
- Human takeover disables AI for the conversation.
- `AI_AUTO_REPLY` defaults to false.
- The AI does not autonomously make refunds, promise delivery dates, change prices or send bulk campaigns.

## Meta integration requirements

Real WhatsApp and Instagram delivery depends on Meta's current app setup, product eligibility, business assets, permissions, review and access. Instagram Messaging requires an eligible Professional account. WhatsApp Embedded Signup has provider eligibility and configuration requirements. Configure platform credentials only in the backend `.env`; each business's access token is stored encrypted in MongoDB. Do not place provider secrets in frontend code.

The backend archive includes integration code, but this does not mean Meta has approved the app or that live delivery has been end-to-end verified. Validate with approved test assets after your Meta setup is complete.

## What this archive does not claim to complete
- Meta onboarding/app review, live WhatsApp/Instagram approval and delivery are provider-dependent and must be configured and verified with your own eligible Meta assets.
- AI provider responses require your own valid API key/model and are not verified by code-only tests.
- The current client autopilot produces prioritized recommendations; it does not autonomously send follow-ups or perform high-impact business actions.
- No external ad platform is connected for verified campaign attribution.
- Staff/team accounts and granular per-staff permissions remain outside this release.

## Production hardening still required

Before serving real customers, arrange an adult account owner for billing/provider requirements and complete a production security review. Add/verify a durable webhook queue, retry/dead-letter handling, structured audit logging, monitoring/alerts, backups and restore drills, rate limits per tenant, data retention/deletion workflows, privacy policy/terms, template messaging where allowed, token rotation alerts and live integration tests. Load-test concurrency and review financial calculations with a qualified accountant.
