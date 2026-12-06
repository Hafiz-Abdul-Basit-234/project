# AI Business OS — Agent Workflow

## What the agent is
The agent is an application feature built by combining the configured Gemini or OpenAI API with your backend's approved business data and controlled server functions. It is not a separate Meta bot and it does not receive database credentials or Meta app secrets.

## Message flow
1. A customer starts a conversation by messaging the connected WhatsApp or Instagram Professional account.
2. Meta sends a webhook to `/webhooks/whatsapp` or `/webhooks/instagram`.
3. The backend verifies `X-Hub-Signature-256`, finds the channel connection, and saves the inbound message and conversation under that business ID.
4. If `AI_AUTO_REPLY=true` and that conversation is not in human-takeover mode, the agent loads that business's products, prices, stock and saved business policies.
5. The OpenAI Responses API returns a constrained JSON decision: `REPLY` or `ADD_TO_CART`. The server validates every product ID and quantity against MongoDB; the model cannot write to the database.
6. For an order intent, the server saves a draft and collects the customer's full name, phone number and complete delivery address. Known, saved customer details may be reused, and the customer can provide missing fields in one message. No order exists yet.
7. Once details are complete, the agent sends a full order summary. A clear affirmative such as `yes`, `okay`, `haan`, `ji` or `theek hai` is accepted only while that exact draft is in the `AWAITING_APPROVAL` stage. A correction or ambiguous sentence is not approval.
8. On approval, the server re-checks current product price and stock, validates required customer details, creates the order, reserves stock, writes stock movements and notifies the owner in one MongoDB transaction.
9. `CANCEL` removes the draft. The customer does not need to type the literal word CONFIRM.
9. A business owner can take over from Inbox; `PATCH /api/inbox/:id/ai-mode` with `{ "aiEnabled": false }` turns AI off for that conversation. Re-enable with `true`.

## Agent safety rules
- The model sees only the authenticated business's catalogue and policies.
- Product prices and stock always come from the database, not model memory.
- Model output is treated as untrusted and validated server-side.
- No order is created without a pending draft, complete customer details and explicit final approval.
- Manual replies disable AI for that conversation until the owner re-enables it.
- Automated messaging is disclosed to customers.
- The AI auto-reply setting defaults to `false`; test it before enabling.
