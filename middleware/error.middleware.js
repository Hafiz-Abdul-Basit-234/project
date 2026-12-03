module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || (err.name === "ValidationError" || err.name === "CastError" ? 400 : err.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(err.response?.data || err);
  res.status(status).json({ success: false, message: status === 500 ? "Internal server error. Check server logs." : err.message });
};
