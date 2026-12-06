const mongoose=require("mongoose");
const itemSchema=new mongoose.Schema({product:{type:mongoose.Schema.Types.ObjectId,ref:"Product"},name:String,quantity:{type:Number,min:1},unitPrice:{type:Number,min:0},costPrice:{type:Number,min:0,default:0},lineTotal:{type:Number,min:0}},{_id:false});
const schema=new mongoose.Schema({
 businessId:{type:mongoose.Schema.Types.ObjectId,ref:"Business",required:true,index:true},
 customer:{type:mongoose.Schema.Types.ObjectId,ref:"Customer",default:null},
 customerName:{type:String,required:true},
 customerPhone:{type:String,default:""},
 deliveryAddress:{type:String,default:"",maxlength:500},
 items:{type:[itemSchema],validate:v=>v.length>0},
 subtotal:{type:Number,required:true,min:0},
 total:{type:Number,required:true,min:0},
 status:{type:String,enum:["PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED","RETURNED"],default:"PENDING"},
 source:{type:String,enum:["DASHBOARD","WHATSAPP","INSTAGRAM","AI"],default:"DASHBOARD"},
 sourceDetail:{type:String,trim:true,default:"",maxlength:160},
 campaign:{type:String,trim:true,default:"",maxlength:160},
 notes:{type:String,default:""},
 discount:{type:Number,min:0,default:0},
 deliveryFee:{type:Number,min:0,default:0},
 paymentStatus:{type:String,enum:["UNPAID","PARTIALLY_PAID","PAID","REFUNDED"],default:"UNPAID"},
 paymentMethod:{type:String,enum:["COD","CASH","BANK_TRANSFER","JAZZCASH","EASYPAISA","OTHER"],default:"COD"},
 paymentReference:{type:String,default:""},
 paymentProofUrl:{type:String,default:""},
 courierProvider:{type:String,enum:["TCS","LEOPARDS","TRAX","POSTEX","OTHER",""],default:""},
 trackingNumber:{type:String,default:""},
 trackingUrl:{type:String,default:""},
 shippedAt:{type:Date,default:null},
 deliveredAt:{type:Date,default:null}
},{timestamps:true});
module.exports=mongoose.model("Order",schema);
