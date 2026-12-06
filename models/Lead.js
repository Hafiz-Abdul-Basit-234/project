const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, trim: true, default: "" },
  email: { type: String, lowercase: true, trim: true, default: "" },
  company: { type: String, trim: true, default: "" },
  source: { type: String, enum: ["WHATSAPP","INSTAGRAM","WEBSITE","REFERRAL","WALK_IN","MANUAL","OTHER"], default: "MANUAL" },
  sourceDetail: { type: String, trim: true, default: "", maxlength: 160 },
  campaign: { type: String, trim: true, default: "", maxlength: 160 },
  status: { type: String, enum: ["NEW","CONTACTED","QUALIFIED","PROPOSAL","WON","LOST"], default: "NEW", index: true },
  estimatedValue: { type: Number, min: 0, default: 0 },
  notes: { type: String, default: "" },
  nextFollowUpAt: { type: Date, default: null },
  convertedCustomer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
  lastContactAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ businessId: 1, status: 1, createdAt: -1 });
module.exports = mongoose.model("Lead", schema);
