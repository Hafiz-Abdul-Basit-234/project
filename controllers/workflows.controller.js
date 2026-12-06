const Workflow=require("../models/Workflow");
const WorkflowRun=require("../models/WorkflowRun");
const allowed=["name","description","trigger","action","taskTitle","delayMinutes","isActive"];
exports.list=async(req,res)=>{
 const data=await Workflow.find({businessId:req.businessId}).sort({createdAt:-1}).limit(200);
 res.json({success:true,data});
};
exports.create=async(req,res)=>{
 const data={businessId:req.businessId};
 for(const k of allowed) if(req.body[k]!==undefined) data[k]=req.body[k];
 if(!data.name||!data.trigger||!data.action) return res.status(400).json({success:false,message:"name, trigger and action are required"});
 const workflow=await Workflow.create(data);
 res.status(201).json({success:true,data:workflow});
};
exports.update=async(req,res)=>{
 const update={}; for(const k of allowed) if(req.body[k]!==undefined) update[k]=req.body[k];
 const workflow=await Workflow.findOneAndUpdate({_id:req.params.id,businessId:req.businessId},{$set:update},{new:true,runValidators:true});
 if(!workflow) return res.status(404).json({success:false,message:"Workflow not found"});
 res.json({success:true,data:workflow});
};
exports.remove=async(req,res)=>{
 const workflow=await Workflow.findOneAndDelete({_id:req.params.id,businessId:req.businessId});
 if(!workflow) return res.status(404).json({success:false,message:"Workflow not found"});
 res.json({success:true,message:"Workflow deleted"});
};
exports.runs=async(req,res)=>{
 const data=await WorkflowRun.find({businessId:req.businessId}).sort({createdAt:-1}).limit(100).populate("workflow","name trigger action");
 res.json({success:true,data});
};
