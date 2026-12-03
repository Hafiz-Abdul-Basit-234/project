const crypto = require("crypto");
const axios = require("axios");
const FormData = require("form-data");
const ChannelConnection = require("../models/ChannelConnection");
const OAuthState = require("../models/OAuthState");
const { encryptToken, decryptToken } = require("./encryption.service");
const { graph } = require("./meta.service");

function hashState(value) { return crypto.createHash("sha256").update(value).digest("hex"); }
async function instagramAuthorizationUrl(businessId) {
  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_IG_REDIRECT_URI;
  if (!appId || !redirectUri) throw new Error("META_APP_ID and META_IG_REDIRECT_URI are required");
  const state = crypto.randomBytes(32).toString("hex");
  await OAuthState.create({ stateHash: hashState(state), businessId, provider: "INSTAGRAM", expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "instagram_business_basic,instagram_business_manage_messages");
  url.searchParams.set("state", state);
  return url.toString();
}
async function instagramCallback({ code, state }) {
  if (!code || !state || !/^[a-f0-9]{64}$/.test(state)) throw new Error("Invalid Instagram OAuth callback");
  const savedState = await OAuthState.findOneAndDelete({ stateHash: hashState(state), provider: "INSTAGRAM", expiresAt: { $gt: new Date() } });
  if (!savedState) throw new Error("OAuth state expired or already used. Please reconnect Instagram.");
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_IG_REDIRECT_URI;
  if (!appId || !appSecret || !redirectUri) throw new Error("Meta app credentials are not configured");

  const form = new FormData();
  form.append("client_id", appId);
  form.append("client_secret", appSecret);
  form.append("grant_type", "authorization_code");
  form.append("redirect_uri", redirectUri);
  form.append("code", code);
  const shortResponse = await axios.post("https://api.instagram.com/oauth/access_token", form, { headers: form.getHeaders(), timeout: 20000 });
  const shortToken = shortResponse.data.access_token;
  const instagramAccountId = String(shortResponse.data.user_id || "");
  if (!shortToken || !instagramAccountId) throw new Error("Instagram did not return an access token/account ID");

  const longResponse = await axios.get("https://graph.instagram.com/access_token", {
    params: { grant_type: "ig_exchange_token", client_secret: appSecret, access_token: shortToken }, timeout: 20000
  });
  const longToken = longResponse.data.access_token;
  if (!longToken) throw new Error("Instagram long-lived token exchange failed");
  const expiry = longResponse.data.expires_in ? new Date(Date.now() + Number(longResponse.data.expires_in) * 1000) : null;
  await ChannelConnection.findOneAndUpdate(
    { businessId: savedState.businessId, channel: "INSTAGRAM" },
    { $set: { instagramAccountId, accountId: instagramAccountId, apiHost: "graph.instagram.com", accessTokenEncrypted: encryptToken(longToken), connected: true, connectedAt: new Date(), tokenExpiresAt: expiry, lastError: "" } },
    { upsert: true, new: true, runValidators: true }
  );
  return savedState.businessId;
}
async function refreshInstagramToken(businessId) {
  const connection = await ChannelConnection.findOne({ businessId, channel: "INSTAGRAM", connected: true }).select("+accessTokenEncrypted");
  if (!connection?.accessTokenEncrypted) throw new Error("Instagram is not connected");
  const token = decryptToken(connection.accessTokenEncrypted);
  const response = await axios.get("https://graph.instagram.com/refresh_access_token", { params: { grant_type: "ig_refresh_token", access_token: token }, timeout: 20000 });
  if (!response.data.access_token) throw new Error("Instagram token refresh failed");
  connection.accessTokenEncrypted = encryptToken(response.data.access_token);
  connection.tokenExpiresAt = response.data.expires_in ? new Date(Date.now() + Number(response.data.expires_in) * 1000) : connection.tokenExpiresAt;
  connection.lastError = "";
  await connection.save();
  return { connected: true, tokenExpiresAt: connection.tokenExpiresAt };
}
module.exports = { instagramAuthorizationUrl, instagramCallback, refreshInstagramToken };
