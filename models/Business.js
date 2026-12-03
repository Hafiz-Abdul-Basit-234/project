const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  businessType: { type: String, default: "General", trim: true },
  phone: { type: String, default: "", trim: true },
  email: { type: String, default: "", lowercase: true, trim: true },
  address: { type: String, default: "", trim: true },
  currency: { type: String, default: "PKR", uppercase: true },
  timezone: { type: String, default: "Asia/Karachi" },
  deliveryPolicy: { type: String, default: "" },
  returnPolicy: { type: String, default: "" },
  supportPolicy: { type: String, default: "" },
  settings: {
    allowLowStockAlerts: { type: Boolean, default: true },
    autoConfirmOrders: { type: Boolean, default: false }
  },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model("Business", schema);
