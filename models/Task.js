const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, default: "" },
  type: { type: String, enum: ["PROMISE","FOLLOW_UP","GENERAL","PAYMENT","DELIVERY"], default: "GENERAL", index: true },
  status: { type: String, enum: ["OPEN","IN_PROGRESS","DONE","CANCELLED"], default: "OPEN", index: true },
  priority: { type: String, enum: ["LOW","MEDIUM","HIGH","URGENT"], default: "MEDIUM" },
  dueAt: { type: Date, default: null, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
  lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
  source: { type: String, enum: ["MANUAL","AI","WORKFLOW"], default: "MANUAL" },
  completedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });
schema.index({ businessId:  1, status: 1, dueAt: 1 });
module.exports = mongoose.model("Task", schema);
