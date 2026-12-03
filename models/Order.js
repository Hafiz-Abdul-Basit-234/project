const mongoose=require("mongoose");
const itemSchema=new mongoose.Schema({product:{type:mongoose.Schema.Types.ObjectId,ref:"Product"},name:String,quantity:{type:Number,min:1},unitPrice:{type:Number,min:0},lineTotal:{type:Number,min:0}},{_id:false});
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:"Customer",default:null},
 customerName:{type:String,required:true},
 customerPhone:{type:String,default:""},
 items:{type:[itemSchema],validate:v=>v.length>0},
 subtotal:{type:Number,required:true,min:0},
 total:{type:Number,required:true,min:0},
 status:{type:String,enum:["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED","RETURNED"],default:"PENDING"},
 source:{type:String,enum:["DASHBOARD","WHATSAPP","INSTAGRAM","AI"],default:"DASHBOARD"},
 notes:{type:String,default:""}
},{timestamps:true});
module.exports=mongoose.model("Order",schema);
