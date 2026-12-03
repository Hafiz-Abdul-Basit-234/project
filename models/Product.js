const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 category:{type:mongoose.Schema.Types.ObjectId,ref:"Category",default:null},
 name:{type:String,required:true,trim:true,maxlength:160},
 sku:{type:String,trim:true},
 description:{type:String,default:""},
 price:{type:Number,required:true,min:0},
 costPrice:{type:Number,default:0,min:0},
 stock:{type:Number,default:0,min:0},
 lowStockThreshold:{type:Number,default:5,min:0},
 imageUrl:{type:String,default:""},
 isActive:{type:Boolean,default:true}
},{timestamps:true});
schema.index({businessId:1,sku:1},{unique:true,partialFilterExpression:{sku:{$type:"string",$gt:""}}});
module.exports=mongoose.model("Product",schema);
