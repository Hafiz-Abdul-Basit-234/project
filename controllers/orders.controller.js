const Order = require("../models/Order");
const OrderService = require("../services/orders.service");
const { runWorkflows } = require("../services/workflow.service");
const Product = require("../models/Product");
exports.create = async (req, res) => {
  if (!req.body.customerName?.trim() && !req.body.customerId) return res.status(400).json({ success: false, message: "Customer name or customerId is required" });
  const order = await OrderService.createPendingOrder({ businessId: req.businessId, data: req.body, userId: req.user._id });
  await runWorkflows({ businessId:req.businessId, trigger:"ORDER_CREATED", eventKey:`order-created:${order._id}`, customer:order.customer, order:order._id });
  res.status(201).json({ success: true, data: order, message: "Order created as PENDING. Confirm it to reserve stock." });
};
exports.list = async (req, res) => { const rows = await Order.find({ businessId: req.businessId }).sort({ createdAt: -1 }).limit(200); res.json({ success: true, count: rows.length, data: rows }); };
exports.get = async (req, res) => { const order = await Order.findOne({ _id: req.params.id, businessId: req.businessId }); if (!order) return res.status(404).json({ success: false, message: "Order not found" }); res.json({ success: true, data: order }); };
exports.payment = async (req,res)=>{
  const allowed=["paymentStatus","paymentMethod","paymentReference","paymentProofUrl"];
  const update={}; for(const key of allowed) if(req.body[key]!==undefined) update[key]=req.body[key];
  if(update.paymentProofUrl && (!/^https:\/\//i.test(update.paymentProofUrl))) return res.status(400).json({success:false,message:"paymentProofUrl must be an HTTPS URL"});
  const order=await Order.findOneAndUpdate({_id:req.params.id,businessId:req.businessId},{$set:update},{new:true,runValidators:true});
  if(!order) return res.status(404).json({success:false,message:"Order not found"});
  res.json({success:true,data:order});
};
exports.shipping = async(req,res)=>{
  const allowed=["courierProvider","trackingNumber","trackingUrl","shippedAt","deliveredAt"];
  const update={}; for(const key of allowed) if(req.body[key]!==undefined) update[key]=req.body[key];
  if(update.trackingUrl && !/^https:\/\//i.test(update.trackingUrl)) return res.status(400).json({success:false,message:"trackingUrl must be an HTTPS URL"});
  const order=await Order.findOneAndUpdate({_id:req.params.id,businessId:req.businessId},{$set:update},{new:true,runValidators:true});
  if(!order) return res.status(404).json({success:false,message:"Order not found"});
  res.json({success:true,data:order});
};
exports.status = async (req, res) => {
  const order = await OrderService.setOrderStatus({ businessId: req.businessId, orderId: req.params.id, status: req.body.status, userId: req.user._id });
  const trigger = order.status==="CONFIRMED"?"ORDER_CONFIRMED":order.status==="DELIVERED"?"ORDER_DELIVERED":null;
  if(trigger) await runWorkflows({businessId:req.businessId,trigger,eventKey:`${trigger.toLowerCase()}:${order._id}`,customer:order.customer,order:order._id});
  if(["CONFIRMED","PROCESSING","SHIPPED","DELIVERED"].includes(order.status)){
    const productIds=order.items.map(item=>item.product);
    const low=await Product.find({businessId:req.businessId,_id:{$in:productIds},$expr:{$lte:["$stock","$lowStockThreshold"]}}).select("_id stock");
    for(const product of low) await runWorkflows({businessId:req.businessId,trigger:"LOW_STOCK",eventKey:`low-stock:${product._id}:order:${order._id}`,customer:order.customer,order:order._id});
  }
  res.json({ success: true, data: order });
};
