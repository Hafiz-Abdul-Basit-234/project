const r=require("express").Router(),c=require("../controllers/user.controller"),{protect,authorize}=require("../middleware/auth.middleware");
r.get("/profile",protect,c.profile);r.get("/admin/dashboard",protect,authorize("ADMIN"),c.adminDashboard);module.exports=r;
