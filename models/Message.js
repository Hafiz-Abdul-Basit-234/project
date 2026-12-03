const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
  direction: { type: String, enum: ["INBOUND", "OUTBOUND"], required: true },
  text: { type: String, default: "" },
  externalMessageId: { type: String, default: undefined },
  sentBy: { type: String, enum: ["CUSTOMER", "AI", "BUSINESS"], default: "CUSTOMER" },
  deliveryStatus: { type: String, enum: ["RECEIVED", "SENT", "FAILED"], default: "RECEIVED" }
}, { timestamps: true });
schema.index({ businessId: 1, externalMessageId: 1 }, { unique: true, partialFilterExpression: { externalMessageId: { $type: "string", $gt: "" } } });
module.exports = mongoose.model("Message", schema);
