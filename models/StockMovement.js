const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 product:{type:mongoose.Schema.Types.ObjectId,ref:"Product",required:true},
 type:{type:String,enum:["IN","OUT","ADJUSTMENT"],required:true},
 quantity:{type:Number,required:true,min:1},
 note:{type:String,default:""},
 createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"}
},{timestamps:true});
module.exports=mongoose.model("StockMovement",schema);
