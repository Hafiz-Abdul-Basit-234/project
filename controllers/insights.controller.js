const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const Lead = require("../models/Lead");
const Task = require("../models/Task");
const Expense = require("../models/Expense");

exports.profit = async (req,res) => {
  const days=Math.min(Math.max(Number(req.query.days)||30,1),365);
  const from=new Date(Date.now()-days*86400000);
  const businessId=new mongoose.Types.ObjectId(req.businessId);
  const [sales, expenseRows] = await Promise.all([
    Order.aggregate([
      {$match:{businessId,createdAt:{$gte:from},status:{$nin:["CANCELLED","RETURNED"]}}},
      {$unwind:"$items"},
      {$lookup:{from:"products",localField:"items.product",foreignField:"_id",as:"product"}},
      {$unwind:{path:"$product",preserveNullAndEmptyArrays:true}},
      {$group:{_id:null,revenue:{$sum:"$items.lineTotal"},costOfGoods:{$sum:{$multiply:["$items.quantity",{$ifNull:["$items.costPrice",{$ifNull:["$product.costPrice",0]}]}]}},orderIds:{$addToSet:"$_id"}}},
      {$project:{_id:0,revenue:1,costOfGoods:1,orderCount:{$size:"$orderIds"}}}
    ]),
    Expense.aggregate([
      {$match:{businessId,incurredAt:{$gte:from}}},
      {$group:{_id:"$category",amount:{$sum:"$amount"}}},
      {$sort:{amount:-1}}
    ])
  ]);
  const s=sales[0]||{revenue:0,costOfGoods:0,orderCount:0};
  const e=expenseRows.reduce((sum,row)=>sum+row.amount,0);
  const grossProfit=s.revenue-s.costOfGoods;
  res.json({success:true,data:{periodDays:days,revenue:s.revenue,costOfGoods:s.costOfGoods,grossProfit,operatingExpenses:e,estimatedNetProfit:grossProfit-e,orderCount:s.orderCount,marginPercent:s.revenue?Number((grossProfit/s.revenue*100).toFixed(2)):0,expenseBreakdown:expenseRows.map(row=>({category:row._id,amount:row.amount})),note:"Historical orders without a matching product cost are calculated with zero cost. Record expenses separately; this is an estimate, not accounting advice."}});
};

exports.health = async (req,res) => {
  const now=new Date(), businessId=req.businessId;
  const [lowStock,overdueTasks,staleLeads,oldPendingOrders,inactiveCustomers,openTasks]=await Promise.all([
    Product.find({businessId,isActive:true,$expr:{$lte:["$stock","$lowStockThreshold"]}}).select("name stock lowStockThreshold").limit(100),
    Task.find({businessId,status:{$in:["OPEN","IN_PROGRESS"]},dueAt:{$lt:now}}).select("title type dueAt customer lead").limit(100),
    Lead.find({businessId,status:{$nin:["WON","LOST"]},updatedAt:{$lt:new Date(Date.now()-7*86400000)}}).select("name status updatedAt").limit(100),
    Order.find({businessId,status:"PENDING",createdAt:{$lt:new Date(Date.now()-24*3600000)}}).select("customerName total createdAt").limit(100),
    Customer.countDocuments({businessId,isArchived:false,lastContactAt:{$lt:new Date(Date.now()-30*86400000)}}),
    Task.countDocuments({businessId,status:{$in:["OPEN","IN_PROGRESS"]}})
  ]);
  const insights=[];
  if(lowStock.length) insights.push({severity:"HIGH",code:"LOW_STOCK",count:lowStock.length,title:"Products need restocking",recommendation:"Review low-stock products and plan replenishment.",items:lowStock});
  if(overdueTasks.length) insights.push({severity:"HIGH",code:"OVERDUE_TASKS",count:overdueTasks.length,title:"Customer commitments are overdue",recommendation:"Complete or reschedule overdue tasks.",items:overdueTasks});
  if(staleLeads.length) insights.push({severity:"MEDIUM",code:"STALE_LEADS",count:staleLeads.length,title:"Leads need attention",recommendation:"Contact these leads and update their pipeline stage.",items:staleLeads});
  if(oldPendingOrders.length) insights.push({severity:"MEDIUM",code:"OLD_PENDING_ORDERS",count:oldPendingOrders.length,title:"Orders are awaiting confirmation",recommendation:"Review pending orders and contact customers.",items:oldPendingOrders});
  if(inactiveCustomers) insights.push({severity:"LOW",code:"CUSTOMER_REENGAGEMENT",count:inactiveCustomers,title:"Customers may need re-engagement",recommendation:"Review inactive customers and create approved follow-up campaigns."});
  res.json({success:true,data:{healthStatus:insights.some(x=>x.severity==="HIGH")?"ATTENTION_REQUIRED":insights.length?"NEEDS_REVIEW":"HEALTHY",generatedAt:now,openTasks,insights}});
};

