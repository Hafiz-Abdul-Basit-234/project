# AI Business OS — Agent Workflow

## What the agent is
The agent is an application feature built by combining the OpenAI Responses API with your backend's approved business data and controlled server functions. It is not a separate Meta bot and it does not receive database credentials or Meta app secrets.

## Message flow
1. A customer starts a conversation by messaging the connected WhatsApp or Instagram Professional account.
2. Meta sends a webhook to `/webhooks/whatsapp` or `/webhooks/instagram`.
3. The backend verifies `X-Hub-Signature-256`, finds the channel connection, and saves the inbound message and conversation under that business ID.
4. If `AI_AUTO_REPLY=true` and that conversation is not in human-takeover mode, the agent loads that business's products, prices, stock and saved business policies.
5. The OpenAI Responses API returns a constrained JSON decision: `REPLY` or `ADD_TO_CART`. The server validates every product ID and quantity against MongoDB; the model cannot write to the database.
6. For an order intent, the server saves a draft and sends its line items and total to the customer. No order exists yet.
7. The customer must reply exactly `CONFIRM` (or an explicitly supported confirmation phrase). Only then does the server re-check current product price and stock, create the order, reserve stock, write stock movements and notify the owner in one MongoDB transaction.
8. `CANCEL` removes the draft. An ambiguous `yes` or `ok` never places the order.
9. A business owner can take over from Inbox; `PATCH /api/inbox/:id/ai-mode` with `{ "aiEnabled": false }` turns AI off for that conversation. Re-enable with `true`.

## Agent safety rules
- The model sees only the authenticated business's catalogue and policies.
- Product prices and stock always come from the database, not model memory.
- Model output is treated as untrusted and validated server-side.
- No order is created without a pending draft and explicit confirmation.
- Manual replies disable AI for that conversation until the owner re-enables it.
- Automated messaging is disclosed to customers.
- The AI auto-reply setting defaults to `false`; test it before enabling.
