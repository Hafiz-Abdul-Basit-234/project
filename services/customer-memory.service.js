const Customer = require("../models/Customer");
const Activity = require("../models/Activity");

async function resolveCustomer({ businessId, channel, externalUserId, customerName = "", customerPhone = "" }) {
  const normalizedPhone = String(customerPhone || (channel === "WHATSAPP" ? externalUserId : `IG:${externalUserId}`)).trim();
  let customer = await Customer.findOne({ businessId, phone: normalizedPhone });
  if (!customer) {
    customer = await Customer.create({
      businessId,
      name: String(customerName || "Social customer").slice(0,120),
      phone: normalizedPhone,
      source: channel,
      lastContactAt: new Date(),
      tags: ["social-customer", channel.toLowerCase()]
    });
  } else {
    customer.lastContactAt = new Date();
    if (customerName && customer.name === "Social customer") customer.name = String(customerName).slice(0,120);
    await customer.save();
  }
  return customer;
}
async function recordActivity({ businessId, customer, type="MESSAGE", title, description="", createdBy=null }) {
  if (!customer) return null;
  return Activity.create({ businessId, customer, type, title, description, createdBy });
}
module.exports = { resolveCustomer, recordActivity };
