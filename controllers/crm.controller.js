const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const Customer = require("../models/Customer");
const Task = require("../models/Task");
const Activity = require("../models/Activity");
const Order = require("../models/Order");
const Conversation = require("../models/Conversation");
const { runWorkflows } = require("../services/workflow.service");

function validId(id) { return mongoose.isValidObjectId(id); }
exports.listLeads = async (req, res) => {
  const filter = { businessId: req.businessId };
  if (req.query.status) filter.status = req.query.status;
  const data = await Lead.find(filter).sort({ updatedAt: -1 }).limit(200);
  res.json({ success: true, count: data.length, data });
};
exports.createLead = async (req, res) => {
  const { name, phone = "", email = "", company = "", source = "MANUAL", sourceDetail = "", campaign = "", estimatedValue = 0, notes = "", nextFollowUpAt = null } = req.body;
  if (!String(name || "").trim()) return res.status(400).json({ success: false, message: "Lead name is required" });
  if (!Number.isFinite(Number(estimatedValue)) || Number(estimatedValue) < 0) return res.status(400).json({ success: false, message: "estimatedValue must be a non-negative number" });
  const lead = await Lead.create({ businessId: req.businessId, name, phone, email, company, source, sourceDetail, campaign, estimatedValue, notes, nextFollowUpAt });
  await Activity.create({ businessId: req.businessId, lead: lead._id, type: "SYSTEM", title: "Lead created", createdBy: req.user._id });
  await runWorkflows({ businessId: req.businessId, trigger: "LEAD_CREATED", eventKey: `lead:${lead._id}`, lead: lead._id });
  res.status(201).json({ success: true, data: lead });
};
exports.updateLead = async (req, res) => {
  const allowed = ["name","phone","email","company","source","sourceDetail","campaign","status","estimatedValue","notes","nextFollowUpAt","lastContactAt"];
  const update = {};
  for (const key of allowed) if (req.body[key] !== undefined) update[key] = req.body[key];
  if (update.estimatedValue !== undefined && (!Number.isFinite(Number(update.estimatedValue)) || Number(update.estimatedValue) < 0)) return res.status(400).json({ success:false, message:"estimatedValue must be non-negative" });
  const lead = await Lead.findOneAndUpdate({ _id:req.params.id, businessId:req.businessId }, { $set:update }, { new:true, runValidators:true });
  if (!lead) return res.status(404).json({ success:false, message:"Lead not found" });
  res.json({ success:true, data:lead });
};
exports.deleteLead = async (req,res) => {
  const lead = await Lead.findOneAndDelete({ _id:req.params.id, businessId:req.businessId });
  if (!lead) return res.status(404).json({ success:false, message:"Lead not found" });
  res.json({ success:true, message:"Lead deleted" });
};
exports.convertLead = async (req,res) => {
  const lead = await Lead.findOne({ _id:req.params.id, businessId:req.businessId });
  if (!lead) return res.status(404).json({ success:false, message:"Lead not found" });
  if (lead.convertedCustomer) return res.status(409).json({ success:false, message:"Lead is already converted", data:{customerId:lead.convertedCustomer} });
  const customer = await Customer.create({
    businessId:req.businessId, name:lead.name, phone:lead.phone, email:lead.email,
    source:lead.source, sourceDetail:lead.sourceDetail, campaign:lead.campaign, notes:lead.notes
  });
  lead.status = "WON"; lead.convertedCustomer = customer._id; await lead.save();
  await Activity.create({ businessId:req.businessId, customer:customer._id, lead:lead._id, type:"SYSTEM", title:"Lead converted to customer", createdBy:req.user._id });
  res.status(201).json({ success:true, data:{lead, customer} });
};
exports.createTask = async (req,res) => {
  const { title, description="", type="GENERAL", priority="MEDIUM", dueAt=null, customer=null, lead=null, order=null } = req.body;
  if (!String(title || "").trim()) return res.status(400).json({success:false,message:"Task title is required"});
  for (const [label,id,Model] of [["customer",customer,Customer],["lead",lead,Lead],["order",order,Order]]) {
    if (id && (!validId(id) || !await Model.exists({_id:id,businessId:req.businessId}))) return res.status(400).json({success:false,message:`Invalid ${label} reference`});
  }
  const task = await Task.create({ businessId:req.businessId,title,description,type,priority,dueAt,customer,lead,order,createdBy:req.user._id });
  if (customer) await Activity.create({businessId:req.businessId,customer,type:type==="PROMISE"?"PROMISE":"FOLLOW_UP",title,description,createdBy:req.user._id});
  res.status(201).json({success:true,data:task});
};
exports.listTasks = async (req,res) => {
  const filter = { businessId:req.businessId };
  for (const key of ["status","type","priority"]) if (req.query[key]) filter[key]=req.query[key];
  const data = await Task.find(filter).sort({dueAt:1,createdAt:-1}).limit(300).populate("customer","name phone").populate("lead","name");
  res.json({success:true,count:data.length,data});
};
exports.updateTask = async (req,res) => {
  const allowed=["title","description","type","status","priority","dueAt"];
  const update={}; for(const key of allowed) if(req.body[key]!==undefined) update[key]=req.body[key];
  if(update.status==="DONE") update.completedAt=new Date();
  if(update.status && update.status!=="DONE") update.completedAt=null;
  const task=await Task.findOneAndUpdate({_id:req.params.id,businessId:req.businessId},{$set:update},{new:true,runValidators:true});
  if(!task) return res.status(404).json({success:false,message:"Task not found"});
  res.json({success:true,data:task});
};
exports.customerProfile = async (req,res) => {
  if (!validId(req.params.id)) return res.status(400).json({success:false,message:"Invalid customer ID"});
  const customer=await Customer.findOne({_id:req.params.id,businessId:req.businessId});
  if(!customer) return res.status(404).json({success:false,message:"Customer not found"});
  const [orders,conversations,tasks,activities]=await Promise.all([
    Order.find({businessId:req.businessId,customer:customer._id}).sort({createdAt:-1}).limit(50),
    Conversation.find({businessId:req.businessId,customer:customer._id}).select("channel status lastMessage lastInboundAt updatedAt").sort({updatedAt:-1}).limit(20),
    Task.find({businessId:req.businessId,customer:customer._id}).sort({dueAt:1}).limit(100),
    Activity.find({businessId:req.businessId,customer:customer._id}).sort({occurredAt:-1}).limit(100)
  ]);
  const totalSpent=orders.filter(o=>["CONFIRMED","PROCESSING","SHIPPED","DELIVERED"].includes(o.status)).reduce((s,o)=>s+o.total,0);
  res.json({success:true,data:{customer,orders,conversations,tasks,activities,metrics:{orderCount:orders.length,totalSpent,averageOrderValue:orders.length?totalSpent/orders.length:0}}});
};
exports.addCustomerNote = async(req,res)=>{
  const {text}=req.body;
  if(typeof text!=="string"||!text.trim()) return res.status(400).json({success:false,message:"Note text is required"});
  const customer=await Customer.findOne({_id:req.params.id,businessId:req.businessId});
  if(!customer) return res.status(404).json({success:false,message:"Customer not found"});
  await Activity.create({businessId:req.businessId,customer:customer._id,type:"NOTE",title:"Customer note",description:text.trim(),createdBy:req.user._id});
  res.status(201).json({success:true,message:"Note added"});
};
exports.comebackCandidates = async(req,res)=>{
  const days=Math.min(Math.max(Number(req.query.days)||30,7),365);
  const since=new Date(Date.now()-days*86400000);
  const recentOrders=await Order.aggregate([
    {$match:{businessId:new mongoose.Types.ObjectId(req.businessId),status:{$nin:["CANCELLED","RETURNED"]}}},
    {$group:{_id:"$customer",lastOrderAt:{$max:"$createdAt"},orderCount:{$sum:1},totalSpent:{$sum:"$total"}}},
    {$match:{_id:{$ne:null},lastOrderAt:{$lt:since}}},
    {$sort:{lastOrderAt:-1}},{$limit:200}
  ]);
  const ids=recentOrders.map(x=>x._id);
  const customers=await Customer.find({businessId:req.businessId,_id:{$in:ids},isArchived:false});
  const byId=new Map(recentOrders.map(x=>[String(x._id),x]));
  res.json({success:true,data:customers.map(c=>({customer:c,metrics:byId.get(String(c._id)),inactiveDays:Math.floor((Date.now()-byId.get(String(c._id)).lastOrderAt.getTime())/86400000)}))});
};

