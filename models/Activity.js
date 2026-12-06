const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null, index: true },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
  type: { type: String, enum: ["NOTE","MESSAGE","CALL","EMAIL","ORDER","STATUS_CHANGE","PROMISE","FOLLOW_UP","SYSTEM"], default: "NOTE" },
  title: { type: String, required: true, maxlength: 160 },
  description: { type: String, default: "" },
  occurredAt: { type: Date, default: Date.now },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });
schema.index({ businessId: 1, customer: 1, occurredAt: -1 });
module.exports = mongoose.model("Activity", schema);
