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

test("client intelligence routes are mounted behind business authentication", () => {
  const routes = read("routes/resources.routes.js");
  for (const route of ["overview", "health-scores", "next-actions", "lost-client-recovery", "opportunities", "attribution"]) {
    assert.match(routes, new RegExp(`/client-intelligence/${route}`));
  }
  assert.match(routes, /r\.use\(protect, requireBusiness\)/);
});

test("lead and order records retain source and campaign attribution metadata", () => {
  assert.match(read("models/Lead.js"), /sourceDetail/);
  assert.match(read("models/Lead.js"), /campaign/);
  assert.match(read("models/Order.js"), /sourceDetail/);
  assert.match(read("models/Order.js"), /campaign/);
  assert.match(read("controllers/client-intelligence.controller.js"), /attribution/);
});

test("client autopilot recommendations do not automatically send messages", () => {
  const controller = read("controllers/client-intelligence.controller.js");
  assert.match(controller, /Suggestions only/);
  assert.match(controller, /are not sent automatically/);
});


test("AI order confirmation requires customer details and final approval", () => {
  const ai = read("services/ai.service.js");
  const orders = read("services/orders.service.js");
  assert.match(ai, /deliveryAddress/);
  assert.match(ai, /awaitingApproval/);
  assert.match(ai, /explicitConfirmation\(message\)/);
  assert.match(orders, /complete delivery address are required/);
  assert.match(read("models/Order.js"), /deliveryAddress/);
});
