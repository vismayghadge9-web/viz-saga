"use strict";

const crypto = require("node:crypto");

function send(res, status, payload) {
  return res.status(status).json(payload);
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return null;
}

function requirePost(req, res) {
  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." });
    return false;
  }
  return true;
}

function config() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    throw new Error("Payment service is not configured.");
  }
  // This first release is deliberately restricted to Razorpay Test Mode.
  if (!RAZORPAY_KEY_ID.startsWith("rzp_test_")) {
    throw new Error("Only Razorpay Test Mode keys are allowed by this integration.");
  }
  return { SUPABASE_URL: SUPABASE_URL.replace(/\/$/, ""), SUPABASE_SECRET_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET };
}

async function authenticatedUser(req, cfg) {
  const auth = req.headers.authorization || "";
  const token = auth.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return null;

  const response = await fetch(cfg.SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: cfg.SUPABASE_SECRET_KEY, Authorization: "Bearer " + token }
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && user.id ? user : null;
}

async function supabaseRequest(cfg, path, options = {}) {
  const response = await fetch(cfg.SUPABASE_URL + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: cfg.SUPABASE_SECRET_KEY,
      Authorization: "Bearer " + cfg.SUPABASE_SECRET_KEY,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) {
    const error = new Error("Database request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function razorpayAuth(cfg) {
  return "Basic " + Buffer.from(cfg.RAZORPAY_KEY_ID + ":" + cfg.RAZORPAY_KEY_SECRET).toString("base64");
}

module.exports = { send, readBody, requirePost, config, authenticatedUser, supabaseRequest, razorpayAuth };