exports.demandForecast = async (req,res) => {
  const days=Math.min(Math.max(Number(req.query.days)||30,7),180);
  const from=new Date(Date.now()-days*86400000);
  const businessId=new mongoose.Types.ObjectId(req.businessId);
  const [products,sold]=await Promise.all([
    Product.find({businessId,isActive:true}).select("name sku stock lowStockThreshold price").limit(500).lean(),
    Order.aggregate([
      {$match:{businessId,createdAt:{$gte:from},status:{$nin:["CANCELLED","RETURNED"]}}},
      {$unwind:"$items"},{$group:{_id:"$items.product",unitsSold:{$sum:"$items.quantity"}}}
    ])
  ]);
  const salesMap=new Map(sold.map(x=>[String(x._id),x.unitsSold]));
  const data=products.map(p=>{
    const unitsSold=salesMap.get(String(p._id))||0;
    const dailyRate=unitsSold/days;
    const estimatedDaysLeft=dailyRate>0?Math.floor(p.stock/dailyRate):null;
    return {productId:p._id,name:p.name,sku:p.sku,stock:p.stock,unitsSoldInPeriod:unitsSold,averageUnitsPerDay:Number(dailyRate.toFixed(2)),estimatedDaysUntilStockout:estimatedDaysLeft,recommendation:p.stock<=p.lowStockThreshold?"RESTOCK_NOW":estimatedDaysLeft!==null&&estimatedDaysLeft<=14?"PLAN_RESTOCK":"STOCK_OK"};
  }).sort((a,b)=>(a.estimatedDaysUntilStockout??999999)-(b.estimatedDaysUntilStockout??999999));
  res.json({success:true,data:{periodDays:days,method:"Simple historical sales-rate estimate; not a guaranteed prediction.",products:data}});
};

exports.summary = async (req,res) => {
  const [orders,revenue,products,customers,leads,openTasks,byStatus]=await Promise.all([
    Order.countDocuments({businessId:req.businessId}),
    Order.aggregate([{$match:{businessId:new mongoose.Types.ObjectId(req.businessId),status:{$nin:["CANCELLED","RETURNED"]}}},{$group:{_id:null,total:{$sum:"$total"}}}]),
    Product.countDocuments({businessId:req.businessId,isActive:true}),
    Customer.countDocuments({businessId:req.businessId,isArchived:false}),
    Lead.countDocuments({businessId:req.businessId}),
    Task.countDocuments({businessId:req.businessId,status:{$in:["OPEN","IN_PROGRESS"]}}),
    Order.aggregate([{$match:{businessId:new mongoose.Types.ObjectId(req.businessId)}},{$group:{_id:"$status",count:{$sum:1}}}])
  ]);
  res.json({success:true,data:{orders,revenue:revenue[0]?.total||0,products,customers,leads,openTasks,ordersByStatus:byStatus}});
};

exports.createExpense = async(req,res)=>{
  const {title,category="OTHER",amount,incurredAt,notes="",order=null}=req.body;
  if(!String(title||"").trim()||!Number.isFinite(Number(amount))||Number(amount)<0) return res.status(400).json({success:false,message:"Valid title and non-negative amount are required"});
  if(order && !await Order.exists({_id:order,businessId:req.businessId})) return res.status(400).json({success:false,message:"Order not found in this business"});
  const expense=await Expense.create({businessId:req.businessId,title,category,amount,incurredAt,notes,order});
  res.status(201).json({success:true,data:expense});
};
exports.listExpenses = async(req,res)=>{
  const data=await Expense.find({businessId:req.businessId}).sort({incurredAt:-1}).limit(300);
  res.json({success:true,count:data.length,data});
};
exports.deleteExpense = async(req,res)=>{
  const expense=await Expense.findOneAndDelete({_id:req.params.id,businessId:req.businessId});
  if(!expense) return res.status(404).json({success:false,message:"Expense not found"});
  res.json({success:true,message:"Expense deleted"});
};

exports.dailySummary = async(req,res)=>{
  const start=new Date(); start.setUTCHours(0,0,0,0);
  const end=new Date(start.getTime()+86400000);
  const businessId=new mongoose.Types.ObjectId(req.businessId);
  const [orders,sales,pending,lowStock,overdueTasks]=await Promise.all([
    Order.countDocuments({businessId,createdAt:{$gte:start,$lt:end}}),
    Order.aggregate([{$match:{businessId,createdAt:{$gte:start,$lt:end},status:{$nin:["CANCELLED","RETURNED"]}}},{$group:{_id:null,total:{$sum:"$total"}}}]),
    Order.countDocuments({businessId,status:"PENDING"}),
    Product.countDocuments({businessId,isActive:true,$expr:{$lte:["$stock","$lowStockThreshold"]}}),
    Task.countDocuments({businessId,status:{$in:["OPEN","IN_PROGRESS"]},dueAt:{$lt:new Date()}})
  ]);
  res.json({success:true,data:{date:start.toISOString().slice(0,10),timezone:"UTC",ordersCreated:orders,salesValue:sales[0]?.total||0,pendingOrders:pending,lowStockProducts:lowStock,overdueTasks}});
};
