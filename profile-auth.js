(() => {
  const SUPABASE_URL = "https://vndtflzenvqadfewszwc.supabase.co";
  const SUPABASE_KEY = "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("profileForm");
    if (!form) return;
    const $ = id => document.getElementById(id);
    const message = $("profileMessage");
    const saveButton = form.querySelector('[type="submit"]');
    const editPanel = $("profileEditor");
    const fields = {
      name: $("playerName"), username: $("playerUsername"), bio: $("playerBio"),
      game: $("playerGame"), platform: $("playerPlatform"), style: $("playerStyle")
    };
    const avatarInput = $("avatarUpload");
    const avatarOptions = $("avatarOptions");
    let user = null;
    let profile = null;
    let selectedAvatar = "";
    let pendingAvatarFile = null;
    let previewUrl = "";

    const say = value => { message.textContent = value; };
    const safeText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
    const identity = currentUser => {
      const metadata = currentUser.user_metadata || {};
      const suffix = String(currentUser.id).replace(/-/g, "").slice(-8).toLowerCase();
      let username = String(metadata.username || (currentUser.email || "gamer").split("@")[0])
        .toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 11);
      if (!/^[a-z0-9_]{3,20}$/.test(username)) username = "gamer";
      return {
        id: currentUser.id,
        username,
        display_name: String(metadata.display_name || "VIZ Gamer").trim().slice(0, 24) || "VIZ Gamer",
        bio: "", favorite_game: "", platform: "", gaming_style: "", avatar_url: ""
      };
    };

    function paintAvatar(element, value, fallback = "🎮", allowBlob = false) {
      if (!element) return;
      element.replaceChildren();
      const validUrl = /^https:\/\//i.test(value || "") || (allowBlob && /^blob:/i.test(value || ""));
      if (validUrl) {
        const img = document.createElement("img");
        img.src = value;
        img.alt = "Gamer avatar";
        img.loading = "lazy";
        element.appendChild(img);
      } else {
        element.textContent = value && value.startsWith("preset:") ? value.slice(7) : fallback;
      }
    }

    function displayProfile(p) {
      safeText("displayName", p.display_name || "VIZ Gamer");
      safeText("displayUsername", "@" + (p.username || "gamer"));
      safeText("displayBio", p.bio || "No bio added yet.");
      paintAvatar($("profileAvatar"), p.avatar_url, (p.display_name || "V")[0].toUpperCase());
      safeText("infoUsername", "@" + (p.username || "gamer"));
      safeText("infoGame", p.favorite_game || "Not set");
      safeText("infoPlatform", p.platform || "Not set");
      safeText("infoStyle", p.gaming_style || "Not set");
      safeText("statGame", p.favorite_game || "Not set");
      const xp = Math.max(0, Number(p.xp) || 0);
      const level = Math.floor(xp / 100) + 1;
      const progress = xp % 100;
      safeText("xpNumber", xp);
      safeText("levelNumber", level);
      safeText("xpLevel", level);
      safeText("xpProgressText", progress + " / 100 XP");
      safeText("xpMessage", (100 - progress) + " XP needed for your next level.");
      $("xpFill").style.width = progress + "%";
      $("xpFill").parentElement.setAttribute("aria-valuenow", String(progress));
    }

    async function loadProfileShowcase() {
      const status = $("profileShowcaseStatus");
      const grid = $("profileShowcaseGrid");
      const count = $("profileShowcaseCount");
      if (!status || !grid || !user) return;
      status.textContent = "Loading your moments…";
      grid.replaceChildren();
      const { data: posts, error } = await db.from("community_posts")
        .select("id, body, game_tag, created_at, community_post_media(id, object_path, mime_type, media_kind)")
        .eq("author_id", user.id)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(18);
      if (error) {
        status.textContent = "Your showcase could not be loaded right now. Please refresh.";
        return;
      }
      const items = posts || [];
      if (count) count.textContent = items.length + (items.length === 1 ? " POST" : " POSTS");
      if (!items.length) {
        status.textContent = "Your showcase is waiting for its first approved post. Share a screenshot, gameplay clip or gaming story with the community.";
        return;
      }
      const mediaPaths = items.flatMap(post => (post.community_post_media || []).map(media => media.object_path));
      let signedByPath = new Map();
      if (mediaPaths.length) {
        const { data: signed, error: signedError } = await db.storage.from("community-media").createSignedUrls(mediaPaths, 3600);
        if (!signedError) {
          mediaPaths.forEach((path, index) => {
            const url = signed?.[index]?.signedUrl || signed?.[index]?.signedURL || "";
            if (url.startsWith("https://")) signedByPath.set(path, url);
          });
        }
      }
      items.forEach(post => {
        const card = document.createElement("article");
        card.className = "profile-showcase-card";
        const mediaList = post.community_post_media || [];
        if (mediaList.length) {
          const mediaGrid = document.createElement("div");
          mediaGrid.className = "profile-showcase-media";
          mediaList.forEach(media => {
            const url = signedByPath.get(media.object_path);
            if (!url) return;
            if (media.media_kind === "video") {
              const video = document.createElement("video");
              video.src = url;
              video.controls = true;
              video.playsInline = true;
              video.preload = "metadata";
              video.setAttribute("aria-label", "Your shared gameplay clip");
              mediaGrid.append(video);
            } else {
              const image = document.createElement("img");
              image.src = url;
              image.alt = "Gaming screenshot shared by you";
              image.loading = "lazy";
              mediaGrid.append(image);
            }
          });
          if (mediaGrid.childElementCount) card.append(mediaGrid);
        }
        const copy = document.createElement("div");
        copy.className = "profile-showcase-copy";
        if (post.game_tag) {
          const tag = document.createElement("span");
          tag.className = "profile-showcase-tag";
          tag.textContent = post.game_tag;
          copy.append(tag);
        }
        if (post.body) {
          const body = document.createElement("p");
          body.textContent = post.body;
          copy.append(body);
        }
        const date = document.createElement("small");
        date.textContent = new Date(post.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
        copy.append(date);
        card.append(copy);
        grid.append(card);
      });
      status.textContent = items.length + " approved community " + (items.length === 1 ? "post" : "posts") + " in your showcase.";
    }

    function fillForm() {
      fields.name.value = profile.display_name || "";
      fields.username.value = profile.username || "";
      fields.bio.value = profile.bio || "";
      fields.game.value = profile.favorite_game || "";
      fields.platform.value = profile.platform || "";
      fields.style.value = profile.gaming_style || "";
    }

    try {
      const { data, error } = await db.auth.getUser();
      if (error || !data.user) {
        window.location.replace("login.html");
        return;
      }
      user = data.user;
      say("Loading your gamer profile...");
      const { data: existing, error: readError } = await db.from("profiles")
        .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
        .eq("id", user.id).maybeSingle();
      if (readError) throw readError;

      if (existing) {
        profile = existing;
      } else {
        const row = identity(user);
        let { error: createError } = await db.from("profiles").insert(row);
        if (createError?.code === "23505") {
          const suffix = String(user.id).replace(/-/g, "").slice(-8).toLowerCase();
          row.username = (row.username.slice(0, 11) + "_" + suffix).slice(0, 20);
          ({ error: createError } = await db.from("profiles").insert(row));
        }
        if (createError) throw createError;
        profile = row;
      }
      fillForm();
      selectedAvatar = profile.avatar_url || "";
      displayProfile(profile);
      say("");
    } catch (error) {
      say("Could not load your profile: " + (error.message || "Please refresh and try again."));
      return;
    }

    avatarOptions?.querySelectorAll("[data-avatar]").forEach(button => {
      button.classList.toggle("selected", selectedAvatar === "preset:" + button.dataset.avatar);
      button.addEventListener("click", () => {
        selectedAvatar = "preset:" + button.dataset.avatar;
        pendingAvatarFile = null;
        if (avatarInput) avatarInput.value = "";
        avatarOptions.querySelectorAll("[data-avatar]").forEach(option =>
          option.classList.toggle("selected", option === button));
        paintAvatar($("profileAvatar"), selectedAvatar);
        say("Avatar selected. Save your profile to apply it.");
      });
    });

    avatarInput?.addEventListener("change", () => {
      const file = avatarInput.files?.[0];
      if (!file) return;
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowed.includes(file.type) || file.size > 2 * 1024 * 1024) {
        avatarInput.value = "";
        say("Choose a PNG, JPG, WEBP or GIF image smaller than 2 MB.");
        return;
      }
      pendingAvatarFile = file;
      selectedAvatar = "";
      avatarOptions?.querySelectorAll("[data-avatar]").forEach(option => option.classList.remove("selected"));
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      paintAvatar($("profileAvatar"), previewUrl, "🎮", true);
      say("Picture ready. Save your profile to upload it.");
    });

    $("editProfileBtn")?.addEventListener("click", () => {
      fillForm();
      editPanel.classList.add("open");
      editPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      fields.name.focus();
    });
    $("cancelEdit")?.addEventListener("click", () => {
      editPanel.classList.remove("open");
      fillForm();
      say("");
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const username = fields.username.value.trim().replace(/^@+/, "").toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        say("Username must be 3–20 characters using letters, numbers or underscores.");
        fields.username.focus();
        return;
      }
      if (!fields.name.value.trim()) {
        say("Please enter a display name.");
        fields.name.focus();
        return;
      }

      saveButton.disabled = true;
      saveButton.textContent = "SAVING...";
      say("Saving your profile...");
      try {
        let avatarUrl = selectedAvatar || profile.avatar_url || "";
        let uploadedAvatarPath = "";
        const previousAvatarPath = (() => {
          try {
            const previous = new URL(profile.avatar_url || "");
            const marker = "/storage/v1/object/public/avatars/";
            const index = previous.pathname.indexOf(marker);
            if (index < 0) return "";
            const path = decodeURIComponent(previous.pathname.slice(index + marker.length));
            return path.startsWith(user.id + "/") ? path : "";
          } catch (_) { return ""; }
        })();
        if (pendingAvatarFile) {
          const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
          const extension = extensions[pendingAvatarFile.type];
          if (!extension || pendingAvatarFile.size > 2 * 1024 * 1024) throw new Error("Choose a supported image smaller than 2 MB.");
          const fileId = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
          uploadedAvatarPath = user.id + "/avatar-" + fileId + "." + extension;
          const { error: uploadError } = await db.storage.from("avatars").upload(uploadedAvatarPath, pendingAvatarFile, {
            cacheControl: "31536000", contentType: pendingAvatarFile.type, upsert: false
          });
          if (uploadError) throw uploadError;
          const { data: publicUrl } = db.storage.from("avatars").getPublicUrl(uploadedAvatarPath);
          avatarUrl = publicUrl.publicUrl;
        }
        const updates = {
          display_name: fields.name.value.trim().slice(0, 24),
          username,
          bio: fields.bio.value.trim().slice(0, 150),
          favorite_game: fields.game.value,
          platform: fields.platform.value,
          gaming_style: fields.style.value,
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString()
        };
        const { data: updated, error } = await db.from("profiles").update(updates)
          .eq("id", user.id)
          .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
          .single();
        if (error) throw error;
        profile = updated;
        selectedAvatar = avatarUrl;
        if (previousAvatarPath && previousAvatarPath !== uploadedAvatarPath) {
          await db.storage.from("avatars").remove([previousAvatarPath]);
        }
        uploadedAvatarPath = "";
        pendingAvatarFile = null;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = "";
        displayProfile(profile);
        editPanel.classList.remove("open");
        say("Profile saved successfully!");
      } catch (error) {
        if (typeof uploadedAvatarPath !== "undefined" && uploadedAvatarPath) {
          await db.storage.from("avatars").remove([uploadedAvatarPath]);
        }
        say(error.message || "Your profile could not be saved. Please try again.");
      } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Profile";
      }
    });

    $("logoutBtn")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      button.textContent = "LOGGING OUT...";
      try {
        const { error } = await db.auth.signOut();
        if (error) throw error;
        window.location.replace("login.html");
      } catch (error) {
        say("Logout failed: " + (error.message || "Please try again."));
        button.disabled = false;
        button.textContent = "LOG OUT";
      }
    });
  });
})();