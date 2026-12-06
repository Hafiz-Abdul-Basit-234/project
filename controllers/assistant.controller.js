const axios=require("axios");
const Order=require("../models/Order");
const Product=require("../models/Product");
const Task=require("../models/Task");

function getText(data){
  if(typeof data?.output_text==="string") return data.output_text.trim();
  return (data?.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n").trim();
}
exports.interpret=async(req,res)=>{
  const transcript=String(req.body.transcript||"").trim();
  if(!transcript||transcript.length>2000) return res.status(400).json({success:false,message:"Transcript is required and must be under 2000 characters"});
  const system=`You convert a business owner's voice transcript into a safe command preview. Return JSON only: {"intent":"LIST_PENDING_ORDERS"|"LIST_LOW_STOCK"|"CREATE_TASK"|"UNKNOWN","taskTitle":"","taskType":"GENERAL"|"FOLLOW_UP"|"PROMISE","dueAt":null,"reply":""}. Never invent dates. If date is unclear, dueAt must be null. Never execute actions.`;
  let raw="";
  if(process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL){
    const response=await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL)}:generateContent`,{
      systemInstruction:{parts:[{text:system}]},contents:[{role:"user",parts:[{text:transcript}]}],
      generationConfig:{responseMimeType:"application/json",maxOutputTokens:250,temperature:0}
    },{headers:{"x-goog-api-key":process.env.GEMINI_API_KEY},timeout:20000});
    raw=response.data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
  }else if(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL){
    const response=await axios.post("https://api.openai.com/v1/responses",{model:process.env.OPENAI_MODEL,input:[{role:"developer",content:system},{role:"user",content:transcript}],text:{format:{type:"json_object"}},max_output_tokens:250},{headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`},timeout:20000});
    raw=getText(response.data);
  }else return res.status(503).json({success:false,message:"Configure a supported AI provider to use voice command interpretation"});
  let decision;
  try{decision=JSON.parse(raw);}catch{return res.status(502).json({success:false,message:"AI provider returned an invalid command preview"});}
  const allowed=["LIST_PENDING_ORDERS","LIST_LOW_STOCK","CREATE_TASK","UNKNOWN"];
  if(!allowed.includes(decision.intent)) decision.intent="UNKNOWN";
  const preview={intent:decision.intent,reply:String(decision.reply||"Please review this command before continuing.")};
  if(decision.intent==="LIST_PENDING_ORDERS"){
    preview.data=await Order.find({businessId:req.businessId,status:"PENDING"}).select("customerName total createdAt").sort({createdAt:-1}).limit(20);
  }else if(decision.intent==="LIST_LOW_STOCK"){
    preview.data=await Product.find({businessId:req.businessId,isActive:true,$expr:{$lte:["$stock","$lowStockThreshold"]}}).select("name stock lowStockThreshold").limit(50);
  }else if(decision.intent==="CREATE_TASK"){
    preview.action={title:String(decision.taskTitle||"").slice(0,180),type:["GENERAL","FOLLOW_UP","PROMISE"].includes(decision.taskType)?decision.taskType:"GENERAL",dueAt:decision.dueAt||null};
    preview.requiresConfirmation=true;
  }
  res.json({success:true,data:preview,message:"This is a preview only. No business data was changed."});
};
