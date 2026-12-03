const User=require("../models/User"), Business=require("../models/Business"), token=require("../utils/token");
async function signup(data){
 const {name,email,password,businessName,businessType}=data;
 if(!name?.trim()||!email?.trim()||!password||!businessName?.trim()) throw Object.assign(new Error("Name, email, password and businessName are required"),{status:400});
 if(password.length<8) throw Object.assign(new Error("Password must be at least 8 characters"),{status:400});
 const normalized=email.trim().toLowerCase();
 if(await User.exists({email:normalized})) throw Object.assign(new Error("Email already registered"),{status:409});
 let user;
 try{
  user=await User.create({name:name.trim(),email:normalized,password,role:"USER"});
  const business=await Business.create({name:businessName.trim(),businessType:businessType||"General",owner:user._id});
  user.businessId=business._id; await user.save();
  return {user:{id:user._id,name:user.name,email:user.email,role:user.role,businessId:user.businessId},token:token(user)};
 }catch(e){if(user){await Business.deleteMany({owner:user._id});await User.findByIdAndDelete(user._id);} throw e;}
}
async function login({email,password}){
 if(!email||!password) throw Object.assign(new Error("Email and password required"),{status:400});
 const normalized=email.trim().toLowerCase();
 const user=await User.findOne({email:normalized}).select("+password");
 if(!user||!user.isActive||!(await user.comparePassword(password))) throw Object.assign(new Error("Invalid email or password"),{status:401});
 return {user:{id:user._id,name:user.name,email:user.email,role:user.role,businessId:user.businessId},token:token(user)};
}
module.exports={signup,login};
