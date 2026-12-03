const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Business = require("../models/Business");

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) return res.status(401).json({ success:false, message:"Authentication required" });
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return res.status(401).json({ success:false, message:"Account not found or inactive" });
    req.user = user;
    req.businessId = user.businessId ? String(user.businessId) : null;
    next();
  } catch (e) { res.status(401).json({ success:false, message:"Invalid or expired token" }); }
}
const authorize = (...roles) => (req,res,next) =>
  req.user && roles.includes(req.user.role) ? next() : res.status(403).json({success:false,message:"Permission denied"});
const requireBusiness = async (req, res, next) => {
  if (req.user?.role !== "USER" || !req.businessId) {
    return res.status(403).json({ success: false, message: "Business account required" });
  }
  const business = await Business.findOne({ _id: req.businessId, owner: req.user._id, isActive: true });
  if (!business) {
    return res.status(403).json({ success: false, message: "Business account is inactive or unavailable" });
  }
  req.business = business;
  next();
};
module.exports = { protect, authorize, requireBusiness };
