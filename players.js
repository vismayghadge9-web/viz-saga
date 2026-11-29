
const playersDB = window.supabase.createClient(
  "https://vndtflzenvqadfewszwc.supabase.co",
  "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
);

const grid = document.getElementById("playersGrid");
const message = document.getElementById("playersMessage");
const search = document.getElementById("playerSearch");

let allPlayers = [];
let currentUser = null;
let followingIds = new Set();
let followerCounts = {};

async function loadPlayers() {
  message.textContent = "Loading gamers...";

  const { data: authData } = await playersDB.auth.getUser();
  currentUser = authData.user || null;

  const { data: profiles, error } = await playersDB
    .from("profiles")
    .select("id, username, display_name, bio, favorite_game, platform, gaming_style, xp, avatar_url")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "Could not load players: " + error.message;
    return;
  }

  allPlayers = profiles || [];

  const { data: follows, error: followError } = await playersDB
    .from("user_follows")
    .select("follower_id, following_id");

  if (followError) {
    message.textContent = "Could not load follow information: " + followError.message;
    return;
  }

  followingIds = new Set(
    (follows || [])
      .filter(f => currentUser && f.follower_id === currentUser.id)
      .map(f => f.following_id)
  );

  followerCounts = {};

  (follows || []).forEach(f => {
    followerCounts[f.following_id] =
      (followerCounts[f.following_id] || 0) + 1;
  });

  displayPlayers(allPlayers);
}

function displayPlayers(players) {
  grid.innerHTML = "";

  message.textContent = `${players.length} gamer(s) found.`;

  if (!players.length) {
    message.textContent = "No gamers found.";
    return;
  }

  players.forEach(player => {
    const card = document.createElement("article");
    card.className = "gamer-card";

    const avatar = document.createElement("div");
    avatar.className = "gamer-avatar";
    if (player.avatar_url && /^https:\/\//i.test(player.avatar_url)) {
      const img = document.createElement("img");
      img.src = player.avatar_url;
      img.alt = player.display_name ? player.display_name + " avatar" : "Gamer avatar";
      avatar.appendChild(img);
    } else {
      avatar.textContent = player.avatar_url && player.avatar_url.startsWith("preset:")
        ? player.avatar_url.slice(7) : "🎮";
    }

    const name = document.createElement("h3");
    name.textContent = player.display_name || "Gamer";

    const username = document.createElement("p");
    username.textContent = "@" + player.username;

    const game = document.createElement("p");
    game.textContent = "Game: " + (player.favorite_game || "Not selected");

    const platform = document.createElement("p");
    platform.textContent = "Platform: " + (player.platform || "Not selected");

    const followers = document.createElement("p");
    followers.textContent =
      (followerCounts[player.id] || 0) + " followers";

    const actions = document.createElement("div");
    actions.className = "gamer-actions";

    const view = document.createElement("a");
    view.className = "view-player";
    view.href = "player.html?id=" + encodeURIComponent(player.id);
    view.textContent = "View Profile";

    const follow = document.createElement("button");
    follow.className = "follow-player";

    const isSelf = currentUser && currentUser.id === player.id;

    follow.textContent = followingIds.has(player.id) ? "Following" : "Follow";
    follow.disabled = !!isSelf;

    if (isSelf) follow.textContent = "You";

    follow.addEventListener("click", () => toggleFollow(player.id, follow, followers));

    actions.append(view, follow);
    card.append(avatar, name, username, game, platform, followers, actions);
    grid.appendChild(card);
  });
}

async function toggleFollow(targetId, button, countElement) {
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  button.disabled = true;

  if (followingIds.has(targetId)) {
    const { error } = await playersDB
      .from("user_follows")
      .delete()
      .eq("follower_id", currentUser.id)
      .eq("following_id", targetId);

    if (error) {
      alert(error.message);
      button.disabled = false;
      return;
    }

    followingIds.delete(targetId);
    followerCounts[targetId] = Math.max(0, (followerCounts[targetId] || 0) - 1);
    button.textContent = "Follow";
  } else {
    const { error } = await playersDB
      .from("user_follows")
      .insert({
        follower_id: currentUser.id,
        following_id: targetId
      });

    if (error) {
      alert(error.message);
      button.disabled = false;
      return;
    }

    followingIds.add(targetId);
    followerCounts[targetId] = (followerCounts[targetId] || 0) + 1;
    button.textContent = "Following";
  }

  countElement.textContent = (followerCounts[targetId] || 0) + " followers";
  button.disabled = false;
}

search.addEventListener("input", () => {
  const term = search.value.toLowerCase().trim();

  displayPlayers(allPlayers.filter(player =>
    (player.username || "").toLowerCase().includes(term) ||
    (player.display_name || "").toLowerCase().includes(term) ||
    (player.favorite_game || "").toLowerCase().includes(term)
  ));
});

loadPlayers();

