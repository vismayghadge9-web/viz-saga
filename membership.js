(() => {
  "use strict";

  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const plans = {
    plus: {1:{total:99,monthly:99,saving:0},3:{total:269,monthly:89.67,saving:28},6:{total:499,monthly:83.17,saving:95},12:{total:899,monthly:74.92,saving:289}},
    pro: {1:{total:199,monthly:199,saving:0},3:{total:549,monthly:183,saving:48},6:{total:999,monthly:166.5,saving:195},12:{total:1799,monthly:149.92,saving:589}}
  };

  const money = amount => "₹" + Math.round(amount).toLocaleString("en-IN");
  const message = document.getElementById("membershipPaymentMessage");
  const buttons = [...document.querySelectorAll("[data-buy-plan]")];
  let checkoutLoading = false;

  function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.dataset.state = isError ? "error" : "info";
  }

  function setBusy(busy, activeButton) {
    checkoutLoading = busy;
    buttons.forEach(button => {
      button.disabled = busy;
      if (button === activeButton) {
        button.dataset.originalText ||= button.textContent;
        button.textContent = busy ? "PLEASE WAIT..." : button.dataset.originalText;
      }
    });
  }

  function updatePrices() {
    document.querySelectorAll("[data-plan]").forEach(select => {
      const plan = select.dataset.plan;
      const price = document.getElementById(plan + "Price");
      const meta = document.getElementById(plan + "PriceMeta");
      const update = () => {
        const term = plans[plan]?.[select.value];
        if (!term || !price || !meta) return;
        price.textContent = money(term.total);
        const duration = Number(select.value);
        const perMonth = duration === 1 ? "per month" : "≈ " + money(term.monthly) + " / month";
        const saving = term.saving ? "Save " + money(term.saving) + " vs monthly" : "Monthly plan";
        meta.textContent = perMonth + " · " + saving;
      };
      select.addEventListener("change", update);
      update();
    });
  }

  async function loadRazorpay() {
    if (window.Razorpay) return;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Razorpay Checkout could not be loaded. Check your internet connection and try again."));
      document.head.appendChild(script);
    });
  }

  async function startTestCheckout(button) {
    if (checkoutLoading) return;
    const plan = button.dataset.buyPlan;
    const selector = document.querySelector('[data-plan="' + plan + '"]');
    const duration = Number(selector?.value);
    if (!plans[plan]?.[duration]) {
      showMessage("Please select a valid plan duration.", true);
      return;
    }
    if (!window.supabase?.createClient) {
      showMessage("Sign-in service did not load. Refresh the page and try again.", true);
      return;
    }

    setBusy(true, button);
    try {
      const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const session = sessionData?.session;
      if (!session?.access_token) {
        showMessage("Please sign in to your VIZ SAGA account first, then return to Memberships.", true);
        setBusy(false, button);
        return;
      }

      showMessage("Creating your secure Razorpay test order...");
      await loadRazorpay();

      const orderResponse = await fetch("/api/membership/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify({ plan, duration })
      });
      const order = await orderResponse.json().catch(() => ({}));
      if (!orderResponse.ok) throw new Error(order.error || "Could not create a test order.");

      if (!String(order.keyId || "").startsWith("rzp_test_")) {
        throw new Error("Checkout was blocked because the server did not return a Razorpay test key.");
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "VIZ SAGA NEXUS",
        description: (plan === "plus" ? "NEXUS Plus" : "NEXUS Pro") + " · " + duration + " month(s) · TEST",
        order_id: order.orderId,
        prefill: { email: session.user?.email || "" },
        notes: { plan, duration: String(duration), mode: "test" },
        theme: { color: "#7867ff" },
        handler: async payment => {
          try {
            showMessage("Payment response received. Verifying it securely...");
            const verifyResponse = await fetch("/api/membership/verify-payment", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + session.access_token
              },
              body: JSON.stringify(payment)
            });
            const result = await verifyResponse.json().catch(() => ({}));
            if (!verifyResponse.ok || !result.verified) {
              throw new Error(result.error || "Payment verification could not be completed.");
            }
            showMessage("Test payment verified successfully. No membership benefits were activated and no live payment was taken.");
          } catch (error) {
            showMessage(error.message || "Verification failed. Contact support with your Razorpay test payment ID.", true);
          } finally {
            setBusy(false, button);
          }
        },
        modal: {
          ondismiss: () => {
            showMessage("Test checkout closed. No membership was activated.");
            setBusy(false, button);
          }
        }
      });

      checkout.on("payment.failed", event => {
        const description = event?.error?.description || "The test payment was not completed.";
        showMessage(description, true);
        setBusy(false, button);
      });
      checkout.open();
    } catch (error) {
      showMessage(error.message || "Could not start test checkout. Please try again.", true);
      setBusy(false, button);
    }
  }

  // Capture clicks at document level so other page scripts cannot swallow checkout taps.
  document.addEventListener("click", event => {
    const button = event.target?.closest?.("[data-buy-plan]");
    if (!button || !document.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    startTestCheckout(button);
  }, true);

  // Make script readiness visible; if this message never appears, the browser is
  // not loading this asset (usually a stale page/cache or deployment URL issue).
  showMessage("Checkout is ready in TEST MODE. Sign in before starting a test order.");
  updatePrices();
})();
