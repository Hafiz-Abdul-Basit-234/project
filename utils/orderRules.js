const transitions = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: []
};
const reservedStatuses = new Set(["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"]);
module.exports = { transitions, reservedStatuses };
