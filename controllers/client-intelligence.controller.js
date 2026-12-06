const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Lead = require("../models/Lead");
const Order = require("../models/Order");
const Task = require("../models/Task");
const Conversation = require("../models/Conversation");

const VALID_ORDER_STATUSES = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

function daysSince(value, now = Date.now()) {
  if (!value) return null;
  return Math.max(0, Math.floor((now - new Date(value).getTime()) / 86400000));
}

function calculateHealthScore({ orderCount, totalSpent, lastOrderAt, lastContactAt, overdueTasks = 0 }) {
  // Transparent operational engagement score, not a credit or personal-risk score.
  let score = 35;
  score += Math.min(25, orderCount * 5);
  score += Math.min(15, Math.floor(Number(totalSpent || 0) / 5000));
  const orderAge = daysSince(lastOrderAt);
  const contactAge = daysSince(lastContactAt);
  if (orderAge !== null) score += orderAge <= 30 ? 15 : orderAge <= 90 ? 8 : orderAge <= 180 ? 2 : -8;
  if (contactAge !== null) score += contactAge <= 14 ? 10 : contactAge <= 45 ? 5 : contactAge > 90 ? -8 : 0;
  score -= Math.min(20, overdueTasks * 5);
  return Math.max(0, Math.min(100, score));
}

function nextActionForCustomer({ orderCount, lastOrderAt, lastContactAt, overdueTasks }) {
  if (overdueTasks > 0) return { action: "RESOLVE_OVERDUE_TASK", priority: "HIGH", reason: "A customer-related task is overdue." };
  if (orderCount > 0 && daysSince(lastOrderAt) >= 60) return { action: "REENGAGE_CUSTOMER", priority: "MEDIUM", reason: "No recent order was found in the last 60 days." };
  if (orderCount === 0 && daysSince(lastContactAt) >= 7) return { action: "FOLLOW_UP_NEW_CUSTOMER", priority: "MEDIUM", reason: "The contact has not purchased and has not been contacted recently." };
  if (daysSince(lastContactAt) >= 30) return { action: "CHECK_IN", priority: "LOW", reason: "The customer has not been contacted recently." };
  return { action: "MAINTAIN_RELATIONSHIP", priority: "LOW", reason: "Keep the relationship active with relevant service." };
}

async function customerMetrics(businessId) {
  const [customers, orders, tasks] = await Promise.all([
    Customer.find({ businessId, isArchived: false }).sort({ updatedAt: -1 }).limit(2000).lean(),
    Order.aggregate([
      { $match: { businessId: new mongoose.Types.ObjectId(businessId), status: { $in: VALID_ORDER_STATUSES } } },
      { $group: { _id: "$customer", orderCount: { $sum: 1 }, totalSpent: { $sum: "$total" }, lastOrderAt: { $max: "$createdAt" }, averageOrderValue: { $avg: "$total" } } }
    ]),
    Task.aggregate([
      { $match: { businessId: new mongoose.Types.ObjectId(businessId), status: { $in: ["OPEN", "IN_PROGRESS"] }, dueAt: { $lt: new Date() }, customer: { $ne: null } } },
      { $group: { _id: "$customer", overdueTasks: { $sum: 1 } } }
    ])
  ]);
  const orderMap = new Map(orders.filter(x => x._id).map(x => [String(x._id), x]));
  const taskMap = new Map(tasks.map(x => [String(x._id), x.overdueTasks]));
  const now = Date.now();
  return customers.map(customer => {
    const metrics = orderMap.get(String(customer._id)) || { orderCount: 0, totalSpent: 0, lastOrderAt: null, averageOrderValue: 0 };
    const overdueTasks = taskMap.get(String(customer._id)) || 0;
    const healthScore = calculateHealthScore({ ...metrics, lastContactAt: customer.lastContactAt, overdueTasks });
    return {
      customer,
      metrics: { ...metrics, overdueTasks, inactiveDays: daysSince(metrics.lastOrderAt, now), daysSinceContact: daysSince(customer.lastContactAt, now) },
      healthScore,
      healthLabel: healthScore >= 75 ? "HEALTHY" : healthScore >= 45 ? "NEEDS_ATTENTION" : "AT_RISK",
      nextAction: nextActionForCustomer({ ...metrics, lastContactAt: customer.lastContactAt, overdueTasks })
    };
  });
}

exports.overview = async (req, res) => {
  const businessId = req.businessId;
  const [customerCount, leadCounts, openTasks, conversations, orderCounts, scores] = await Promise.all([
    Customer.countDocuments({ businessId, isArchived: false }),
    Lead.aggregate([{ $match: { businessId: new mongoose.Types.ObjectId(businessId) } }, { $group: { _id: "$status", count: { $sum: 1 }, pipelineValue: { $sum: "$estimatedValue" } } }]),
    Task.countDocuments({ businessId, status: { $in: ["OPEN", "IN_PROGRESS"] } }),
    Conversation.countDocuments({ businessId, status: "OPEN" }),
    Order.aggregate([{ $match: { businessId: new mongoose.Types.ObjectId(businessId) } }, { $group: { _id: "$status", count: { $sum: 1 }, value: { $sum: "$total" } } }]),
    customerMetrics(businessId)
  ]);
  res.json({ success: true, data: {
    customers: customerCount, openConversations: conversations, openTasks,
    leadsByStage: leadCounts, ordersByStatus: orderCounts,
    clientHealth: { healthy: scores.filter(x => x.healthLabel === "HEALTHY").length, needsAttention: scores.filter(x => x.healthLabel === "NEEDS_ATTENTION").length, atRisk: scores.filter(x => x.healthLabel === "AT_RISK").length },
    generatedAt: new Date()
  }});
};

