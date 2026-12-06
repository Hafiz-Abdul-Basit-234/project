const mongoose = require("mongoose");
const pendingItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  costPrice: { type: Number, min: 0, default: 0 }
}, { _id: false });
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  channel: { type: String, enum: ["WHATSAPP", "INSTAGRAM"], required: true },
  externalUserId: { type: String, required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
  customerName: { type: String, default: "" },
  customerPhone: { type: String, default: "" },
  lastMessage: { type: String, default: "" },
  lastInboundAt: { type: Date, default: null },
  status: { type: String, enum: ["OPEN", "CLOSED"], default: "OPEN" },
  aiEnabled: { type: Boolean, default: true },
  humanTakeover: { type: Boolean, default: false },
  pendingOrder: {
    items: { type: [pendingItemSchema], default: [] },
    total: { type: Number, default: 0 },
    createdAt: { type: Date, default: null },
    stage: { type: String, enum: ["COLLECTING_DETAILS", "AWAITING_APPROVAL"], default: "COLLECTING_DETAILS" },
    customerName: { type: String, default: "", maxlength: 120 },
    customerPhone: { type: String, default: "", maxlength: 40 },
    deliveryAddress: { type: String, default: "", maxlength: 500 }
  }
}, { timestamps: true });
schema.index({ businessId: 1, channel: 1, externalUserId: 1 }, { unique: true });
module.exports = mongoose.model("Conversation", schema);
