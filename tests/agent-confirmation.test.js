const test = require("node:test");
const assert = require("node:assert/strict");
const { explicitConfirmation, explicitCancel } = require("../utils/agentRules");
test("agent recognizes clear natural-language approval only in the pending-order state", () => {
  for (const phrase of ["CONFIRM", "yes", "okay", "haan", "ji", "theek hai", "bilkul", "order place kar dein"]) assert.equal(explicitConfirmation(phrase), true, phrase);
  for (const phrase of ["yes but change address", "maybe", "how much?", "not yet", "I am interested"]) assert.equal(explicitConfirmation(phrase), false, phrase);
});
test("agent can explicitly cancel a pending draft", () => {
  assert.equal(explicitCancel("CANCEL"), true);
  assert.equal(explicitCancel("cancel draft"), true);
  assert.equal(explicitCancel("no thanks"), false);
});

test("labeled order details can be extracted without an AI provider", () => {
  const { extractLabeledDetails, missingDetails } = require("../utils/orderDetails");
  const details = extractLabeledDetails("Name: Abdul Basit | Phone: +923001234567 | Address: House 12, Gulshan, Karachi");
  assert.equal(details.customerName, "Abdul Basit");
  assert.equal(details.customerPhone, "+923001234567");
  assert.equal(details.deliveryAddress, "House 12, Gulshan, Karachi");
  assert.deepEqual(missingDetails(details), []);
});
