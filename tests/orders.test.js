const test = require("node:test");
const assert = require("node:assert/strict");
const { transitions, reservedStatuses } = require("../utils/orderRules");
test("order lifecycle accepts only expected transitions", () => {
  assert.deepEqual(transitions.PENDING, ["CONFIRMED", "CANCELLED"]);
  assert.equal(transitions.DELIVERED.includes("RETURNED"), true);
  assert.equal(transitions.CANCELLED.length, 0);
  assert.equal(transitions.PENDING.includes("SHIPPED"), false);
});
test("stock is reserved only for confirmed/fulfilled states", () => {
  assert.equal(reservedStatuses.has("PENDING"), false);
  assert.equal(reservedStatuses.has("CONFIRMED"), true);
  assert.equal(reservedStatuses.has("DELIVERED"), true);
  assert.equal(reservedStatuses.has("RETURNED"), false);
});
