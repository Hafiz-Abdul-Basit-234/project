const test = require("node:test");
const assert = require("node:assert/strict");
const { explicitConfirmation, explicitCancel } = require("../utils/agentRules");
test("agent only treats explicit confirmation phrases as confirmation", () => {
  assert.equal(explicitConfirmation("CONFIRM"), true);
  assert.equal(explicitConfirmation("haan confirm"), true);
  assert.equal(explicitConfirmation("yes"), false);
  assert.equal(explicitConfirmation("ok"), false);
});
test("agent can explicitly cancel a pending draft", () => {
  assert.equal(explicitCancel("CANCEL"), true);
  assert.equal(explicitCancel("cancel draft"), true);
  assert.equal(explicitCancel("no thanks"), false);
});
