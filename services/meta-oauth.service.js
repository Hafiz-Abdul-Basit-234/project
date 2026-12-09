const crypto = require("crypto");
const axios = require("axios");
const ChannelConnection = require("../models/ChannelConnection");
const OAuthState = require("../models/OAuthState");
const { encryptToken, decryptToken } = require("./encryption.service");
const { graph } = require("./meta.service");

function hashState(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

async function instagramAuthorizationUrl(businessId) {
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_IG_CONFIG_ID;
  const redirectUri = process.env.META_IG_REDIRECT_URI;

  if (!appId || !configId || !redirectUri) {
    throw new Error("META_APP_ID, META_IG_CONFIG_ID and META_IG_REDIRECT_URI are required");
  }

  const state = crypto.randomBytes(32).toString("hex");

  await OAuthState.create({
    stateHash: hashState(state),
    businessId,
    provider: "INSTAGRAM",
    expiresAt: new Date(Date.now() + 10 * 60 * 1000)
  });

  const url = new URL("https://www.facebook.com/dialog/oauth");
  url.searchParams.set("client_id", appId);
  url.searchParams.set("config_id", configId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);
  url.searchParams.set("display", "popup");
  url.searchParams.set("prompt", "login");

  return url.toString();
}

async function instagramCallback({ code, state }) {
  if (!code || !state || !/^[a-f0-9]{64}$/.test(state)) {
    throw new Error("Invalid Instagram OAuth callback");
  }

  const savedState = await OAuthState.findOneAndDelete({
    stateHash: hashState(state),
    provider: "INSTAGRAM",
    expiresAt: { $gt: new Date() }
  });

  if (!savedState) {
    throw new Error("OAuth state expired or already used. Please reconnect Instagram.");
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error("Meta app credentials are not configured");
  }

  const exchange = await axios.get(`${graph()}/oauth/access_token`, {
    params: {
  client_id: appId,
  client_secret: appSecret,
  redirect_uri: process.env.META_IG_REDIRECT_URI,
  code
},
    timeout: 20000
  });

  const token = exchange.data.access_token;
  if (!token) throw new Error("Meta did not return an access token");

  const accountsResponse = await axios.get(
    `${graph()}/me/assigned_instagram_accounts`,
    {
      params: {
        fields: "id,username",
        access_token: token
      },
      timeout: 20000
    }
  );

  const account = accountsResponse.data.data?.[0];

  if (!account?.id) {
    throw new Error("No Instagram account was shared. Check the Meta configuration and Instagram asset permissions.");
  }

  const expiry = exchange.data.expires_in
    ? new Date(Date.now() + Number(exchange.data.expires_in) * 1000)
    : null;

  await ChannelConnection.findOneAndUpdate(
    {
      businessId: savedState.businessId,
      channel: "INSTAGRAM"
    },
    {
      $set: {
        instagramAccountId: String(account.id),
        accountId: String(account.id),
        apiHost: "graph.facebook.com",
        accessTokenEncrypted: encryptToken(token),
        connected: true,
        connectedAt: new Date(),
        tokenExpiresAt: expiry,
        lastError: ""
      }
    },
    {
      upsert: true,
      new: true,
      runValidators: true
    }
  );

  return savedState.businessId;
}

async function refreshInstagramToken(businessId) {
  const connection = await ChannelConnection.findOne({
    businessId,
    channel: "INSTAGRAM",
    connected: true
  }).select("+accessTokenEncrypted");

  if (!connection?.accessTokenEncrypted) {
    throw new Error("Instagram is not connected");
  }

  const token = decryptToken(connection.accessTokenEncrypted);
  const accountId = connection.instagramAccountId || connection.accountId;

  const result = await axios.get(`${graph()}/${accountId}`, {
    params: {
      fields: "id,username",
      access_token: token
    },
    timeout: 20000
  });

  return {
    connected: true,
    verified: true,
    account: result.data,
    message: "Unified Login connection verified"
  };
}

module.exports = {
  instagramAuthorizationUrl,
  instagramCallback,
  refreshInstagramToken
};

