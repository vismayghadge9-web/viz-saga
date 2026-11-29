
const playersClient = window.supabase.createClient(
  "https://vndtflzenvqadfewszwc.supabase.co",
  "sb_publishable_PbLLOewz_0N40IXYH70ANA_EPU4Ll0C"
);

const grid = document.getElementById("playersGrid");
const message = document.getElementById("playersMessage");
const search = document.getElementById("playerSearch");

let allPlayers = [];

function displayPlayers(players) {
  grid.innerHTML = "";

  if (!players.length) {
    message.textContent = "No gamers found.";
    return;
  }

  message.textContent = `${players.length} gamer(s) found.`;

  players.forEach(player => {
    const card = document.createElement("article");
    card.className = "player-card";

    const avatar = document.createElement("div");
    avatar.className = "player-avatar";
    avatar.textContent = "🎮";

    const name = document.createElement("h3");
    name.textContent = player.display_name || "Gamer";

    const username = document.createElement("p");
    username.textContent = "@" + player.username;

    const bio = document.createElement("p");
    bio.textContent = player.bio || "No bio added yet.";

    const game = document.createElement("p");
    game.textContent = "Favourite game: " + (player.favorite_game || "Not selected");

    const level = document.createElement("p");
    level.className = "player-level";
    level.textContent = "LEVEL " + (Math.floor((player.xp || 0) / 100) + 1);

    card.append(avatar, name, username, bio, game, level);
    grid.appendChild(card);
  });
}

async function loadPlayers() {
  message.textContent = "Loading players...";

  const { data, error } = await playersClient
    .from("profiles")
    .select("id, username, display_name, bio, favorite_game, xp")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "Could not load players: " + error.message;
    return;
  }

  allPlayers = data || [];
  displayPlayers(allPlayers);
}

search.addEventListener("input", () => {
  const term = search.value.toLowerCase().trim();

  const filtered = allPlayers.filter(player =>
    (player.username || "").toLowerCase().includes(term) ||
    (player.display_name || "").toLowerCase().includes(term)
  );

  displayPlayers(filtered);
});

loadPlayers();
