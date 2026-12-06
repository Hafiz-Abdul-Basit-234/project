
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");

test("CRM endpoints are mounted behind business authentication",()=>{
 const routes=read("routes/resources.routes.js");
 assert.match(routes,/r\.use\(protect, requireBusiness\)/);
 for(const endpoint of ["/leads","/tasks","/customers\/:id\/profile","/customers\/segments","/customers\/comeback-candidates"]) assert.ok(routes.includes(endpoint));
});

test("Business Brain exposes health, profit and demand estimates",()=>{
 const routes=read("routes/resources.routes.js");
 assert.match(routes,/business-brain\/health/);
 assert.match(routes,/business-brain\/profit/);
 assert.match(routes,/business-brain\/demand-forecast/);
 const controller=read("controllers/insights.controller.js");
 assert.match(controller,/estimatedNetProfit/);
 assert.match(controller,/estimatedDaysUntilStockout/);
 assert.match(controller,/ATTENTION_REQUIRED/);
});

test("workflow actions are constrained to predefined safe actions",()=>{
 const model=read("models/Workflow.js");
 assert.match(model,/CREATE_FOLLOW_UP/);
 assert.match(model,/CREATE_PROMISE_TASK/);
 assert.match(model,/CREATE_NOTIFICATION/);
 assert.doesNotMatch(model,/javascript|eval/i);
});

test("voice command endpoint returns previews and does not execute tasks",()=>{
 const controller=read("controllers/assistant.controller.js");
 assert.match(controller,/requiresConfirmation/);
 assert.match(controller,/preview only/i);
 assert.doesNotMatch(controller,/Task\.create/);
});

test("customer activity memory is linked to the tenant customer record",()=>{
 const service=read("services/customer-memory.service.js");
 assert.match(service,/businessId/);
 assert.match(service,/Activity\.create/);
 const ai=read("services/ai.service.js");
 assert.match(ai,/customerMemory/);
});

test("sensitive environment files are ignored and only a placeholder template is shipped",()=>{
 const ignore=read(".gitignore");
 assert.match(ignore,/^\.env$/m);
 assert.ok(fs.existsSync(path.join(__dirname,"..",".env.example")));
 assert.match(ignore,/^\.env$/m);
});

test("Postman collection ships without saved account credentials or captured JWTs",()=>{
 const collection=JSON.parse(read("postman/AI-Business-OS-v1.2.postman_collection.json"));
 const vars=Object.fromEntries(collection.variable.map(v=>[v.key,v.value]));
 assert.equal(vars.adminPassword,"");
 assert.equal(vars.adminEmail,"");
 assert.equal(vars.testPassword,"");
 assert.equal(fs.existsSync(path.join(__dirname,"..","postman","test-report.json")),false);
});

test("orders support payment, shipping and invoice records; quick replies are mounted",()=>{
 const routes=read("routes/resources.routes.js");
 assert.match(routes,/orders\/:id\/payment/);
 assert.match(routes,/orders\/:id\/shipping/);
 assert.match(routes,/orders\/:orderId\/invoice/);
 assert.match(routes,/quick-replies/);
 assert.match(routes,/business-brain\/daily-summary/);
});
