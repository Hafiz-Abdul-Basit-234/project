const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 user:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 title:{type:String,required:true},
 message:{type:String,required:true},
 type:{type:String,default:"GENERAL"},
 readAt:{type:Date,default:null},
 relatedId:{type:mongoose.Schema.Types.ObjectId,default:null}
},{timestamps:true});
module.exports=mongoose.model("Notification",schema);
