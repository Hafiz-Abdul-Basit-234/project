const User=require("../models/User");
module.exports=async function createAdmin(){
 const email=process.env.ADMIN_EMAIL?.trim().toLowerCase(), password=process.env.ADMIN_PASSWORD;
 if(!email||!password||password.length<12) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in .env");
 const found=await User.findOne({email});
 if(found){if(found.role!=="ADMIN") throw new Error("ADMIN_EMAIL already belongs to a USER"); console.log("Admin account already exists");return;}
 await User.create({name:"Platform Admin",email,password,role:"ADMIN",businessId:null});
 console.log("Admin account created");
};
