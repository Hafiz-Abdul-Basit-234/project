const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 title:{type:String,required:true,trim:true,maxlength:100},
 shortcut:{type:String,trim:true,lowercase:true,default:""},
 text:{type:String,required:true,trim:true,maxlength:2000},
 category:{type:String,default:"GENERAL"},
 isActive:{type:Boolean,default:true}
},{timestamps:true});
schema.index({businessId:1,shortcut:1},{unique:true,partialFilterExpression:{shortcut:{$type:"string",$gt:""}}});
module.exports=mongoose.model("QuickReply",schema);
