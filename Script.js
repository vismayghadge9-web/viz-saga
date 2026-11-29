
document.addEventListener("DOMContentLoaded", () => {
  const currentPage = location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".sidebar > a").forEach(link => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === currentPage
    );
  });
});

// VIZ SAGA - GAME CATALOGUE

const searchInput = document.getElementById("gameSearch");
const filterButtons = document.querySelectorAll(".filter-btn");
const gameCards = document.querySelectorAll(".catalogue-card");
const gameCount = document.getElementById("gameCount");
const noGames = document.getElementById("noGames");

let selectedCategory = "all";

function filterGames() {
  if (!searchInput) return;

  const search = searchInput.value.toLowerCase().trim();
  let visible = 0;

  gameCards.forEach(card => {
    const category = card.dataset.category;
    const name = card.dataset.name;

    const matchesCategory =
      selectedCategory === "all" ||
      category.split(" ").includes(selectedCategory);

    const matchesSearch = name.includes(search);

    const show = matchesCategory && matchesSearch;

    card.hidden = !show;

    if (show) visible++;
  });

  gameCount.textContent = visible + " Games";
  noGames.hidden = visible !== 0;
}

if (searchInput) {
  searchInput.addEventListener("input", filterGames);
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => btn.classList.remove("active"));

    button.classList.add("active");
    selectedCategory = button.dataset.filter;

    filterGames();
  });
});

// GAME DETAILS MODAL

const gameDetails = {
  gta: {
    title: "Grand Theft Auto",
    description: "Explore an expansive open world, complete missions and experience an action-packed gaming adventure.",
    genre: "ACTION • OPEN WORLD"
  },
  opbr: {
    title: "One Piece Bounty Rush",
    description: "Join your favourite One Piece characters in real-time team battles and compete to collect treasure.",
    genre: "ANIME • MULTIPLAYER"
  },
  pubg: {
    title: "PUBG Battlegrounds",
    description: "Enter the battlefield, collect equipment and fight to become the last survivor.",
    genre: "BATTLE ROYALE"
  },
  minecraft: {
    title: "Minecraft",
    description: "Build, craft and explore an almost limitless world with your own creativity.",
    genre: "ADVENTURE • SANDBOX"
  },
  demon: {
    title: "Demon Slayer",
    description: "Discover anime-inspired action and sword-fighting adventures based on the Demon Slayer universe.",
    genre: "ANIME • ACTION"
  },
  elden: {
    title: "Elden Ring",
    description: "Explore the Lands Between and face challenging enemies in a dark fantasy action RPG.",
    genre: "ACTION • RPG"
  }
};

const modal = document.getElementById("gameModal");

document.querySelectorAll(".details-btn").forEach(button => {
  button.addEventListener("click", () => {
    const game = gameDetails[button.dataset.game];

    if (!game || !modal) return;

    document.getElementById("modalTitle").textContent = game.title;
    document.getElementById("modalDescription").textContent = game.description;
    document.getElementById("modalGenre").textContent = game.genre;

    modal.classList.add("show");
  });
});

const closeModal = document.getElementById("closeModal");

if (closeModal) {
  closeModal.addEventListener("click", () => {
    modal.classList.remove("show");
  });
}

if (modal) {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
}
