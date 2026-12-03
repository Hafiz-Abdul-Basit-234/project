const jwt = require("jsonwebtoken");
module.exports = (user) => jwt.sign(
  { id: user._id, role: user.role, businessId: user.businessId || null },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);
