const oauth = require("../services/meta-oauth.service");
exports.instagramCallback = async (req, res) => {
  if (req.query.error) return res.status(400).send("Instagram connection was cancelled or denied. You can close this page and try again.");
  if (!req.query.code || !req.query.state) return res.status(400).send("Instagram OAuth code/state is missing.");
  try {
    await oauth.instagramCallback({ code: req.query.code, state: req.query.state });
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim();
    res.redirect(`${clientUrl}/settings/integrations?instagram=connected`);
  } catch (error) {
    console.error("Instagram OAuth callback failed:", error.response?.data || error.message);
    res.status(400).send("Instagram connection failed. Check app setup and redirect URI, then retry.");
  }
};
