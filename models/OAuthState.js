const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  stateHash: { type: String, required: true, unique: true },
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
  provider: { type: String, enum: ["INSTAGRAM"], required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { timestamps: true });
module.exports = mongoose.model("OAuthState", schema);
