const mongoose = require("mongoose");
const Product = require("../models/Product");
const Movement = require("../models/StockMovement");
const httpError = require("../utils/httpError");
const { runWorkflows } = require("../services/workflow.service");

exports.adjust = async (req, res) => {
  const { type, quantity, note } = req.body;
  if (!["IN", "OUT", "ADJUSTMENT"].includes(type) || !Number.isInteger(quantity) || quantity < 0 || (type !== "ADJUSTMENT" && quantity < 1)) {
    return res.status(400).json({ success: false, message: "Use IN/OUT with a positive integer quantity, or ADJUSTMENT with the new stock total (zero allowed)." });
  }
  const session = await mongoose.startSession();
  let resultData;
  try {
    await session.withTransaction(async () => {
      const product = await Product.findOne({ _id: req.params.id, businessId: req.businessId }).session(session);
      if (!product) throw httpError(404, "Product not found");
      let delta;
      if (type === "IN") delta = quantity;
      else if (type === "OUT") delta = -quantity;
      else delta = quantity - product.stock;
      if (product.stock + delta < 0) throw httpError(409, "Insufficient stock");
      if (delta !== 0) {
        const filter = { _id: product._id, businessId: req.businessId };
        if (delta < 0) filter.stock = { $gte: Math.abs(delta) };
        const updated = await Product.findOneAndUpdate(filter, { $inc: { stock: delta } }, { new: true, session });
        if (!updated) throw httpError(409, "Stock changed during update. Retry the request.");
        const [movement] = await Movement.create([{
          businessId: req.businessId, product: product._id,
          type: type === "ADJUSTMENT" ? "ADJUSTMENT" : type,
          quantity: Math.abs(delta), note: note || (type === "ADJUSTMENT" ? `Stock set to ${quantity}` : "Manual stock adjustment"),
          createdBy: req.user._id
        }], { session });
        resultData = { product: updated, movement };
      } else resultData = { product, movement: null };
    });
    if (resultData?.product && resultData.product.stock <= resultData.product.lowStockThreshold) {
      await runWorkflows({ businessId:req.businessId, trigger:"LOW_STOCK", eventKey:`low-stock:${resultData.product._id}:${resultData.movement?._id || resultData.product.stock}` });
    }
    res.json({ success: true, data: resultData });
  } finally { await session.endSession(); }
};
exports.history = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, businessId: req.businessId }).select("_id");
  if (!product) return res.status(404).json({ success: false, message: "Product not found" });
  const rows = await Movement.find({ businessId: req.businessId, product: product._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: rows });
};
