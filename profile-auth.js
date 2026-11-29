
const PROFILE_SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
const PROFILE_SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";

const profileDB = window.supabase.createClient(
  PROFILE_SUPABASE_URL,
  PROFILE_SUPABASE_KEY
);

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("profileForm");
  if (!form) return;

  const message = document.getElementById("profileMessage");
  const saveButton = form.querySelector('[type="submit"]');

  const fields = {
    name: document.getElementById("playerName"),
    username: document.getElementById("playerUsername"),
    bio: document.getElementById("playerBio"),
    game: document.getElementById("playerGame"),
    platform: document.getElementById("playerPlatform"),
    style: document.getElementById("playerStyle")
  };

  const avatarInput = document.getElementById("avatarUpload");
  const avatarOptions = document.getElementById("avatarOptions");
  let selectedAvatar = "";
  let pendingAvatarFile = null;

  function paintAvatar(element, value, fallback = "🎮") {
    if (!element) return;
    element.replaceChildren();
    if (value && /^https:\/\//i.test(value)) {
      const img = document.createElement("img");
      img.src = value;
      img.alt = "Gamer avatar";
      element.appendChild(img);
    } else {
      element.textContent = value && value.startsWith("preset:") ? value.slice(7) : fallback;
    }
  }

  function showMessage(text) {
    message.textContent = text;
  }

  function displayProfile(p) {
    document.getElementById("displayName").textContent =
      p.display_name || "VIZ Gamer";

    document.getElementById("displayUsername").textContent =
      "@" + (p.username || "gamer");

    document.getElementById("displayBio").textContent =
      p.bio || "No bio added yet.";

    paintAvatar(document.getElementById("profileAvatar"), p.avatar_url, (p.display_name || "V")[0].toUpperCase());

    document.getElementById("infoUsername").textContent =
      "@" + (p.username || "gamer");

    document.getElementById("infoGame").textContent =
      p.favorite_game || "Not set";

    document.getElementById("infoPlatform").textContent =
      p.platform || "Not set";

    document.getElementById("infoStyle").textContent =
      p.gaming_style || "Not set";

    document.getElementById("statGame").textContent =
      p.favorite_game || "Not set";

    const xp = Number(p.xp) || 0;
    const level = Math.floor(xp / 100) + 1;
    const currentXP = xp % 100;

    document.getElementById("xpNumber").textContent = xp;
    document.getElementById("levelNumber").textContent = level;
    document.getElementById("xpLevel").textContent = level;
    document.getElementById("xpProgressText").textContent =
      currentXP + " / 100 XP";
    document.getElementById("xpFill").style.width =
      currentXP + "%";
    document.getElementById("xpMessage").textContent =
      (100 - currentXP) + " XP needed for your next level.";
  }

  const { data: userData, error: userError } =
    await profileDB.auth.getUser();

  if (userError || !userData.user) {
    window.location.href = "login.html";
    return;
  }

  const user = userData.user;

  showMessage("Loading your gamer profile...");

  const { data: profile, error: profileError } =
    await profileDB
      .from("profiles")
      .select("username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
      .eq("id", user.id)
      .single();

  if (profileError || !profile) {
    showMessage("Could not load your profile: " +
      (profileError?.message || "Profile not found."));
    return;
  }

  function fillForm() {
    fields.name.value = profile.display_name || "";
    fields.username.value = profile.username || "";
    fields.bio.value = profile.bio || "";
    fields.game.value = profile.favorite_game || "";
    fields.platform.value = profile.platform || "";
    fields.style.value = profile.gaming_style || "";
  }

  fillForm();
  selectedAvatar = profile.avatar_url || "";
  displayProfile(profile);

  if (avatarOptions) {
    avatarOptions.querySelectorAll("[data-avatar]").forEach(button => {
      button.classList.toggle("selected", selectedAvatar === "preset:" + button.dataset.avatar);
      button.addEventListener("click", () => {
        selectedAvatar = "preset:" + button.dataset.avatar;
        pendingAvatarFile = null;
        if (avatarInput) avatarInput.value = "";
        avatarOptions.querySelectorAll("[data-avatar]").forEach(option =>
          option.classList.toggle("selected", option === button)
        );
        paintAvatar(document.getElementById("profileAvatar"), selectedAvatar);
        showMessage("Avatar selected. Save your profile to apply it.");
      });
    });
  }

  if (avatarInput) {
    avatarInput.addEventListener("change", () => {
      const file = avatarInput.files && avatarInput.files[0];
      if (!file) return;
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowed.includes(file.type) || file.size > 2 * 1024 * 1024) {
        avatarInput.value = "";
        showMessage("Choose a PNG, JPG, WEBP or GIF image smaller than 2 MB.");
        return;
      }
      pendingAvatarFile = file;
      selectedAvatar = "";
      avatarOptions?.querySelectorAll("[data-avatar]").forEach(option => option.classList.remove("selected"));
      paintAvatar(document.getElementById("profileAvatar"), URL.createObjectURL(file));
      showMessage("Picture ready. Save your profile to upload it.");
    });
  }
  showMessage("");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = fields.username.value
      .trim()
      .replace(/^@+/, "")
      .toLowerCase();

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      showMessage("Username must be 3–20 characters using letters, numbers or underscores.");
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "SAVING...";

    let avatarUrl = selectedAvatar || profile.avatar_url || "";
    if (pendingAvatarFile) {
      const extension = pendingAvatarFile.type === "image/jpeg" ? "jpg" : pendingAvatarFile.type.split("/")[1];
      const filePath = user.id + "/avatar." + extension;
      const { error: uploadError } = await profileDB.storage.from("avatars").upload(filePath, pendingAvatarFile, {
        cacheControl: "3600", contentType: pendingAvatarFile.type, upsert: true
      });
      if (uploadError) {
        showMessage("Avatar upload failed: " + uploadError.message);
        saveButton.disabled = false;
        saveButton.textContent = "Save Profile";
        return;
      }
      const { data: publicUrl } = profileDB.storage.from("avatars").getPublicUrl(filePath);
      avatarUrl = publicUrl.publicUrl + "?v=" + Date.now();
    }

    const updates = {
      display_name: fields.name.value.trim(),
      username: username,
      bio: fields.bio.value.trim(),
      favorite_game: fields.game.value,
      platform: fields.platform.value,
      gaming_style: fields.style.value,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString()
    };

    const { data: updatedProfile, error } = await profileDB
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select("username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
      .single();

    if (error) {
      showMessage(error.message);
    } else {
      Object.assign(profile, updatedProfile);
      displayProfile(profile);
      document.getElementById("profileEditor").classList.remove("open");
      showMessage("Profile saved to your account successfully!");
    }

    saveButton.disabled = false;
    saveButton.textContent = "Save Profile";
  });

  const logoutButton = document.getElementById("logoutBtn");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      logoutButton.disabled = true;

      const { error } = await profileDB.auth.signOut();

      if (error) {
        showMessage(error.message);
        logoutButton.disabled = false;
      } else {
        window.location.href = "login.html";
      }
    });
  }
});
