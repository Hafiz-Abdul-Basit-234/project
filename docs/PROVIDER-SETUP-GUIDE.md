# Provider setup: OpenAI + Meta (beginner checklist)

This guide tells you what values the backend needs. Do not paste real values into chat, screenshots, GitHub, or frontend source.

## A. AI provider — live AI replies

1. Open the OpenAI API Platform and sign in using an account that is allowed to manage API billing.
2. Create/select an API project and create a project API key.
3. Copy the key directly into your local backend `.env` as `OPENAI_API_KEY=...`.
4. Keep `OPENAI_MODEL=gpt-6.2-sol` only if that model is available in your API project. Otherwise use a model shown as available to your project.
5. Keep `AI_AUTO_REPLY=false` while testing. After private test conversations succeed, you may enable it.

The OpenAI API is billed separately from a ChatGPT plan. Set sensible usage limits and monitor API usage. Never put the key in React/Vite variables or browser code.

## B. Meta — one app owned by the platform

Create one Meta developer app for your SaaS. Use the same app credentials for the supported Instagram Login and WhatsApp setup if your app configuration allows both products.

Values for backend `.env`:

- `META_APP_ID`: App Dashboard > App Settings > Basic > App ID.
- `META_APP_SECRET`: App Dashboard > App Settings > Basic > App Secret. Backend only.
- `META_GRAPH_VERSION`: keep `v27.0` for the sample prepared with the current docs; review Meta's version lifecycle before public launch.
- `META_WEBHOOK_VERIFY_TOKEN`: create a long random string yourself. Put the same value in the Meta webhook callback verification form. Meta does not issue this value.
- `META_WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID`: Facebook Login for Business > Configurations. It is also needed by the future React connect button.
- `META_IG_REDIRECT_URI`: your exact backend callback URL, for local testing `http://localhost:4000/api/channels/instagram/callback`; for deployment use an HTTPS URL and register that exact URL in Meta.

### WhatsApp Cloud API

1. Add WhatsApp to the Meta app and configure the required Business Login/Embedded Signup settings.
2. Configure Embedded Signup v4. This project intentionally targets v4; earlier v2/v3 versions are deprecated as of 15 October 2026.
3. For onboarding other businesses at SaaS scale, complete Meta's Tech Provider/Solution Partner process, business/app requirements and App Review. An App ID and App Secret alone do not grant public customer onboarding access.
4. Configure the callback `https://YOUR_API_DOMAIN/webhooks/whatsapp` in Meta Webhooks. Subscribe to the WhatsApp `messages` field and other account events your feature set needs.
5. The future React button uses only the public App ID and Embedded Signup config ID. Meta returns a short-lived code plus the WABA and phone number IDs; the browser sends them to the protected backend route immediately.
6. Backend exchanges the code, verifies the phone number belongs to the WABA, subscribes the app to the WABA and stores the business token encrypted. Each business gets its own connection record.

Typical WhatsApp scopes to request for this setup are `whatsapp_business_management`, `whatsapp_business_messaging`, and `business_management`, subject to the actual Meta configuration and review requirements.

### Instagram Messaging

1. Add **Instagram API with Instagram Login** to the Meta app.
2. Configure its OAuth redirect URI to exactly match `META_IG_REDIRECT_URI`.
3. The project requests `instagram_business_basic` and `instagram_business_manage_messages`.
4. The connecting customer must use an Instagram Professional account (Business or Creator), not a personal consumer account.
5. In the dashboard, the signed-in owner calls `GET /api/channels/instagram/connect-url` and follows the returned URL. Meta redirects to the backend callback, which exchanges and encrypts that business's token.
6. In Meta App Dashboard > Webhooks, configure the Instagram object and subscribe to the `messages` event. Webhook setup is done in the App Dashboard; the API does not create that app-level subscription for you.

## C. Generate local secrets

Generate a 32-byte encryption key in PowerShell/Node and paste it into `.env` as `TOKEN_ENCRYPTION_KEY`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keep a secure backup. Losing or changing this key prevents the backend from decrypting already-stored Meta tokens. Do not re-use `JWT_SECRET` for token encryption.

Also set your existing `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. Rotate any database credential that has ever been exposed.

## D. Values that are created per business — not global `.env` keys

When a shop owner connects their own social asset, Meta returns/authorizes that business's IDs and access token. The backend stores these per-business:

- WhatsApp `waba_id` and `phone_number_id` plus the business access token.
- Instagram Professional account ID plus the business access token.

Do not ask business owners for social passwords or login OTPs. They must authorize through Meta's own connection screen. The backend encrypts the tokens before saving them.

## E. Local vs public launch

Localhost can be used for backend development, but Meta needs a publicly reachable HTTPS callback/webhook with a valid TLS certificate for real webhook delivery and public OAuth/onboarding. You will need to deploy the backend and configure the real domain before live end-to-end testing. Keep `AI_AUTO_REPLY=false` until the whole flow has been tested with your own approved test assets.

Account ownership, identity checks, age requirements, permissions, review and billing requirements must be followed. Have an adult account owner/guardian oversee API billing and provider account setup where required; do not bypass provider requirements.
