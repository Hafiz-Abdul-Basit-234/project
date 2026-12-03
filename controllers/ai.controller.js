const ai = require("../services/ai.service");
exports.reply = async (req, res) => {
  if (!req.body.conversationId || typeof req.body.message !== "string" || !req.body.message.trim()) {
    return res.status(400).json({ success: false, message: "conversationId and message are required" });
  }
  const result = await ai.handleCustomerMessage({ businessId: req.businessId, conversationId: req.body.conversationId, message: req.body.message.trim() });
  res.json({ success: true, data: result });
};
