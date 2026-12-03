const r = require("express").Router();
const webhooks = require("../controllers/webhooks.controller");
r.get("/:channel", webhooks.verify);
r.post("/:channel", webhooks.receive);
module.exports = r;
