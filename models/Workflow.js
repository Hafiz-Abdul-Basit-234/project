const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: "" },
  trigger: { type: String, enum: ["LEAD_CREATED","ORDER_CREATED","ORDER_CONFIRMED","ORDER_DELIVERED","LOW_STOCK"], required: true },
  action: { type: String, enum: ["CREATE_FOLLOW_UP","CREATE_PROMISE_TASK","CREATE_NOTIFICATION"], required: true },
  taskTitle: { type: String, default: "" },
  delayMinutes: { type: Number, min: 0, max: 525600, default: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
schema.index({ businessId: 1, trigger: 1, isActive: 1 });
module.exports = mongoose.model("Workflow", schema);
