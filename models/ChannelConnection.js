const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  channel: { type: String, enum: ["WHATSAPP", "INSTAGRAM"], required: true },
  provider: { type: String, enum: ["META", "MOCK"], default: "META" },
  accountId: { type: String, default: "" },
  wabaId: { type: String, default: "" },
  phoneNumberId: { type: String, default: "" },
  instagramAccountId: { type: String, default: "" },
  pageId: { type: String, default: "" },
  apiHost: { type: String, enum: ["graph.facebook.com", "graph.instagram.com"], default: "graph.facebook.com" },
  connected: { type: Boolean, default: false },
  accessTokenEncrypted: { type: String, select: false, default: "" },
  tokenExpiresAt: { type: Date, default: null },
  connectedAt: { type: Date, default: null },
  lastError: { type: String, default: "" }
}, { timestamps: true });
schema.index({ businessId: 1, channel: 1 }, { unique: true });
module.exports = mongoose.model("ChannelConnection", schema);
