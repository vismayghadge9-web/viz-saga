(() => {
  "use strict";
  if (!window.supabase?.createClient) return;
  const db = window.supabase.createClient(
    "https://vndtflzenvqadfewszwc.supabase.co",
    "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
  );
  const $ = id => document.getElementById(id);
  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };

  async function copyProfileLink(userId, button) {
    const url = new URL("player.html?id=" + encodeURIComponent(userId), window.location.href).href;
    const original = button.textContent;
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = document.createElement("textarea");
        field.value = url;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.append(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Copy unavailable");
      }
      button.textContent = "LINK COPIED ✓";
      button.classList.add("is-copied");
      window.setTimeout(() => { button.textContent = original; button.classList.remove("is-copied"); }, 1800);
    } catch (_) {
      button.textContent = "COPY UNAVAILABLE";
      window.setTimeout(() => { button.textContent = original; }, 1800);
    }
  }

  function renderAchievements(profile, postCount, followerCount) {
    const list = $("achievementList");
    if (!list) return;
    const xp = Math.max(0, Number(profile.xp) || 0);
    const items = [
      { name: "Identity Established", detail: "Set your gamer name and username.", unlocked: !!(profile.display_name && profile.username), icon: "✦" },
      { name: "Profile Personality", detail: "Write a bio of at least 30 characters.", unlocked: (profile.bio || "").trim().length >= 30, icon: "✎" },
      { name: "Fully Equipped", detail: "Add an avatar, favourite game and platform.", unlocked: !!(profile.avatar_url && profile.favorite_game && profile.platform), icon: "🎮" },
      { name: "Creator Debut", detail: "Publish your first approved community moment.", unlocked: postCount >= 1, icon: "◈" },
      { name: "Rising Creator", detail: "Reach five approved community posts.", unlocked: postCount >= 5, icon: "⚡" },
      { name: "Community Connector", detail: "Reach five followers.", unlocked: followerCount >= 5, icon: "◎" },
      { name: "Level 2", detail: "Earn 100 player XP.", unlocked: xp >= 100, icon: "⬆" }
    ];
    const unlocked = items.filter(item => item.unlocked).length;
    setText("achievementCount", unlocked);
    list.replaceChildren();
    items.forEach(item => {
      const card = document.createElement("article");
      card.className = "creator-achievement" + (item.unlocked ? " is-unlocked" : "");
      const icon = document.createElement("span");
      icon.className = "creator-achievement-icon";
      icon.textContent = item.icon;
      const copy = document.createElement("div");
      copy.className = "creator-achievement-copy";
      const name = document.createElement("strong");
      name.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = item.detail;
      copy.append(name, detail);
      const state = document.createElement("span");
      state.className = "creator-achievement-state";
      state.textContent = item.unlocked ? "UNLOCKED" : "LOCKED";
      card.append(icon, copy, state);
      list.append(card);
    });
  }

  async function loadOwnCreatorDashboard(user) {
    const { data: profile, error: profileError } = await db.from("profiles")
      .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
      .eq("id", user.id).maybeSingle();
    if (profileError || !profile) {
      setText("creatorInsightsNote", "Creator insights are temporarily unavailable.");
      return;
    }

    const [postsResult, followersResult, followingResult] = await Promise.all([
      db.from("community_posts").select("id, community_post_media(id, object_path, media_kind)", { count: "exact" })
        .eq("author_id", user.id).eq("status", "approved").limit(100),
      db.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", user.id),
      db.from("user_follows").select("following_id", { count: "exact", head: true }).eq("follower_id", user.id)
    ]);

    if (postsResult.error || followersResult.error || followingResult.error) {
      setText("creatorInsightsNote", "Some insights could not be loaded. Your profile and posts are unaffected.");
    }
    const posts = postsResult.data || [];
    const postCount = postsResult.count ?? posts.length;
    const mediaCount = posts.reduce((total, post) => total + (post.community_post_media || []).length, 0);
    const followers = followersResult.count || 0;
    const following = followingResult.count || 0;
    setText("creatorPostCount", postCount);
    setText("creatorMediaCount", mediaCount + (postCount > posts.length ? "+" : ""));
    setText("creatorFollowerCount", followers);
    setText("creatorFollowingCount", following);

    const fields = [
      !!profile.display_name, !!profile.username, !!(profile.bio || "").trim(),
      !!profile.avatar_url, !!profile.favorite_game, !!profile.platform, !!profile.gaming_style
    ];
    const percent = Math.round(fields.filter(Boolean).length / fields.length * 100);
    setText("profileCompletionText", fields.filter(Boolean).length + " of " + fields.length + " profile details completed");
    setText("profileCompletionPercent", percent + "%");
    const fill = $("profileCompletionFill");
    const track = fill?.parentElement;
    if (fill) fill.style.width = percent + "%";
    if (track) track.setAttribute("aria-valuenow", String(percent));

    renderAchievements(profile, postCount, followers);
    setText("creatorInsightsNote", "Counts include approved community posts only. Private, pending or rejected content is not displayed.");
    const preview = $("viewPublicProfileBtn");
    if (preview) preview.href = "player.html?id=" + encodeURIComponent(user.id);
    const share = $("shareProfileBtn");
    share?.addEventListener("click", () => copyProfileLink(user.id, share));
  }

  async function loadPublicShare() {
    const button = $("sharePublicProfileButton");
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!button || !id) return;
    button.addEventListener("click", () => copyProfileLink(id, button));
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await loadPublicShare();
    if (!$("creatorInsights")) return;
    try {
      const { data, error } = await db.auth.getUser();
      if (error || !data?.user) return;
      await loadOwnCreatorDashboard(data.user);
    } catch (_) {
      setText("creatorInsightsNote", "Creator insights could not be loaded right now.");
    }
  });
})();