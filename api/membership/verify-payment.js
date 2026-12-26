"use strict";

const crypto = require("node:crypto");
const { send, readBody, requirePost, config, authenticatedUser, supabaseRequest, razorpayAuth } = require("../../lib/razorpay");

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !/^[a-f0-9]{64}$/i.test(a) || !/^[a-f0-9]{64}$/i.test(b)) return false;
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = async function handler(req, res) {
  if (!requirePost(req, res)) return;
  try {
    const cfg = config();
    const user = await authenticatedUser(req, cfg);
    if (!user) return send(res, 401, { error: "Please sign in to verify this test payment." });

    const body = readBody(req);
    const orderId = body?.razorpay_order_id;
    const paymentId = body?.razorpay_payment_id;
    const signature = body?.razorpay_signature;
    if (![orderId, paymentId, signature].every(value => typeof value === "string" && value.length > 5)) {
      return send(res, 400, { error: "Payment verification details are incomplete." });
    }

    const rows = await supabaseRequest(cfg,
      "razorpay_membership_orders?select=razorpay_order_id,plan,duration_months,amount_paise,currency,status&razorpay_order_id=eq." + encodeURIComponent(orderId) + "&user_id=eq." + encodeURIComponent(user.id) + "&limit=1"
    );
    const savedOrder = rows?.[0];
    if (!savedOrder) return send(res, 404, { error: "This order was not found for your account." });
    if (savedOrder.status === "verified") return send(res, 200, { verified: true, message: "This test payment was already verified." });

    const expected = crypto.createHmac("sha256", cfg.RAZORPAY_KEY_SECRET)
      .update(orderId + "|" + paymentId)
      .digest("hex");
    if (!safeEqualHex(expected, signature)) {
      return send(res, 400, { error: "Payment signature did not match." });
    }

    const paymentResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
      headers: { Authorization: razorpayAuth(cfg) }
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== orderId ||
        payment.amount !== savedOrder.amount_paise || payment.currency !== savedOrder.currency ||
        !["authorized", "captured"].includes(payment.status)) {
      return send(res, 400, { error: "Razorpay could not confirm this payment against the saved order." });
    }

    await supabaseRequest(cfg,
      "razorpay_membership_orders?razorpay_order_id=eq." + encodeURIComponent(orderId) + "&user_id=eq." + encodeURIComponent(user.id),
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          status: "verified",
          razorpay_payment_id: paymentId,
          payment_status: payment.status,
          verified_at: new Date().toISOString()
        })
      }
    );

    // Verification is recorded for testing only. No paid role, entitlement or renewal is granted.
    return send(res, 200, { verified: true, testOnly: true, message: "Test payment verified. No membership benefits were activated." });
  } catch (error) {
    console.error("Verify test payment error:", error.message);
    return send(res, error.status || 500, { error: "Could not verify this test payment. Please try again." });
  }
};
