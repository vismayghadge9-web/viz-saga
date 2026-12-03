"use strict";

const { send, readBody, requirePost, config, authenticatedUser, supabaseRequest, razorpayAuth } = require("../../lib/razorpay");

const PRICES = {
  plus: { 1: 9900, 3: 26900, 6: 49900, 12: 89900 },
  pro: { 1: 19900, 3: 54900, 6: 99900, 12: 179900 }
};

module.exports = async function handler(req, res) {
  if (!requirePost(req, res)) return;
  try {
    const cfg = config();
    const user = await authenticatedUser(req, cfg);
    if (!user) return send(res, 401, { error: "Please sign in before starting a test payment." });

    const body = readBody(req);
    const plan = body?.plan;
    const duration = Number(body?.duration);
    const amount = PRICES[plan]?.[duration];
    if (!amount) return send(res, 400, { error: "Invalid membership plan or duration." });

    const orderResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: razorpayAuth(cfg),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: "viz_" + require("node:crypto").randomBytes(12).toString("hex"),
        notes: { user_id: user.id, plan, duration: String(duration), environment: "test" }
      })
    });

    const order = await orderResponse.json();
    if (!orderResponse.ok || !order.id) {
      console.error("Razorpay order creation failed:", order.error?.code || orderResponse.status);
      return send(res, 502, { error: "Could not create a test order. Please try again." });
    }

    await supabaseRequest(cfg, "razorpay_membership_orders", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: user.id,
        razorpay_order_id: order.id,
        plan,
        duration_months: duration,
        amount_paise: amount,
        currency: "INR",
        status: "created",
        environment: "test"
      })
    });

    return send(res, 200, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: cfg.RAZORPAY_KEY_ID,
      plan,
      duration
    });
  } catch (error) {
    console.error("Create test order error:", error.message);
    return send(res, error.status || 500, { error: "Payment setup failed. Check server configuration and database migration." });
  }
};
