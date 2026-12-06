const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");

test("mock channel routes are protected by business authentication", () => {
  const routes = read("routes/resources.routes.js");
  assert.match(routes, /r\.use\(protect, requireBusiness\)/);
  assert.match(routes, /mockChannels\.connect/);
  assert.match(routes, /mockChannels\.disconnect/);
  assert.match(routes, /mockChannels\.receive/);
  assert.match(routes, /controllers\/mock-channels\.controller/);
});

test("mock simulator cannot be used in production", () => {
  assert.match(read("controllers/mock-channels.controller.js"), /process\.env\.NODE_ENV === "production"/);
});

test("mock channel inbound messages are explicitly identified as local-only", () => {
  const controller = read("controllers/mock-channels.controller.js");
  assert.match(controller, /provider: "MOCK"/);
  assert.match(controller, /no real message was sent/i);
  assert.match(read("services/meta.service.js"), /provider: "MOCK"/);
});

test("AI requires an explicitly configured API key and model", () => {
  assert.match(read("services/ai.service.js"), /process\.env\.GEMINI_API_KEY && process\.env\.GEMINI_MODEL/);
  assert.match(read("services/ai.service.js"), /process\.env\.OPENAI_API_KEY && process\.env\.OPENAI_MODEL/);
  assert.doesNotMatch(read("services/ai.service.js"), /gpt-6\.2-sol/);
});

test("AI rejects partial drafts if any requested product or quantity is invalid", () => {
  assert.match(read("services/ai.service.js"), /if \(invalidItem\)/);
});

test("manual inbox replies route through the channel provider abstraction", () => {
  assert.match(read("controllers/inbox.controller.js"), /sendChannelText/);
  assert.match(read("services/meta.service.js"), /provider: "MOCK"/);
});
