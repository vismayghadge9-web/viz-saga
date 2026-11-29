(() => {
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const byId = id => document.getElementById(id);
  const showMessage = (id, message) => {
    const target = byId(id);
    if (target) target.textContent = message;
  };

  function profileIdentity(user) {
    const metadata = user.user_metadata || {};
    const emailName = (user.email || "gamer").split("@")[0];
    const suffix = String(user.id || "").replace(/-/g, "").slice(-6).toLowerCase();
    let username = String(metadata.username || emailName).toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 13);
    if (!/^[a-z0-9_]{3,20}$/.test(username)) username = "gamer";
    return {
      id: user.id,
      username,
      display_name: String(metadata.display_name || emailName || "VIZ Gamer").trim().slice(0, 24) || "VIZ Gamer",
      bio: "",
      favorite_game: "",
      platform: "",
      gaming_style: "",
      avatar_url: "",
      xp: 0,
      updated_at: new Date().toISOString()
    };
  }

  async function ensureProfile(user) {
    const { data: existing, error: readError } = await db.from("profiles")
      .select("id").eq("id", user.id).maybeSingle();
    if (readError) throw readError;
    if (existing) return;

    const row = profileIdentity(user);
    let { error } = await db.from("profiles").insert(row);
    if (error?.code === "23505") {
      const suffix = String(user.id).replace(/-/g, "").slice(-8).toLowerCase();
      row.username = (row.username.slice(0, 11) + "_" + suffix).slice(0, 20);
      ({ error } = await db.from("profiles").insert(row));
    }
    if (error) throw error;
  }

  const signupForm = byId("signupForm");
  const loginForm = byId("loginForm");

  signupForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = byId("signupButton");
    const displayName = byId("signupName").value.trim();
    const username = byId("signupUsername").value.trim().toLowerCase();
    const email = byId("signupEmail").value.trim();
    const password = byId("signupPassword").value;
    const consent = byId("signupConsent");

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      showMessage("signupMessage", "Username must be 3–20 characters using letters, numbers or underscores.");
      return;
    }
    if (!consent?.checked) {
      showMessage("signupMessage", "Please accept the Terms & Conditions and acknowledge the Privacy Policy.");
      return;
    }
    if (password.length < 8) {
      showMessage("signupMessage", "Use a password with at least 8 characters.");
      return;
    }

    button.disabled = true;
    button.textContent = "CREATING ACCOUNT...";
    showMessage("signupMessage", "Creating your VIZ ID...");
    try {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: { data: {
          display_name: displayName,
          username,
          terms_accepted: true,
          policy_version: "1.0",
          terms_accepted_at: new Date().toISOString()
        }}
      });
      if (error) throw error;
      if (!data.user) throw new Error("Account creation could not be confirmed. Please try again.");

      if (!data.session) {
        showMessage("signupMessage", "Your account has been created. Check your email and confirm your address, then return here to log in. Your gamer profile will be created automatically after your first login.");
        button.textContent = "ACCOUNT CREATED";
        return;
      }

      await ensureProfile(data.user);
      showMessage("signupMessage", "Your VIZ ID is ready. Opening your profile...");
      window.location.replace("profile.html");
    } catch (error) {
      showMessage("signupMessage", error.message || "Could not create your account. Please try again.");
      button.disabled = false;
      button.textContent = "CREATE ACCOUNT";
    }
  });

  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = byId("loginButton");
    button.disabled = true;
    button.textContent = "LOGGING IN...";
    showMessage("loginMessage", "Signing you in...");
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: byId("loginEmail").value.trim(),
        password: byId("loginPassword").value
      });
      if (error) throw error;
      await ensureProfile(data.user);
      showMessage("loginMessage", "Login successful. Opening your profile...");
      window.location.replace("profile.html");
    } catch (error) {
      showMessage("loginMessage", error.message || "Login failed. Check your details and try again.");
      button.disabled = false;
      button.textContent = "LOGIN TO VIZ SAGA";
    }
  });

  byId("forgotPassword")?.addEventListener("click", async event => {
    event.preventDefault();
    const email = byId("loginEmail").value.trim();
    if (!email) {
      showMessage("loginMessage", "Enter your email address above first, then choose Forgot password.");
      byId("loginEmail")?.focus();
      return;
    }
    const button = byId("forgotPassword");
    button.setAttribute("aria-disabled", "true");
    try {
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("reset-password.html", window.location.href).href
      });
      if (error) throw error;
      showMessage("loginMessage", "If an account exists for that email, a password reset link will be sent.");
    } catch (error) {
      showMessage("loginMessage", error.message || "Could not send the reset email.");
    } finally {
      button.removeAttribute("aria-disabled");
    }
  });
})();