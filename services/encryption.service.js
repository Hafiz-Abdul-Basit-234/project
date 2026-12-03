const crypto = require("crypto");
function getKey() {
  const raw = process.env.TOKEN_ENCRYPTION_KEY || "";
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32 || key.toString("base64") !== raw) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be base64 for exactly 32 random bytes");
  }
  return key;
}
function encryptToken(token) {
  if (!token || typeof token !== "string") throw new Error("A token is required");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64"), tag.toString("base64"), encrypted.toString("base64")].join(".");
}
function decryptToken(payload) {
  if (!payload) throw new Error("Encrypted token is missing");
  const parts = payload.split(".");
  if (parts.length !== 3) throw new Error("Encrypted token format is invalid");
  const [iv64, tag64, data64] = parts;
  const iv = Buffer.from(iv64, "base64");
  const tag = Buffer.from(tag64, "base64");
  const encrypted = Buffer.from(data64, "base64");
  if (iv.length !== 12 || tag.length !== 16 || !encrypted.length) throw new Error("Encrypted token format is invalid");
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}
module.exports = { encryptToken, decryptToken };
