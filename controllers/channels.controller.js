const axios = require("axios");
const ChannelConnection = require("../models/ChannelConnection");
const { encryptToken } = require("../services/encryption.service");
const { graph } = require("../services/meta.service");
const oauth = require("../services/meta-oauth.service");

exports.status = async (req, res) => {
  const data = await ChannelConnection.find({ businessId: req.businessId }).select("-accessTokenEncrypted");
  res.json({ success: true, data });
};
exports.whatsappExchange = async (req, res) => {
  const { code, wabaId, phoneNumberId } = req.body;
  if (typeof code !== "string" || !code || !/^\d+$/.test(String(wabaId || "")) || !/^\d+$/.test(String(phoneNumberId || ""))) {
    return res.status(400).json({ success: false, message: "A valid signup code, wabaId and phoneNumberId are required" });
  }
  if (!process.env.META_APP_ID || !process.env.META_APP_SECRET) return res.status(503).json({ success: false, message: "META_APP_ID and META_APP_SECRET are not configured" });
  const exchange = await axios.get(`${graph()}/oauth/access_token`, { params: { client_id: process.env.META_APP_ID, client_secret: process.env.META_APP_SECRET, code }, timeout: 20000 });
  const token = exchange.data.access_token;
  if (!token) throw new Error("Meta did not return a business access token");
  // Verify that the phone number belongs to the WABA returned by this user's Embedded Signup flow.
  const numbers = await axios.get(`${graph()}/${wabaId}/phone_numbers`, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  const ownedNumber = (numbers.data.data || []).find(item => String(item.id) === String(phoneNumberId));
  if (!ownedNumber) return res.status(403).json({ success: false, message: "The selected phone number does not belong to the returned WhatsApp Business Account" });
  await axios.post(`${graph()}/${wabaId}/subscribed_apps`, {}, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  const expiresAt = exchange.data.expires_in ? new Date(Date.now() + Number(exchange.data.expires_in) * 1000) : null;
  const connection = await ChannelConnection.findOneAndUpdate(
    { businessId: req.businessId, channel: "WHATSAPP" },
    { $set: { wabaId, phoneNumberId, accountId: wabaId, apiHost: "graph.facebook.com", accessTokenEncrypted: encryptToken(token), connected: true, connectedAt: new Date(), tokenExpiresAt: expiresAt, lastError: "" } },
    { upsert: true, new: true, runValidators: true }
  ).select("-accessTokenEncrypted");
  res.status(201).json({ success: true, message: "WhatsApp account connected", data: connection });
};
exports.whatsappRegister = async (req, res) => {
  const pin = String(req.body.pin || "");
  if (!/^\d{6}$/.test(pin)) return res.status(400).json({ success: false, message: "Enter the 6-digit PIN selected during WhatsApp number registration" });
  const connection = await ChannelConnection.findOne({ businessId: req.businessId, channel: "WHATSAPP", connected: true }).select("+accessTokenEncrypted");
  if (!connection?.phoneNumberId) return res.status(404).json({ success: false, message: "WhatsApp connection not found" });
  const { decryptToken } = require("../services/encryption.service");
  const token = decryptToken(connection.accessTokenEncrypted);
  const result = await axios.post(`${graph()}/${connection.phoneNumberId}/register`, { messaging_product: "whatsapp", pin }, { headers: { Authorization: `Bearer ${token}` }, timeout: 20000 });
  res.json({ success: true, data: result.data, message: "WhatsApp phone number registration completed" });
};
exports.instagramUrl = async (req, res) => {
  const url = await oauth.instagramAuthorizationUrl(req.businessId);
  res.json({ success: true, data: { authorizationUrl: url } });
};
exports.instagramRefresh = async (req, res) => {
  const result = await oauth.refreshInstagramToken(req.businessId);
  res.json({ success: true, data: result });
};
