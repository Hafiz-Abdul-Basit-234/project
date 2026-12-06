const ChannelConnection = require("../models/ChannelConnection");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { handleCustomerMessage } = require("../services/ai.service");
const { resolveCustomer, recordActivity } = require("../services/customer-memory.service");

function ensureDevelopment() {
  if (process.env.NODE_ENV === "production") {
    const error = new Error("Mock channels are disabled in production");
    error.status = 403;
    throw error;
  }
}
exports.connect = async (req, res) => {
  ensureDevelopment();
  const channel = String(req.params.channel || "").toUpperCase();
  if (!["WHATSAPP", "INSTAGRAM"].includes(channel)) return res.status(400).json({ success: false, message: "Channel must be whatsapp or instagram" });
  const connection = await ChannelConnection.findOneAndUpdate(
    { businessId: req.businessId, channel },
    { $set: { provider: "MOCK", connected: true, connectedAt: new Date(), lastError: "" } },
    { upsert: true, new: true, runValidators: true }
  ).select("-accessTokenEncrypted");
  res.status(200).json({ success: true, message: `${channel} mock channel connected for local testing`, data: connection });
};
exports.disconnect = async (req, res) => {
  ensureDevelopment();
  const channel = String(req.params.channel || "").toUpperCase();
  const connection = await ChannelConnection.findOneAndUpdate(
    { businessId: req.businessId, channel, provider: "MOCK" },
    { $set: { connected: false } }, { new: true }
  ).select("-accessTokenEncrypted");
  if (!connection) return res.status(404).json({ success: false, message: "Mock channel connection not found" });
  res.json({ success: true, data: connection });
};
exports.receive = async (req, res) => {
  ensureDevelopment();
  const channel = String(req.params.channel || "").toUpperCase();
  const { externalUserId, text, customerName = "", customerPhone = "" } = req.body || {};
  if (!["WHATSAPP", "INSTAGRAM"].includes(channel)) return res.status(400).json({ success: false, message: "Channel must be whatsapp or instagram" });
  if (typeof externalUserId !== "string" || !externalUserId.trim() || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ success: false, message: "externalUserId and text are required" });
  }
  const connection = await ChannelConnection.findOne({ businessId: req.businessId, channel, provider: "MOCK", connected: true });
  if (!connection) return res.status(409).json({ success: false, message: "Connect this mock channel first" });

  const safeText = text.trim().slice(0, 4000);
  const conversation = await Conversation.findOneAndUpdate(
    { businessId: req.businessId, channel, externalUserId: externalUserId.trim() },
    { $set: { lastMessage: safeText, lastInboundAt: new Date(), ...(customerName ? { customerName: String(customerName).slice(0, 120) } : {}), ...(customerPhone ? { customerPhone: String(customerPhone).slice(0, 40) } : {}) }, $setOnInsert: { status: "OPEN", aiEnabled: true, humanTakeover: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const customer = await resolveCustomer({ businessId:req.businessId, channel, externalUserId:externalUserId.trim(), customerName, customerPhone });
  conversation.customer = customer._id;
  await conversation.save();
  await recordActivity({businessId:req.businessId,customer:customer._id,type:"MESSAGE",title:`Inbound ${channel} message`,description:safeText});
  const inboundId = `mock_in_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  await Message.create({ businessId: req.businessId, conversation: conversation._id, direction: "INBOUND", text: safeText, externalMessageId: inboundId, sentBy: "CUSTOMER", deliveryStatus: "RECEIVED" });

  let aiResult = null;
  if (conversation.aiEnabled && !conversation.humanTakeover) {
    aiResult = await handleCustomerMessage({ businessId: req.businessId, conversationId: conversation._id, message: safeText });
    if (aiResult.reply) {
      const outboundId = `mock_out_${Date.now()}_${Math.random().toString(16).slice(2)}`;
      await Message.create({ businessId: req.businessId, conversation: conversation._id, direction: "OUTBOUND", text: aiResult.reply, externalMessageId: outboundId, sentBy: "AI", deliveryStatus: "SENT" });
      await recordActivity({businessId:req.businessId,customer:customer._id,type:"MESSAGE",title:"AI reply",description:aiResult.reply});
      conversation.lastMessage = aiResult.reply;
      await conversation.save();
    }
  }
  const messages = await Message.find({ businessId: req.businessId, conversation: conversation._id }).sort({ createdAt: 1 }).limit(50);
  res.status(201).json({ success: true, data: { conversation, ai: aiResult, messages }, message: "Mock customer message processed; no real message was sent." });
};
