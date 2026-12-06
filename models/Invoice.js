const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 order:{type:mongoose.Schema.Types.ObjectId,ref:"Order",required:true},
 invoiceNumber:{type:String,required:true},
 customerName:{type:String,required:true},
 customerPhone:{type:String,default:""},
 items:{type:Array,default:[]},
 subtotal:{type:Number,required:true},
 discount:{type:Number,default:0},
 deliveryFee:{type:Number,default:0},
 total:{type:Number,required:true},
 currency:{type:String,default:"PKR"},
 issuedAt:{type:Date,default:Date.now}
},{timestamps:true});
schema.index({businessId:1,order:1},{unique:true});
schema.index({businessId:1,invoiceNumber:1},{unique:true});
module.exports=mongoose.model("Invoice",schema);
