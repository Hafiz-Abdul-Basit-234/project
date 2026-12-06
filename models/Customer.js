const mongoose = require("mongoose");
const schema = new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 name:{type:String,required:true,trim:true,maxlength:120},
 phone:{type:String,trim:true,default:""},
 email:{type:String,lowercase:true,trim:true,default:""},
 address:{type:String,trim:true,default:""},
 notes:{type:String,default:""},
 tags:{type:[String],default:[]},
 preferences:{type:[String],default:[]},
 source:{type:String,enum:["WHATSAPP","INSTAGRAM","WEBSITE","REFERRAL","WALK_IN","MANUAL","OTHER"],default:"MANUAL"},
 sourceDetail:{type:String,trim:true,default:"",maxlength:160},
 campaign:{type:String,trim:true,default:"",maxlength:160},
 lastContactAt:{type:Date,default:null},
 isArchived:{type:Boolean,default:false}
},{timestamps:true});
schema.index({businessId:1,phone:1});
schema.index({businessId:1,email:1});
module.exports=mongoose.model("Customer",schema);
