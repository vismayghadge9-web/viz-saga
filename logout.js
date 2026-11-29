
const logoutClient = window.supabase.createClient(
  "https://vndtflzenvqadfewszwc.supabase.co",
  "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
);

document.addEventListener("DOMContentLoaded", () => {
  const logoutButton = document.getElementById("logoutBtn");

  if (!logoutButton) return;

  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "LOGGING OUT...";

    try {
      const { error } = await logoutClient.auth.signOut({
        scope: "local"
      });

      if (error) throw error;

      window.location.replace("login.html");

    } catch (error) {
      alert("Logout failed: " + error.message);
      logoutButton.disabled = false;
      logoutButton.textContent = "LOG OUT";
    }
  });
});
