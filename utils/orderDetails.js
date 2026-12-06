function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function extractLabeledDetails(message) {
  const text = String(message || "");
  const read = (label, nextLabels) => {
    const next = nextLabels.length ? `(?=\\s*(?:[|,]\\s*)?(?:${nextLabels.join("|")})\\s*[:：]|$)` : "$";
    const match = text.match(new RegExp(`(?:^|[|,\\n])\\s*${label}\\s*[:：]\\s*(.+?)${next}`, "i"));
    return match ? match[1].trim() : "";
  };
  return {
    customerName: read("(?:name|naam)", ["phone", "mobile", "address", "pata"]),
    customerPhone: read("(?:phone|mobile|number)", ["name", "naam", "address", "pata"]),
    deliveryAddress: read("(?:address|pata)", ["name", "naam", "phone", "mobile"])
  };
}
function missingDetails(details) {
  const missing = [];
  if (!details.customerName || details.customerName.length < 2) missing.push("full name");
  if (!details.customerPhone || details.customerPhone.replace(/\D/g, "").length < 7) missing.push("phone number");
  if (!details.deliveryAddress || details.deliveryAddress.length < 8) missing.push("complete delivery address");
  return missing;
}
module.exports = { cleanText, extractLabeledDetails, missingDetails };
