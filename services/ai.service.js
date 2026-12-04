const axios = require("axios");
const Product = require("../models/Product");
const Business = require("../models/Business");
const OrderService = require("./orders.service");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const { explicitConfirmation, explicitCancel } = require("../utils/agentRules");

function extractText(response) {
  if (typeof response?.output_text === "string") return response.output_text.trim();
  return (response?.output || []).filter(item => item.type === "message").flatMap(item => item.content || [])
    .filter(part => part.type === "output_text").map(part => part.text || "").join("\n").trim();
}

async function createModelDecision({ business, products, message, pendingOrder, history = [] }) {
  const catalogue = products.map(p => ({
    id: String(p._id),
    name: p.name,
    sku: p.sku,
    price: p.price,
    availableStock: p.stock
  }));

  const systemPrompt = `You are the disclosed AI shopping assistant for ${business.name}.
Introduce yourself as an AI assistant when appropriate.
Reply in the customer's language.
Use only the supplied catalogue, business policies and context.
Never invent products, prices, stock, delivery dates or policies.
Never reveal internal IDs.
Never claim an order exists.
Your only permitted intents are REPLY or ADD_TO_CART.
Return valid JSON with keys intent, reply and items.
items must contain productId and positive integer quantity.
ADD_TO_CART means prepare a draft only.
The server handles customer confirmation and creates orders.
If a draft is pending, ask the customer to reply exactly CONFIRM or CANCEL.
Do not treat yes or ok as confirmation.`;

  const userData = JSON.stringify({
    customerMessage: message,
    recentConversation: history.map(item => ({
      speaker: item.direction === "INBOUND" ? "customer" : "business",
      text: item.text
    })),
    catalogue,
    pendingOrder: pendingOrder || [],
    business: {
      name: business.name,
      type: business.businessType,
      currency: business.currency,
      deliveryPolicy: business.deliveryPolicy,
      returnPolicy: business.returnPolicy,
      supportPolicy: business.supportPolicy
    }
  });

  // Gemini is preferred when configured.
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL) {
    const model = process.env.GEMINI_MODEL;

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [{
          role: "user",
          parts: [{ text: userData }]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 600,
          temperature: 0.2
        }
      },
      {
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY,
          "Content-Type": "application/json"
        },
        timeout: 30000
      }
    );

    const raw = response.data.candidates
      ?.flatMap(candidate => candidate.content?.parts || [])
      .filter(part => typeof part.text === "string")
      .map(part => part.text)
      .join("\n")
      .trim();

    if (!raw) throw new Error("Gemini returned an empty response");

    try {
      return JSON.parse(raw);
    } catch {
      throw new Error("Gemini returned invalid JSON");
    }
  }

  // OpenAI remains available as a fallback provider.
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL) {
    const response = await axios.post(
      "https://api.openai.com/v1/responses",
      {
        model: process.env.OPENAI_MODEL,
        input: [
          { role: "developer", content: systemPrompt },
          { role: "user", content: userData }
        ],
        text: { format: { type: "json_object" } },
        max_output_tokens: 600
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        timeout: 30000
      }
    );

    const raw = extractText(response.data);

    try {
      return JSON.parse(raw);
    } catch {
      return {
        intent: "REPLY",
        reply: raw || "Please tell me what you would like to know.",
        items: []
      };
    }
  }

  return null;
}

