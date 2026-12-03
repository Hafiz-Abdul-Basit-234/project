const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const Customer = require("../models/Customer");
const Notification = require("../models/Notification");
const User = require("../models/User");
const httpError = require("../utils/httpError");
const { transitions, reservedStatuses } = require("../utils/orderRules");

async function buildItems(businessId, items, session) {
  if (!Array.isArray(items) || !items.length) throw httpError(400, "At least one order item is required");
  const prepared = [];
  let subtotal = 0;
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50) throw httpError(400, "Item quantity must be an integer from 1 to 50");
    const product = await Product.findOne({ _id: item.product, businessId, isActive: true }).session(session);
    if (!product) throw httpError(400, "One of the products was not found in this business");
    if (item.unitPrice !== undefined && Number(item.unitPrice) !== Number(product.price)) throw httpError(409, `Price changed for ${product.name}; please prepare a fresh draft`);
    prepared.push({ product: product._id, name: product.name, quantity: item.quantity, unitPrice: product.price, lineTotal: product.price * item.quantity });
    subtotal += product.price * item.quantity;
  }
  return { prepared, subtotal };
}

async function adjustReservedStock({ businessId, order, direction, session, userId }) {
  for (const item of order.items) {
    const delta = direction === "OUT" ? -item.quantity : item.quantity;
    const filter = { _id: item.product, businessId };
    if (direction === "OUT") filter.stock = { $gte: item.quantity };
    const result = await Product.updateOne(filter, { $inc: { stock: delta } }, { session });
    if (result.modifiedCount !== 1) throw httpError(409, `Insufficient stock for ${item.name}`);
    await StockMovement.create([{
      businessId, product: item.product, type: direction, quantity: item.quantity,
      note: `Order ${order._id} ${direction === "OUT" ? "stock reservation" : "stock release/return"}`,
      createdBy: userId || undefined
    }], { session });
  }
}

async function createPendingOrder({ businessId, data, userId }) {
  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      const { prepared, subtotal } = await buildItems(businessId, data.items, session);
      let customerId = null;
      let linkedCustomer = null;
      if (data.customerId) {
        linkedCustomer = await Customer.findOne({ _id: data.customerId, businessId }).session(session);
        if (!linkedCustomer) throw httpError(400, "Customer was not found in this business");
        customerId = linkedCustomer._id;
      }
      const finalCustomerName = String(data.customerName || linkedCustomer?.name || "").trim();
      if (!finalCustomerName) throw httpError(400, "Customer name or a valid customerId is required");
      const [order] = await Order.create([{
        businessId, customer: customerId,
        customerName: finalCustomerName, customerPhone: data.customerPhone || linkedCustomer?.phone || "",
        items: prepared, subtotal, total: subtotal, status: "PENDING",
        source: data.source || "DASHBOARD", notes: data.notes || ""
      }], { session });
      created = order;
      if (userId) await Notification.create([{ businessId, user: userId, title: "New order", message: `New order from ${data.customerName}`, type: "ORDER", relatedId: order._id }], { session });
    });
    return created;
  } finally { await session.endSession(); }
}

async function setOrderStatus({ businessId, orderId, status, userId }) {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: orderId, businessId }).session(session);
      if (!order) throw httpError(404, "Order not found");
      if (!transitions[order.status]?.includes(status)) throw httpError(400, `Cannot move order from ${order.status} to ${status}`);
      const wasReserved = reservedStatuses.has(order.status);
      const willReserve = reservedStatuses.has(status);
      if (!wasReserved && willReserve) await adjustReservedStock({ businessId, order, direction: "OUT", session, userId });
      if (wasReserved && !willReserve) await adjustReservedStock({ businessId, order, direction: "IN", session, userId });
      order.status = status;
      await order.save({ session });
      updated = order;
      if (userId) await Notification.create([{ businessId, user: userId, title: "Order updated", message: `Order status changed to ${status}`, type: "ORDER", relatedId: order._id }], { session });
    });
    return updated;
  } finally { await session.endSession(); }
}

async function createConfirmedOrderFromAgent({ businessId, conversation, items }) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const { prepared, subtotal } = await buildItems(businessId, items, session);
      let customerId = conversation.customer;
      if (!customerId && conversation.customerPhone) {
        let customer = await Customer.findOne({ businessId, phone: conversation.customerPhone }).session(session);
        if (!customer) [customer] = await Customer.create([{ businessId, name: conversation.customerName || "Social customer", phone: conversation.customerPhone }], { session });
        customerId = customer._id;
      }
      const [order] = await Order.create([{
        businessId, customer: customerId || null,
        customerName: conversation.customerName || "Social customer",
        customerPhone: conversation.customerPhone || "",
        items: prepared, subtotal, total: subtotal, status: "PENDING",
        source: conversation.channel === "WHATSAPP" ? "WHATSAPP" : "INSTAGRAM"
      }], { session });
      await adjustReservedStock({ businessId, order, direction: "OUT", session, userId: null });
      order.status = "CONFIRMED";
      await order.save({ session });
      const owner = await User.findOne({ businessId, role: "USER" }).select("_id").session(session);
      if (owner) await Notification.create([{ businessId, user: owner._id, title: "AI confirmed an order", message: `A customer confirmed order ${order._id}`, type: "ORDER", relatedId: order._id }], { session });
      result = order;
    });
    return result;
  } finally { await session.endSession(); }
}
module.exports = { createPendingOrder, setOrderStatus, createConfirmedOrderFromAgent, transitions, reservedStatuses };
