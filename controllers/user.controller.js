const Business=require("../models/Business");
exports.profile=async(req,res)=>res.json({success:true,data:{id:req.user._id,name:req.user.name,email:req.user.email,role:req.user.role,businessId:req.user.businessId}});
exports.adminDashboard=async(req,res)=>{const [users,businesses]=await Promise.all([require("../models/User").countDocuments({role:"USER"}),Business.countDocuments()]);res.json({success:true,data:{users,businesses}})};
