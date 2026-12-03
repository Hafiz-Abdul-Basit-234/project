const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { encryptToken, decryptToken } = require("../services/encryption.service");
test("channel access tokens round-trip with AES-256-GCM", () => {
  const previous = process.env.TOKEN_ENCRYPTION_KEY;
  process.env.TOKEN_ENCRYPTION_KEY = crypto.randomBytes(32).toString("base64");
  try {
    const encrypted = encryptToken("sample-meta-token");
    assert.notEqual(encrypted, "sample-meta-token");
    assert.equal(decryptToken(encrypted), "sample-meta-token");
    const [iv, tag, data] = encrypted.split(".");
    const alteredTag = (tag[0] === "A" ? "B" : "A") + tag.slice(1);
    assert.throws(() => decryptToken([iv, alteredTag, data].join(".")));
  } finally {
    if (previous === undefined) delete process.env.TOKEN_ENCRYPTION_KEY;
    else process.env.TOKEN_ENCRYPTION_KEY = previous;
  }
});
