const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { sendChannelText } = require("../services/meta.service");
const { recordActivity } = require("../services/customer-memory.service");
const Task = require("../models/Task");
exports.list = async (req, res) => {
  const data = await Conversation.find({ businessId: req.businessId }).sort({ updatedAt: -1 }).limit(100);
  res.json({ success: true, data });
};
exports.messages = async (req, res) => {
  const c = await Conversation.findOne({ _id: req.params.id, businessId: req.businessId });
  if (!c) return res.status(404).json({ success: false, message: "Conversation not found" });
  const data = await Message.find({ businessId: req.businessId, conversation: c._id }).sort({ createdAt: 1 }).limit(300);
  res.json({ success: true, data });
};
exports.reply = async (req, res) => {
  const c = await Conversation.findOne({ _id: req.params.id, businessId: req.businessId });
  if (!c) return res.status(404).json({ success: false, message: "Conversation not found" });
  if (typeof req.body.text !== "string" || !req.body.text.trim()) return res.status(400).json({ success: false, message: "Message text required" });
  const text = req.body.text.trim();
  const metaResult = await sendChannelText({ businessId: req.businessId, channel: c.channel, recipientId: c.externalUserId, text, conversation: c });
  const m = await Message.create({ businessId: req.businessId, conversation: c._id, direction: "OUTBOUND", text, externalMessageId: metaResult.messages?.[0]?.id || metaResult.message_id || undefined, sentBy: "BUSINESS", deliveryStatus: "SENT" });
  await recordActivity({businessId:req.businessId,customer:c.customer,type:"MESSAGE",title:"Manual business reply",description:text,createdBy:req.user._id});
  c.lastMessage = text;
  c.humanTakeover = true;
  c.aiEnabled = false;
  await c.save();
  res.status(201).json({ success: true, data: m, meta: metaResult });
};
exports.setAiMode = async (req, res) => {
  if (typeof req.body.aiEnabled !== "boolean") return res.status(400).json({ success: false, message: "aiEnabled must be true or false" });
  const c = await Conversation.findOneAndUpdate({ _id: req.params.id, businessId: req.businessId }, { $set: { aiEnabled: req.body.aiEnabled, humanTakeover: !req.body.aiEnabled } }, { new: true });
  if (!c) return res.status(404).json({ success: false, message: "Conversation not found" });
  res.json({ success: true, data: c });
};

exports.createPromise = async(req,res)=>{
  const c=await Conversation.findOne({_id:req.params.id,businessId:req.businessId});
  if(!c) return res.status(404).json({success:false,message:"Conversation not found"});
  const title=String(req.body.title||"").trim();
  const dueAt=req.body.dueAt?new Date(req.body.dueAt):null;
  if(!title||!dueAt||Number.isNaN(dueAt.getTime())) return res.status(400).json({success:false,message:"A promise title and valid dueAt date are required"});
  const task=await Task.create({businessId:req.businessId,title,description:req.body.description||"",type:"PROMISE",priority:req.body.priority||"MEDIUM",dueAt,customer:c.customer,source:"MANUAL",createdBy:req.user._id});
  await recordActivity({businessId:req.businessId,customer:c.customer,type:"PROMISE",title,description:req.body.description||"",createdBy:req.user._id});
  res.status(201).json({success:true,data:task,message:"Customer promise saved to the Promise Tracker"});
};
