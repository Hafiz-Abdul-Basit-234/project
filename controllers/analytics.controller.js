const Order=require("../models/Order"),Product=require("../models/Product"),Customer=require("../models/Customer");
exports.summary=async(req,res)=>{
 const match={businessId:req.user.businessId};
 const [orders,revenue,products,customers,byStatus]=await Promise.all([
  Order.countDocuments(match),
  Order.aggregate([{ $match:{...match,status:{$nin:["CANCELLED","RETURNED"]}}},{ $group:{_id:null,total:{$sum:"$total"}}}]),
  Product.countDocuments(match),Customer.countDocuments(match),
  Order.aggregate([{ $match:match},{ $group:{_id:"$status",count:{$sum:1}}}])
 ]);
 res.json({success:true,data:{orders,revenue:revenue[0]?.total||0,products,customers,ordersByStatus:byStatus}});
};
