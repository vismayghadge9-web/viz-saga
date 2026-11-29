
const VIZ_SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
const VIZ_SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";

const vizSupabase = window.supabase.createClient(
  VIZ_SUPABASE_URL,
  VIZ_SUPABASE_KEY
);

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

function showMessage(id, message) {
  document.getElementById(id).textContent = message;
}

if (signupForm) {
  signupForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const button = document.getElementById("signupButton");
    button.disabled = true;
    button.textContent = "CREATING ACCOUNT...";

    const displayName = document.getElementById("signupName").value.trim();
    const username = document.getElementById("signupUsername").value.trim().toLowerCase();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      showMessage("signupMessage", "Username must be 3–20 characters using letters, numbers or underscores.");
      button.disabled = false;
      button.textContent = "CREATE ACCOUNT";
      return;
    }

    try {
      const consent = document.getElementById("signupConsent");
      if (!consent || !consent.checked) {
        throw new Error("Please accept the Terms & Conditions and acknowledge the Privacy Policy to create an account.");
      }

      const { data, error } = await vizSupabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName,
            username: username,
            terms_accepted: true,
            policy_version: "1.0",
            terms_accepted_at: new Date().toISOString()
          }
        }
      });

      if (error) throw error;

      if (!data.user || !data.session) {
        throw new Error("No active session. Check that email confirmation is disabled in Supabase.");
      }

      const { error: profileError } = await vizSupabase
        .from("profiles")
        .insert({
          id: data.user.id,
          username: username,
          display_name: displayName,
          bio: "",
          favorite_game: "",
          platform: "",
          gaming_style: "",
          avatar_url: ""
        });

      if (profileError) {
        throw profileError;
      }

      showMessage("signupMessage", "Account created successfully! Opening your profile...");
      window.location.href = "profile.html";

    } catch (error) {
      showMessage("signupMessage", error.message);
      button.disabled = false;
      button.textContent = "CREATE ACCOUNT";
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const button = document.getElementById("loginButton");
    button.disabled = true;
    button.textContent = "LOGGING IN...";

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
      const { data, error } = await vizSupabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showMessage("loginMessage", "Login successful! Opening your profile...");
      window.location.href = "profile.html";

    } catch (error) {
      showMessage("loginMessage", error.message);
      button.disabled = false;
      button.textContent = "LOGIN TO VIZ SAGA";
    }
  });
}
