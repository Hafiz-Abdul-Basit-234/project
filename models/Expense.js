const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, enum: ["COURIER","PACKAGING","MARKETING","SALARY","RENT","UTILITIES","PAYMENT_FEE","REFUND","OTHER"], default: "OTHER" },
  amount: { type: Number, required: true, min: 0 },
  incurredAt: { type: Date, default: Date.now, index: true },
  notes: { type: String, default: "" },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null }
}, { timestamps: true });
schema.index({ businessId: 1, incurredAt: -1 });
module.exports = mongoose.model("Expense", schema);
