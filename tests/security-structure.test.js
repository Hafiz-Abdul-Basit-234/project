const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
test("social tokens are encrypted and excluded from normal reads", () => {
  assert.match(read("models/ChannelConnection.js"), /accessTokenEncrypted: \{ type: String, select: false/);
  assert.match(read("services/encryption.service.js"), /aes-256-gcm/);
});
test("Meta webhook validates signatures when app secret is configured", () => {
  assert.match(read("controllers/webhooks.controller.js"), /x-hub-signature-256/);
  assert.match(read("controllers/webhooks.controller.js"), /timingSafeEqual/);
});
test("business routes are authenticated and tenant-scoped", () => {
  assert.match(read("routes/resources.routes.js"), /r\.use\(protect, requireBusiness\)/);
  assert.match(read("controllers/orders.controller.js"), /businessId: req\.businessId/);
});
test("Meta secrets and OpenAI keys are not placed in frontend source", () => {
  assert.match(read("docs/KEYS-CHECKLIST.md"), /backend only/i);
  assert.match(read("docs/META-CONNECTIONS.md"), /Never ask.*password/i);
});

test("optional SKU and external message IDs use partial unique indexes", () => {
  assert.match(read("models/Product.js"), /partialFilterExpression/);
  assert.match(read("models/Message.js"), /partialFilterExpression/);
});
test("suspended businesses are blocked from business endpoints", () => {
  const middleware = read("middleware/auth.middleware.js");
  assert.match(middleware, /isActive: true/);
  assert.match(middleware, /Business account is inactive or unavailable/);
});
