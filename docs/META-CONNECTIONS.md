# Meta Integration Setup (current docs target: Graph API v27.0)

## Platform app values (you create one Meta app)
- `META_APP_ID`: your Meta App ID.
- `META_APP_SECRET`: your Meta App Secret. Backend only; never send to React.
- `META_GRAPH_VERSION=v27.0`: the Graph API version used by Meta's current examples when this package was prepared.
- `META_WEBHOOK_VERIFY_TOKEN`: a random string you create. Enter the same value in both webhook callback configurations.
- `META_WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID`: config ID from Facebook Login for Business > Configurations; the frontend Facebook SDK needs it.
- `META_IG_REDIRECT_URI`: exact Instagram OAuth callback URL; must match the Meta dashboard value.

## WhatsApp Cloud API — Embedded Signup v4
1. Register on Meta for Developers and create a Business app with the WhatsApp use case.
2. Configure WhatsApp Cloud API and Facebook Login for Business. Embedded Signup v4 requires a Solution Partner or Tech Provider setup for onboarding other businesses; follow Meta's Tech Provider process and App Review before offering public signup.
3. Create a Facebook Login for Business configuration using the WhatsApp Embedded Signup v4 flow. Request only required assets and permissions. Save its configuration ID to `META_WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID`.
4. Add your frontend domains to Allowed Domains and Valid OAuth Redirect URIs. Meta's current v4 implementation requires HTTPS, including domains used to host the flow.
5. The frontend loads `https://connect.facebook.net/en_US/sdk.js`, initializes `FB.init({ appId, version: 'v27.0' })`, then calls `FB.login(callback, { config_id, response_type: 'code', override_default_response_type: true, extras: { setup: {} } })`.
6. On successful completion, the Facebook JS response callback provides an exchangeable `code`. A separate `message` event supplies `waba_id` and `phone_number_id`. Send these three values immediately to authenticated `POST /api/channels/whatsapp/embedded-signup/exchange` with the user's Bearer JWT. The code has a short lifetime (Meta documents 30 seconds), so exchange it immediately.
7. Backend exchanges the code server-to-server, verifies the returned phone number belongs to the WABA, subscribes the app to that WABA, encrypts the token and associates it with the signed-in user's business.
8. Configure `https://YOUR_API_DOMAIN/webhooks/whatsapp`, use the same `META_WEBHOOK_VERIFY_TOKEN`, subscribe to the required WhatsApp webhook fields including `messages` and onboarding/account updates.
9. For a standard Cloud API phone-registration flow only when Meta requires it, call `POST /api/channels/whatsapp/register` with the business owner's chosen six-digit PIN. The PIN is never persisted. Do not call it for a coexistence flow unless Meta's flow instructs you to.

### WhatsApp permissions (request only what your chosen Meta configuration actually requires)
The typical SaaS onboarding requests include `whatsapp_business_management`, `whatsapp_business_messaging`, and `business_management`. Meta may require App Review/Advanced Access and Tech Provider onboarding before your customers can connect assets at scale.

## Instagram Messaging — Instagram Login flow
1. Add Instagram API with Instagram Login to the same Meta app (or use a separate app and matching credentials if your setup requires it).
2. Add the exact redirect URI from `META_IG_REDIRECT_URI` in the Instagram Login settings.
3. This project requests `instagram_business_basic` and `instagram_business_manage_messages` for Instagram Professional accounts (Business or Creator). Personal consumer accounts are not supported by this messaging integration.
4. The business owner, while logged into the dashboard, calls `GET /api/channels/instagram/connect-url`. Redirect them to the returned authorization URL; after permission, Meta redirects to `/api/channels/instagram/callback`.
5. Backend exchanges the code, gets the long-lived token, encrypts it and associates it with that authenticated business. `POST /api/channels/instagram/refresh` refreshes a still-valid token.
6. Configure `https://YOUR_API_DOMAIN/webhooks/instagram`, subscribe to messaging webhook fields such as `messages` in the Meta App Dashboard (Instagram webhook subscriptions are configured in the dashboard, not by the app API), and keep `META_WEBHOOK_VERIFY_TOKEN` identical.

## API endpoints already wired
- WhatsApp exchange: `POST /api/channels/whatsapp/embedded-signup/exchange`
- WhatsApp register (only when required): `POST /api/channels/whatsapp/register`
- Instagram connect URL: `GET /api/channels/instagram/connect-url`
- Instagram callback: `GET /api/channels/instagram/callback`
- Instagram token refresh: `POST /api/channels/instagram/refresh`
- Channel status: `GET /api/channels`
- Webhook verify/events: `GET/POST /webhooks/whatsapp` and `GET/POST /webhooks/instagram`
- Inbox manual reply: `POST /api/inbox/:conversationId/reply`

## Security and operating rules
- Never ask a shop owner for their Instagram or WhatsApp password or one-time login code.
- Never place `META_APP_SECRET`, OpenAI API keys, or customer access tokens in browser code or Git.
- Per-business channel tokens are encrypted at rest using AES-256-GCM with `TOKEN_ENCRYPTION_KEY`; back it up securely. If lost, old tokens cannot be decrypted.
- Use HTTPS for public webhooks and OAuth callbacks. Configure webhook signature verification by setting `META_APP_SECRET`; production refuses unsigned webhook deliveries.
- This MVP sends free-form text only when a customer message is within the standard 24-hour reply window. Outside the window, use a compliant approved template where the channel supports it; template sending is not implemented in this package.
- Public access requires the appropriate app review, permissions, account roles and partner/provider setup. A working developer test does not mean the app has production approval.
