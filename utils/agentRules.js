function explicitConfirmation(text) {
  return /^(confirm|confirm order|place order|place my order|haan confirm|han confirm|ji confirm|jee confirm|order confirm|confirm kar do|order place kar do)$/i.test(String(text || "").trim());
}
function explicitCancel(text) {
  return /^(cancel|cancel order|cancel draft|discard|nahi cancel|nahin cancel|mat karo)$/i.test(String(text || "").trim());
}
module.exports = { explicitConfirmation, explicitCancel };
