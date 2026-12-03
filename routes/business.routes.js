const r=require("express").Router(),c=require("../controllers/business.controller"),{protect,requireBusiness}=require("../middleware/auth.middleware");
r.use(protect,requireBusiness);r.get("/",c.get);r.patch("/",c.update);module.exports=r;
