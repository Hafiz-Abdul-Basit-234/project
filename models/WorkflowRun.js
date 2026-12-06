const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true, index: true },
  workflow: { type: mongoose.Schema.Types.ObjectId, ref: "Workflow", required: true },
  eventKey: { type: String, required: true },
  status: { type: String, enum: ["SUCCEEDED","FAILED"], required: true },
  resultId: { type: mongoose.Schema.Types.ObjectId, default: null },
  error: { type: String, default: "" }
}, { timestamps: true });
schema.index({ workflow: 1, eventKey: 1 }, { unique: true });
module.exports = mongoose.model("WorkflowRun", schema);