exports.healthScores = async (req, res) => {
  const scores = await customerMetrics(req.businessId);
  const sorted = scores.sort((a, b) => a.healthScore - b.healthScore);
  res.json({ success: true, count: sorted.length, scoringNote: "Operational engagement estimate based on purchase recency, repeat orders, recorded spend, contact recency and overdue tasks. Not a credit, identity or personal-risk score.", data: sorted.slice(0, 500) });
};

exports.nextActions = async (req, res) => {
  const [scores, staleLeads, pendingOrders, overdueTasks] = await Promise.all([
    customerMetrics(req.businessId),
    Lead.find({ businessId: req.businessId, status: { $nin: ["WON", "LOST"] }, updatedAt: { $lt: new Date(Date.now() - 7 * 86400000) } }).sort({ updatedAt: 1 }).limit(100).lean(),
    Order.find({ businessId: req.businessId, status: "PENDING", createdAt: { $lt: new Date(Date.now() - 24 * 3600000) } }).sort({ createdAt: 1 }).limit(100).lean(),
    Task.find({ businessId: req.businessId, status: { $in: ["OPEN", "IN_PROGRESS"] }, dueAt: { $lt: new Date() } }).sort({ dueAt: 1 }).limit(100).lean()
  ]);
  const actions = [];
  for (const item of scores.filter(x => x.nextAction.priority !== "LOW").slice(0, 100)) actions.push({ entityType: "CUSTOMER", entityId: item.customer._id, name: item.customer.name, ...item.nextAction });
  for (const lead of staleLeads) actions.push({ entityType: "LEAD", entityId: lead._id, name: lead.name, action: "REVIEW_STALE_LEAD", priority: "MEDIUM", reason: `Lead has not been updated since ${lead.updatedAt.toISOString()}.` });
  for (const order of pendingOrders) actions.push({ entityType: "ORDER", entityId: order._id, name: order.customerName, action: "REVIEW_PENDING_ORDER", priority: "HIGH", reason: "Order is pending for more than 24 hours." });
  for (const task of overdueTasks) actions.push({ entityType: "TASK", entityId: task._id, name: task.title, action: "COMPLETE_OR_RESCHEDULE_TASK", priority: "HIGH", reason: "Task is overdue." });
  const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  actions.sort((a, b) => rank[a.priority] - rank[b.priority]);
  res.json({ success: true, count: actions.length, data: actions.slice(0, 300), note: "Suggestions only. No messages, payments, discounts or status changes are executed automatically." });
};

exports.lostClientRecovery = async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 60, 30), 365);
  const since = new Date(Date.now() - days * 86400000);
  const metrics = await customerMetrics(req.businessId);
  const data = metrics.filter(x => x.metrics.orderCount > 0 && x.metrics.lastOrderAt && x.metrics.lastOrderAt < since)
    .sort((a, b) => new Date(a.metrics.lastOrderAt) - new Date(b.metrics.lastOrderAt))
    .slice(0, 200)
    .map(x => ({ ...x, recoverySuggestion: "Review the customer's previous purchase and send a relevant, personalized check-in after business approval.", suggestedMessage: `Hi ${x.customer.name}, we hope you are doing well. Is there anything we can help you with today?` }));
  res.json({ success: true, periodDays: days, count: data.length, data, note: "Recovery candidates are inferred from order inactivity; this is not proof that a customer is lost. Messages are suggestions and are not sent automatically." });
};

exports.opportunities = async (req, res) => {
  const metrics = await customerMetrics(req.businessId);
  const data = metrics.filter(x => x.metrics.orderCount >= 2 || x.healthLabel === "HEALTHY")
    .sort((a, b) => b.metrics.totalSpent - a.metrics.totalSpent)
    .slice(0, 200)
    .map(x => ({ customer: x.customer, metrics: x.metrics, opportunity: x.metrics.orderCount >= 2 ? "REPEAT_PURCHASE_OR_CROSS_SELL" : "RELATIONSHIP_EXPANSION", recommendation: "Review purchase history and offer only products or services relevant to the customer's recorded interests." }));
  res.json({ success: true, count: data.length, data, note: "Opportunity suggestions are based on historical engagement, not guaranteed purchase intent." });
};

exports.attribution = async (req, res) => {
  const businessId = new mongoose.Types.ObjectId(req.businessId);
  const [leadAttribution, orderAttribution] = await Promise.all([
    Lead.aggregate([{ $match: { businessId } }, { $group: { _id: { source: "$source", campaign: "$campaign" }, leads: { $sum: 1 }, won: { $sum: { $cond: [{ $eq: ["$status", "WON"] }, 1, 0] } }, estimatedPipelineValue: { $sum: "$estimatedValue" } } }, { $sort: { leads: -1 } }]),
    Order.aggregate([{ $match: { businessId, status: { $nin: ["CANCELLED", "RETURNED"] } } }, { $group: { _id: { source: "$source", campaign: "$campaign" }, orders: { $sum: 1 }, revenue: { $sum: "$total" } } }, { $sort: { revenue: -1 } }])
  ]);
  res.json({ success: true, data: { leads: leadAttribution, orders: orderAttribution, note: "Attribution reflects the source values recorded on leads and orders. It does not independently verify ad or campaign attribution." } });
};
