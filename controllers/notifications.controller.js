const Notification=require("../models/Notification");
exports.list=async(req,res)=>{const data=await Notification.find({businessId:req.businessId,user:req.user._id}).sort({createdAt:-1}).limit(100);res.json({success:true,data});};
exports.read=async(req,res)=>{const n=await Notification.findOneAndUpdate({_id:req.params.id,businessId:req.businessId,user:req.user._id},{$set:{readAt:new Date()}},{new:true});if(!n)return res.status(404).json({success:false,message:"Notification not found"});res.json({success:true,data:n});};
