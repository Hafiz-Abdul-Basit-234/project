const mongoose = require("mongoose");
module.exports = (req,res,next) => {
  const id = req.params.id;
  if (id && !mongoose.isValidObjectId(id)) return res.status(400).json({success:false,message:"Invalid ID"});
  next();
};
