const service=require("../services/auth.service");
exports.signup=async(req,res)=>res.status(201).json({success:true,data:await service.signup(req.body)});
exports.login=async(req,res)=>res.json({success:true,data:await service.login(req.body)});
