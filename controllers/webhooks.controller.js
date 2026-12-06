const crypto = require("crypto");
const ChannelConnection = require("../models/ChannelConnection");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { sendChannelText } = require("../services/meta.service");
const { handleCustomerMessage } = require("../services/ai.service");
const { resolveCustomer, recordActivity } = require("../services/customer-memory.service");

function verifySignature(req) {
  const secret = process.env.META_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const signature = req.get("x-hub-signature-256") || "";
  if (!signature.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(req.rawBody || Buffer.from(JSON.stringify(req.body))).digest("hex");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function extractText(message) { return message?.text?.body || message?.text || message?.message?.text || ""; }
async function persistIncoming({ connection, senderId, text, externalMessageId, customerName = "", customerPhone = "", sentAt = null }) {
  if (!senderId) return;
  const safeText = text || ("[Unsupported message type]");
  const businessId = connection.businessId;
  const customer = await resolveCustomer({ businessId, channel:connection.channel, externalUserId:String(senderId), customerName, customerPhone });
  const conversation = await Conversation.findOneAndUpdate(
    { businessId, channel: connection.channel, externalUserId: String(senderId) },
    { $set: { customer: customer._id, lastMessage: safeText, lastInboundAt: sentAt && !Number.isNaN(new Date(sentAt).getTime()) ? new Date(sentAt) : new Date(), ...(customerName ? { customerName } : {}), ...(customerPhone ? { customerPhone } : {}) }, $setOnInsert: { status: "OPEN", aiEnabled: true, humanTakeover: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  if (externalMessageId) {
    try {
      await Message.create({ businessId, conversation: conversation._id, direction: "INBOUND", text: safeText, externalMessageId, sentBy: "CUSTOMER", deliveryStatus: "RECEIVED" });
    } catch (error) { if (error.code === 11000) return; throw error; }
  } else {
    await Message.create({ businessId, conversation: conversation._id, direction: "INBOUND", text: safeText, sentBy: "CUSTOMER", deliveryStatus: "RECEIVED" });
  }
  await recordActivity({businessId,customer:customer._id,type:"MESSAGE",title:`Inbound ${connection.channel} message`,description:safeText});
  if (process.env.AI_AUTO_REPLY !== "true" || safeText.startsWith("[Unsupported")) return;
  const result = await handleCustomerMessage({ businessId, conversationId: conversation._id, message: safeText });
  if (!result.reply) return;
  const sendResult = await sendChannelText({ businessId, channel: connection.channel, recipientId: String(senderId), text: result.reply, conversation });
  await Message.create({ businessId, conversation: conversation._id, direction: "OUTBOUND", text: result.reply, externalMessageId: sendResult.messages?.[0]?.id || sendResult.message_id || undefined, sentBy: "AI", deliveryStatus: "SENT" });
  await recordActivity({businessId,customer:customer._id,type:"MESSAGE",title:"AI reply",description:result.reply});
  conversation.lastMessage = result.reply;
  await conversation.save();
}

exports.verify = (req, res) => {
  const mode = req.query["hub.mode"], token = req.query["hub.verify_token"], challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token && token === process.env.META_WEBHOOK_VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
};
exports.receive = async (req, res) => {
  if (!verifySignature(req)) return res.sendStatus(401);
  const channel = String(req.params.channel || "").toUpperCase();
  if (!["WHATSAPP", "INSTAGRAM"].includes(channel)) return res.sendStatus(404);
  res.sendStatus(200);
  try {
    const body = req.body || {};
    if (channel === "WHATSAPP") {
      for (const entry of body.entry || []) for (const change of entry.changes || []) {
        const value = change.value || {};
        const phoneNumberId = value.metadata?.phone_number_id;
        if (!phoneNumberId) continue;
        const connection = await ChannelConnection.findOne({ channel: "WHATSAPP", phoneNumberId, connected: true });
        if (!connection) continue;
        for (const msg of value.messages || []) {
          const name = value.contacts?.find(c => c.wa_id === msg.from)?.profile?.name || "";
          await persistIncoming({ connection, senderId: msg.from, text: extractText(msg), externalMessageId: msg.id, customerName: name, customerPhone: msg.from, sentAt: msg.timestamp ? new Date(Number(msg.timestamp) * 1000) : new Date() });
        }
      }
    } else {
      for (const entry of body.entry || []) for (const event of entry.messaging || []) {
        if (event.message?.is_echo) continue;
        const accountId = event.recipient?.id || entry.id;
        const connection = await ChannelConnection.findOne({ channel: "INSTAGRAM", instagramAccountId: String(accountId), connected: true });
        if (!connection) continue;
        await persistIncoming({ connection, senderId: event.sender?.id, text: extractText(event.message), externalMessageId: event.message?.mid, customerName: event.sender?.username || "", sentAt: event.timestamp ? new Date(Number(event.timestamp)) : new Date() });
      }
    }
  } catch (error) { console.error("Meta webhook processing failed:", error.response?.data || error.message); }
};
module.exports.verifySignature = verifySignature;
module.exports.persistIncoming = persistIncoming;
