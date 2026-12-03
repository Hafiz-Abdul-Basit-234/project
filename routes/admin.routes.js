const r=require("express").Router(),{protect,authorize}=require("../middleware/auth.middleware"),c=require("../controllers/admin.controller");
r.use(protect,authorize("ADMIN"));r.get("/businesses",c.businesses);r.patch("/businesses/:id/status",c.setBusinessStatus);r.get("/users",c.users);r.patch("/users/:id/status",c.setUserStatus);module.exports=r;