exports.customerSegments = async(req,res)=>{
  const businessId=new mongoose.Types.ObjectId(req.businessId);
  const orders=await Order.aggregate([
    {$match:{businessId,status:{$nin:["CANCELLED","RETURNED"]}}},
    {$group:{_id:"$customer",orderCount:{$sum:1},totalSpent:{$sum:"$total"},lastOrderAt:{$max:"$createdAt"}}}
  ]);
  const map=new Map(orders.filter(x=>x._id).map(x=>[String(x._id),x]));
  const customers=await Customer.find({businessId,isArchived:false}).limit(1000).lean();
  const now=Date.now();
  const data=customers.map(c=>{
    const m=map.get(String(c._id))||{orderCount:0,totalSpent:0,lastOrderAt:null};
    const inactiveDays=m.lastOrderAt?Math.floor((now-m.lastOrderAt.getTime())/86400000):null;
    let segment="NEW";
    if(m.orderCount>=5 || m.totalSpent>=100000) segment="VIP";
    else if(inactiveDays!==null && inactiveDays>=30) segment="INACTIVE";
    else if(m.orderCount>=2) segment="REPEAT";
    return {customer:c,segment,metrics:{orderCount:m.orderCount,totalSpent:m.totalSpent,lastOrderAt:m.lastOrderAt,inactiveDays}};
  });
  res.json({success:true,data});
};
