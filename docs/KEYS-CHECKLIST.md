# API keys and IDs checklist

| Name | Where it comes from | Put in `.env`? | Purpose |
|---|---|---:|---|
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Google AI Studio/API project | Yes, optional | Primary live AI Agent and voice-command provider when configured |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | OpenAI API Platform project | Yes, optional | Alternative AI Agent and voice-command provider |
| `META_APP_ID` | Meta for Developers > App Dashboard | Yes | Facebook/Instagram login and WhatsApp app identity |
| `META_APP_SECRET` | Meta for Developers > App Settings > Basic | Yes, backend only | Server-side token exchange and webhook signature verification |
| `META_WHATSAPP_EMBEDDED_SIGNUP_CONFIG_ID` | Facebook Login for Business > Configurations | Yes | Used by frontend Facebook SDK to start WhatsApp Embedded Signup v4 |
| `META_WEBHOOK_VERIFY_TOKEN` | You create a long random string | Yes | Same value entered in Meta webhook config; not issued by Meta |
| `META_IG_REDIRECT_URI` | You choose callback URL and whitelist it in Meta | Yes | Instagram Login callback; must match exactly |
| `META_GRAPH_VERSION` | Meta Graph API docs | Yes | Current sample version is `v27.0` |
| `TOKEN_ENCRYPTION_KEY` | Generate locally using Node crypto | Yes | Encrypts each business's Meta access token in MongoDB |
| `MONGO_URI` | MongoDB Atlas | Yes | Database connection |
| `JWT_SECRET` | You generate privately | Yes | Your app's login sessions |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your platform admin setup | Yes | Creates the single platform ADMIN account |

## Important IDs that are NOT global keys
`waba_id`, `phone_number_id`, Instagram professional account ID and each business's access token are returned during each business owner's OAuth/Embedded Signup. The app stores those records per business. Do not ask customers to copy-paste secrets into a shared `.env`.

## Do not share
Do not paste any real key, app secret, MongoDB URI, access token, encryption key or password into chat, screenshots, GitHub or the frontend. Put values only in your local `.env` file. Keep `.env` excluded from Git. An adult account owner should oversee API billing and any provider account requirements; do not bypass a provider's age or identity rules.
