
const publicDB = window.supabase.createClient(
  "https://vndtflzenvqadfewszwc.supabase.co",
  "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
);

const params = new URLSearchParams(window.location.search);
const profileId = params.get("id");

const profileMessage = document.getElementById("profileMessage");
const publicProfile = document.getElementById("publicProfile");
const followButton = document.getElementById("publicFollowButton");

let loggedInUser = null;
let isFollowing = false;

async function loadPublicProfile() {
  if (!profileId) {
    profileMessage.textContent = "No gamer profile was selected.";
    return;
  }

  const { data: authData } = await publicDB.auth.getUser();
  loggedInUser = authData.user || null;

  const { data: profile, error } = await publicDB
    .from("profiles")
    .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
    .eq("id", profileId)
    .maybeSingle();

  if (error || !profile) {
    profileMessage.textContent = "Gamer profile could not be found.";
    return;
  }

  const publicAvatar = document.getElementById("publicAvatar");
  if (profile.avatar_url && /^https:\/\//i.test(profile.avatar_url)) {
    const img = document.createElement("img");
    img.src = profile.avatar_url;
    img.alt = "Gamer avatar";
    publicAvatar.replaceChildren(img);
  } else {
    publicAvatar.textContent = profile.avatar_url && profile.avatar_url.startsWith("preset:")
      ? profile.avatar_url.slice(7) : "🎮";
  }

  const xp = Number(profile.xp || 0);

  document.getElementById("publicName").textContent =
    profile.display_name || "Gamer";
  document.getElementById("publicUsername").textContent =
    "@" + profile.username;
  document.getElementById("publicBio").textContent =
    profile.bio || "This gamer hasn't added a bio yet.";
  document.getElementById("publicLevel").textContent =
    Math.floor(xp / 100) + 1;
  document.getElementById("publicGame").textContent =
    profile.favorite_game || "Not selected";
  document.getElementById("publicPlatform").textContent =
    profile.platform || "Not selected";
  document.getElementById("publicStyle").textContent =
    profile.gaming_style || "Not selected";
  document.getElementById("publicXP").textContent = xp;

  const { count: followers, error: followersError } = await publicDB
    .from("user_follows")
    .select("*", { count: "exact", head: true })
    .eq("following_id", profileId);

  const { count: following, error: followingError } = await publicDB
    .from("user_follows")
    .select("*", { count: "exact", head: true })
    .eq("follower_id", profileId);

  if (followersError || followingError) {
    profileMessage.textContent = "Could not load follow statistics.";
    return;
  }

  document.getElementById("publicFollowers").textContent = followers || 0;
  document.getElementById("publicFollowing").textContent = following || 0;

  if (loggedInUser && loggedInUser.id !== profileId) {
    const { data: existing } = await publicDB
      .from("user_follows")
      .select("follower_id")
      .eq("follower_id", loggedInUser.id)
      .eq("following_id", profileId)
      .maybeSingle();

    isFollowing = !!existing;
    followButton.textContent = isFollowing ? "Following" : "Follow";
  } else if (!loggedInUser) {
    followButton.textContent = "Login to Follow";
  } else {
    followButton.textContent = "Your Profile";
    followButton.disabled = true;
  }

  profileMessage.textContent = "";
  publicProfile.hidden = false;
}

followButton.addEventListener("click", async () => {
  if (!loggedInUser) {
    window.location.href = "login.html";
    return;
  }

  if (loggedInUser.id === profileId) return;

  followButton.disabled = true;

  if (isFollowing) {
    const { error } = await publicDB
      .from("user_follows")
      .delete()
      .eq("follower_id", loggedInUser.id)
      .eq("following_id", profileId);

    if (error) {
      alert(error.message);
    } else {
      isFollowing = false;
      document.getElementById("publicFollowers").textContent =
        Math.max(0, Number(document.getElementById("publicFollowers").textContent) - 1);
    }
  } else {
    const { error } = await publicDB
      .from("user_follows")
      .insert({
        follower_id: loggedInUser.id,
        following_id: profileId
      });

    if (error) {
      alert(error.message);
    } else {
      isFollowing = true;
      document.getElementById("publicFollowers").textContent =
        Number(document.getElementById("publicFollowers").textContent) + 1;
    }
  }

  followButton.textContent = isFollowing ? "Following" : "Follow";
  followButton.disabled = false;
});

loadPublicProfile();