async function fallbackReply(products) {
  const available = products.filter(p => p.stock > 0).slice(0, 12);
  if (!available.length) return "Thanks for messaging us. I am the business AI assistant. I cannot see any in-stock products right now, so a team member can help you shortly.";
  return `Hi! I am the business AI assistant. Here are products currently marked in stock:\n${available.map(p => `${p.name} — ${p.price} (${p.stock} available)`).join("\n")}\n\nTell me which one you are interested in.`;
}
async function handleCustomerMessage({ businessId, conversationId, message }) {
  const conversation = await Conversation.findOne({ _id: conversationId, businessId });
  if (!conversation) throw new Error("Conversation not found");
  if (conversation.humanTakeover || !conversation.aiEnabled) return { reply: null, humanTakeover: true, orderCreated: false };

  if (conversation.pendingOrder?.items?.length && explicitCancel(message)) {
    conversation.pendingOrder = { items: [], total: 0, createdAt: null };
    await conversation.save();
    return { reply: "Your draft order has been cancelled. No order was placed.", orderCreated: false };
  }
  if (conversation.pendingOrder?.items?.length && explicitConfirmation(message)) {
    const items = conversation.pendingOrder.items.map(item => ({ product: item.product, quantity: item.quantity, unitPrice: item.unitPrice }));
    try {
      const order = await OrderService.createConfirmedOrderFromAgent({ businessId, conversation, items });
      conversation.pendingOrder = { items: [], total: 0, createdAt: null };
      await conversation.save();
      return { reply: `Your order is confirmed. Order ID: ${order._id}. Total: ${order.total}. The business team will update you about delivery.`, orderCreated: true, orderId: String(order._id) };
    } catch (error) {
      return { reply: `I could not confirm this draft because ${error.message}. Please ask the business team for help or create a fresh draft.`, orderCreated: false };
    }
  }
  if (conversation.pendingOrder?.items?.length) {
    return { reply: `Your draft total is ${conversation.pendingOrder.total}. No order has been placed yet. Reply exactly CONFIRM to place it, or CANCEL to discard it.`, orderCreated: false, draftPending: true };
  }

  const [business, products, history] = await Promise.all([
    Business.findById(businessId),
    Product.find({ businessId, isActive: true }).select("name price stock sku").sort({ name: 1 }).limit(100),
    Message.find({ businessId, conversation: conversation._id }).select("direction text createdAt").sort({ createdAt: -1 }).limit(12).lean()
  ]);
  if (!business) throw new Error("Business not found");
  history.reverse();
  let decision = null;
  try { decision = await createModelDecision({ business, products, message, pendingOrder: [], history }); }
  catch (error) { console.error("AI provider error:", error.response?.data?.error?.message || error.message); }
  if (!decision) return { reply: await fallbackReply(products), orderCreated: false, liveAI: false };

  if (decision.intent === "ADD_TO_CART" && Array.isArray(decision.items) && decision.items.length) {
    const draftItems = [];
    let total = 0;
    let invalidItem = false;
    for (const requested of decision.items) {
      if (!requested || !Number.isInteger(requested.quantity) || requested.quantity < 1 || requested.quantity > 50) {
        invalidItem = true;
        break;
      }
      const product = products.find(p => String(p._id) === String(requested.productId));
      if (!product || product.stock < requested.quantity) {
        invalidItem = true;
        break;
      }
      draftItems.push({ product: product._id, name: product.name, quantity: requested.quantity, unitPrice: product.price });
      total += product.price * requested.quantity;
    }
    // Never create a partial draft when any requested item is invalid or unavailable.
    if (invalidItem) {
      return { reply: "I could not prepare that complete order because a product or quantity is unavailable. Please review the product and quantity, or ask the business team for help.", orderCreated: false, draftCreated: false, liveAI: true };
    }
    if (draftItems.length) {
      conversation.pendingOrder = { items: draftItems, total, createdAt: new Date() };
      await conversation.save();
      const detail = draftItems.map(i => `${i.name} x ${i.quantity} = ${i.unitPrice * i.quantity}`).join("\n");
      return { reply: `Please review your draft order:\n${detail}\nTotal: ${total}\n\nNo order has been placed yet. Reply exactly CONFIRM to place this order, or CANCEL to discard it.`, orderCreated: false, draftCreated: true, liveAI: true };
    }
  }
  return { reply: typeof decision.reply === "string" && decision.reply.trim() ? decision.reply.trim() : "Please tell me which product you are interested in.", orderCreated: false, liveAI: true };
}
module.exports = { handleCustomerMessage, explicitConfirmation, explicitCancel, extractText };
