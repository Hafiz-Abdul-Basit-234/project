const QuickReply=require("../models/QuickReply");
const fields=["title","shortcut","text","category","isActive"];
exports.list=async(req,res)=>{
 const data=await QuickReply.find({businessId:req.businessId}).sort({title:1}).limit(200);
 res.json({success:true,data});
};
exports.create=async(req,res)=>{
 if(!String(req.body.title||"").trim()||!String(req.body.text||"").trim()) return res.status(400).json({success:false,message:"title and text are required"});
 const data={businessId:req.businessId}; for(const k of fields) if(req.body[k]!==undefined) data[k]=req.body[k];
 const item=await QuickReply.create(data);
 res.status(201).json({success:true,data:item});
};
exports.update=async(req,res)=>{
 const update={}; for(const k of fields) if(req.body[k]!==undefined) update[k]=req.body[k];
 const item=await QuickReply.findOneAndUpdate({_id:req.params.id,businessId:req.businessId},{$set:update},{new:true,runValidators:true});
 if(!item) return res.status(404).json({success:false,message:"Quick reply not found"});
 res.json({success:true,data:item});
};
exports.remove=async(req,res)=>{
 const item=await QuickReply.findOneAndDelete({_id:req.params.id,businessId:req.businessId});
 if(!item) return res.status(404).json({success:false,message:"Quick reply not found"});
 res.json({success:true,message:"Quick reply deleted"});
};
