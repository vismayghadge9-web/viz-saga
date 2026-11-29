
const networkDB = window.supabase.createClient(
  "https://vndtflzenvqadfewszwc.supabase.co",
  "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
);

const networkGrid = document.getElementById("networkGrid");
const networkMessage = document.getElementById("networkMessage");

let networkUser = null;
let networkMode = "followers";

async function loadNetwork() {
  const { data: authData } = await networkDB.auth.getUser();
  networkUser = authData.user;

  if (!networkUser) {
    window.location.href = "login.html";
    return;
  }

  showNetwork();
}

async function showNetwork() {
  networkGrid.innerHTML = "";
  networkMessage.textContent = "Loading...";

  const column = networkMode === "followers"
    ? "following_id"
    : "follower_id";

  const targetColumn = networkMode === "followers"
    ? "follower_id"
    : "following_id";

  const { data: relationships, error } = await networkDB
    .from("user_follows")
    .select("follower_id, following_id")
    .eq(column, networkUser.id);

  if (error) {
    networkMessage.textContent = error.message;
    return;
  }

  const ids = (relationships || []).map(row => row[targetColumn]);

  if (!ids.length) {
    networkMessage.textContent =
      networkMode === "followers"
        ? "You don't have any followers yet."
        : "You aren't following anyone yet.";
    return;
  }

  const { data: profiles, error: profileError } = await networkDB
    .from("profiles")
    .select("id, username, display_name, favorite_game")
    .in("id", ids);

  if (profileError) {
    networkMessage.textContent = profileError.message;
    return;
  }

  networkMessage.textContent = `${profiles.length} gamer(s)`;

  profiles.forEach(player => {
    const card = document.createElement("article");
    card.className = "network-card";

    const name = document.createElement("h3");
    name.textContent = player.display_name || "Gamer";

    const username = document.createElement("p");
    username.textContent = "@" + player.username;

    const game = document.createElement("p");
    game.textContent = "Game: " + (player.favorite_game || "Not selected");

    const link = document.createElement("a");
    link.href = "player.html?id=" + encodeURIComponent(player.id);
    link.textContent = "View Gamer Profile →";

    card.append(name, username, game, link);
    networkGrid.appendChild(card);
  });
}

document.getElementById("followersTab").addEventListener("click", () => {
  networkMode = "followers";
  document.getElementById("followersTab").classList.add("active");
  document.getElementById("followingTab").classList.remove("active");
  showNetwork();
});

document.getElementById("followingTab").addEventListener("click", () => {
  networkMode = "following";
  document.getElementById("followingTab").classList.add("active");
  document.getElementById("followersTab").classList.remove("active");
  showNetwork();
});

loadNetwork();
