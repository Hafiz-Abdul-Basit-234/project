const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 name:{type:String,required:true,trim:true,maxlength:120},
 phone:{type:String,trim:true,default:""},
 email:{type:String,lowercase:true,trim:true,default:""},
 address:{type:String,trim:true,default:""},
 notes:{type:String,default:""}
},{timestamps:true});
schema.index({businessId:1,phone:1});
module.exports=mongoose.model("Customer",schema);
