const r=require("express").Router(),c=require("../controllers/auth.controller"),limiter=require("express-rate-limit").rateLimit;
const authLimit=limiter({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false});
r.post("/signup",authLimit,c.signup);r.post("/login",authLimit,c.login);module.exports=r;
