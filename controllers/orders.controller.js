const Order = require("../models/Order");
const OrderService = require("../services/orders.service");
exports.create = async (req, res) => {
  if (!req.body.customerName?.trim() && !req.body.customerId) return res.status(400).json({ success: false, message: "Customer name or customerId is required" });
  const order = await OrderService.createPendingOrder({ businessId: req.businessId, data: req.body, userId: req.user._id });
  res.status(201).json({ success: true, data: order, message: "Order created as PENDING. Confirm it to reserve stock." });
};
exports.list = async (req, res) => { const rows = await Order.find({ businessId: req.businessId }).sort({ createdAt: -1 }).limit(200); res.json({ success: true, count: rows.length, data: rows }); };
exports.get = async (req, res) => { const order = await Order.findOne({ _id: req.params.id, businessId: req.businessId }); if (!order) return res.status(404).json({ success: false, message: "Order not found" }); res.json({ success: true, data: order }); };
exports.status = async (req, res) => { const order = await OrderService.setOrderStatus({ businessId: req.businessId, orderId: req.params.id, status: req.body.status, userId: req.user._id }); res.json({ success: true, data: order }); };
