const Order=require("../models/Order");
const Invoice=require("../models/Invoice");
const Business=require("../models/Business");
exports.createFromOrder=async(req,res)=>{
 const order=await Order.findOne({_id:req.params.orderId,businessId:req.businessId});
 if(!order) return res.status(404).json({success:false,message:"Order not found"});
 const business=await Business.findById(req.businessId).select("currency name phone email address");
 const invoiceNumber=`INV-${new Date().toISOString().slice(0,10).replace(/-/g,"")}-${String(order._id).slice(-6).toUpperCase()}`;
 const invoice=await Invoice.findOneAndUpdate({businessId:req.businessId,order:order._id},{
  $setOnInsert:{businessId:req.businessId,order:order._id,invoiceNumber,customerName:order.customerName,customerPhone:order.customerPhone,items:order.items.map(i=>({name:i.name,quantity:i.quantity,unitPrice:i.unitPrice,lineTotal:i.lineTotal})),subtotal:order.subtotal,discount:order.discount,deliveryFee:order.deliveryFee,total:order.total,currency:business?.currency||"PKR"}
 },{upsert:true,new:true,setDefaultsOnInsert:true});
 res.status(201).json({success:true,data:{invoice,business:{name:business?.name,phone:business?.phone,email:business?.email,address:business?.address}},message:"Invoice data prepared. Render or export it as PDF in the frontend."});
};
exports.list=async(req,res)=>{
 const data=await Invoice.find({businessId:req.businessId}).sort({issuedAt:-1}).limit(200);
 res.json({success:true,data});
};
