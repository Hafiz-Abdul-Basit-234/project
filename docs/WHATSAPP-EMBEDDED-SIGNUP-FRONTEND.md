# WhatsApp Embedded Signup v4 — frontend handoff

The current backend route expects the OAuth `code`, `wabaId`, and `phoneNumberId`. Meta returns these through two browser events: `FB.login` callback contains the one-time code; the `message` event named `WA_EMBEDDED_SIGNUP` contains the asset IDs. Send the values to the authenticated backend immediately; Meta documents that the code expires after 30 seconds.

Illustrative browser flow (adapt into the future React integration page):

```js
// Initialize Facebook SDK after it loads:
FB.init({ appId: import.meta.env.VITE_META_APP_ID, version: "v27.0" });

let signupAssets = null;
window.addEventListener("message", (event) => {
  if (!event.origin.endsWith("facebook.com")) return;
  try {
    const payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
    if (payload.type === "WA_EMBEDDED_SIGNUP" && payload.event === "FINISH") {
      signupAssets = payload.data;
    }
  } catch {
    // Ignore unrelated SDK messages.
  }
});

function launchWhatsAppSignup(token) {
  FB.login(async (response) => {
    const code = response.authResponse?.code;
    const wabaId = signupAssets?.waba_id;
    const phoneNumberId = signupAssets?.phone_number_id;
    if (!code || !wabaId || !phoneNumberId) {
      throw new Error("WhatsApp signup did not return all required values.");
    }
    const result = await fetch("http://localhost:4000/api/channels/whatsapp/embedded-signup/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code, wabaId, phoneNumberId })
    });
    if (!result.ok) throw new Error("WhatsApp connection failed. Check the backend response.");
  }, {
    config_id: import.meta.env.VITE_META_WHATSAPP_CONFIG_ID,
    response_type: "code",
    override_default_response_type: true,
    extras: { setup: {} }
  });
}
```

Never log the code or access token. In production, use your HTTPS API URL instead of localhost. Browser variables may contain the public App ID and config ID only; never put `META_APP_SECRET` in a `VITE_` variable.
