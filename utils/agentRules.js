function explicitConfirmation(text) {
  // Only evaluated while a complete order draft is awaiting customer approval.
  return /^(yes|yes please|yeah|yep|ok|okay|looks good|all correct|proceed|go ahead|haan|han|jee|ji|theek hai|bilkul|sahi hai|order kar dein|order place kar dein|confirm|confirm order|place order|place my order|haan confirm|han confirm|ji confirm|jee confirm|order confirm|confirm kar do|order place kar do)$/i.test(String(text || "").trim());
}
function explicitCancel(text) {
  return /^(cancel|cancel order|cancel draft|discard|nahi cancel|nahin cancel|mat karo|rehne dein)$/i.test(String(text || "").trim());
}
module.exports = { explicitConfirmation, explicitCancel };
