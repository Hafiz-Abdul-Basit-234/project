const axios = require("axios");
const ChannelConnection = require("../models/ChannelConnection");
const { decryptToken } = require("./encryption.service");
const version = () => process.env.META_GRAPH_VERSION || "v27.0";
const graph = (host = "graph.facebook.com") => `https://${host}/${version()}`;

async function getConnection(businessId, channel) {
  const row = await ChannelConnection.findOne({ businessId, channel, connected: true }).select("+accessTokenEncrypted");
  if (!row?.accessTokenEncrypted) throw new Error(`${channel} is not connected for this business`);
  return { row, token: decryptToken(row.accessTokenEncrypted) };
}
function assertMessagingWindow(conversation) {
  if (!conversation?.lastInboundAt) throw new Error("Customer must message the business first before a reply can be sent");
  const elapsed = Date.now() - new Date(conversation.lastInboundAt).getTime();
  if (elapsed > 24 * 60 * 60 * 1000) throw new Error("The standard messaging window has expired. Use an approved template where the channel supports it.");
}
async function sendWhatsAppText({ businessId, to, text, conversation }) {
  assertMessagingWindow(conversation);
  const { row, token } = await getConnection(businessId, "WHATSAPP");
  if (!row.phoneNumberId) throw new Error("WhatsApp phone number ID is missing");
  const response = await axios.post(`${graph()}/${row.phoneNumberId}/messages`, {
    messaging_product: "whatsapp", recipient_type: "individual", to,
    type: "text", text: { preview_url: false, body: text }
  }, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  return response.data;
}
async function sendInstagramText({ businessId, recipientId, text, conversation }) {
  assertMessagingWindow(conversation);
  const { row, token } = await getConnection(businessId, "INSTAGRAM");
  const accountId = row.instagramAccountId || row.accountId;
  if (!accountId) throw new Error("Instagram account ID is missing");
  const response = await axios.post(`${graph("graph.instagram.com")}/${accountId}/messages`, {
    recipient: { id: recipientId }, message: { text }
  }, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  return response.data;
}
async function sendChannelText({ businessId, channel, recipientId, text, conversation }) {
  const mock = await ChannelConnection.findOne({ businessId, channel, connected: true, provider: "MOCK" });
  if (mock) return { messaging_product: channel.toLowerCase(), messages: [{ id: `mock_${Date.now()}_${Math.random().toString(16).slice(2)}` }], mock: true };
  if (channel === "WHATSAPP") return sendWhatsAppText({ businessId, to: recipientId, text, conversation });
  if (channel === "INSTAGRAM") return sendInstagramText({ businessId, recipientId, text, conversation });
  throw new Error("Unsupported messaging channel");
}
module.exports = { sendWhatsAppText, sendInstagramText, sendChannelText, getConnection, graph, assertMessagingWindow };
