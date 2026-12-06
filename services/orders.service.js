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
    prepared.push({ product: product._id, name: product.name, quantity: item.quantity, unitPrice: product.price, costPrice: product.costPrice || 0, lineTotal: product.price * item.quantity });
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
      const discount = Number(data.discount || 0);
      const deliveryFee = Number(data.deliveryFee || 0);
      if (!Number.isFinite(discount) || discount < 0 || discount > subtotal) throw httpError(400, "Discount must be between zero and subtotal");
      if (!Number.isFinite(deliveryFee) || deliveryFee < 0) throw httpError(400, "Delivery fee must be non-negative");
      const [order] = await Order.create([{
        businessId, customer: customerId,
        customerName: finalCustomerName, customerPhone: data.customerPhone || linkedCustomer?.phone || "", deliveryAddress: data.deliveryAddress || linkedCustomer?.address || "",
        items: prepared, subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee, status: "PENDING",
        paymentMethod: data.paymentMethod || "COD",
        source: data.source || "DASHBOARD", sourceDetail: data.sourceDetail || "", campaign: data.campaign || "", notes: data.notes || ""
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

async function createConfirmedOrderFromAgent({ businessId, conversation, items, customerDetails = {} }) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const { prepared, subtotal } = await buildItems(businessId, items, session);
      const customerName = String(customerDetails.customerName || conversation.customerName || "").trim();
      const customerPhone = String(customerDetails.customerPhone || conversation.customerPhone || "").trim();
      const deliveryAddress = String(customerDetails.deliveryAddress || "").trim();
      if (customerName.length < 2 || customerPhone.replace(/\D/g, "").length < 7 || deliveryAddress.length < 8) {
        throw httpError(400, "Customer name, valid phone number and complete delivery address are required");
      }
      let customerId = conversation.customer;
      let linkedCustomer = customerId ? await Customer.findOne({ _id: customerId, businessId }).session(session) : null;
      if (!linkedCustomer) {
        linkedCustomer = await Customer.findOne({ businessId, phone: customerPhone }).session(session);
      }
      if (!linkedCustomer) [linkedCustomer] = await Customer.create([{ businessId, name: customerName, phone: customerPhone, address: deliveryAddress, source: conversation.channel }], { session });
      else {
        linkedCustomer.name = customerName;
        linkedCustomer.phone = customerPhone;
        linkedCustomer.address = deliveryAddress;
        linkedCustomer.lastContactAt = new Date();
        await linkedCustomer.save({ session });
      }
      customerId = linkedCustomer._id;
      const [order] = await Order.create([{
        businessId, customer: customerId,
        customerName, customerPhone, deliveryAddress,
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
