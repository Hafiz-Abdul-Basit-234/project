const Customer = require("../models/Customer");
const Category = require("../models/Category");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const mongoose = require("mongoose");

const make = (Model, createFields, updateFields = createFields) => ({
  list: async (req, res) => {
    const docs = await Model.find({ businessId: req.businessId }).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 100, 200));
    res.json({ success: true, count: docs.length, data: docs });
  },
  get: async (req, res) => {
    const d = await Model.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!d) return res.status(404).json({ success: false, message: "Record not found" });
    res.json({ success: true, data: d });
  },
  create: async (req, res) => {
    const data = { businessId: req.businessId };
    for (const f of createFields) if (req.body[f] !== undefined) data[f] = req.body[f];
    if (Model === Product && data.category) {
      const category = await Category.findOne({ _id: data.category, businessId: req.businessId });
      if (!category) return res.status(400).json({ success: false, message: "Category not found in this business" });
    }
    const session = Model === Product ? await mongoose.startSession() : null;
    try {
      let d;
      if (session) {
        await session.withTransaction(async () => {
          [d] = await Product.create([data], { session });
          if (d.stock > 0) await StockMovement.create([{ businessId: req.businessId, product: d._id, type: "IN", quantity: d.stock, note: "Opening stock", createdBy: req.user._id }], { session });
        });
      } else d = await Model.create(data);
      res.status(201).json({ success: true, data: d });
    } finally { if (session) await session.endSession(); }
  },
  update: async (req, res) => {
    const update = {};
    for (const f of updateFields) if (req.body[f] !== undefined) update[f] = req.body[f];
    if (Model === Product && update.category) {
      const category = await Category.findOne({ _id: update.category, businessId: req.businessId });
      if (!category) return res.status(400).json({ success: false, message: "Category not found in this business" });
    }
    const d = await Model.findOneAndUpdate({ _id: req.params.id, businessId: req.businessId }, { $set: update }, { new: true, runValidators: true });
    if (!d) return res.status(404).json({ success: false, message: "Record not found" });
    res.json({ success: true, data: d });
  },
  remove: async (req, res) => {
    const d = await Model.findOneAndDelete({ _id: req.params.id, businessId: req.businessId });
    if (!d) return res.status(404).json({ success: false, message: "Record not found" });
    res.json({ success: true, message: "Deleted" });
  }
});
exports.customers = make(Customer, ["name", "phone", "email", "address", "notes", "tags", "preferences", "source", "lastContactAt", "isArchived"]);
exports.categories = make(Category, ["name", "description"]);
exports.products = make(Product, ["name", "sku", "category", "description", "price", "costPrice", "stock", "lowStockThreshold", "imageUrl", "isActive"], ["name", "sku", "category", "description", "price", "costPrice", "lowStockThreshold", "imageUrl", "isActive"]);
