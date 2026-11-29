document.addEventListener("DOMContentLoaded", () => {
  const currentPage = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".sidebar a[href]").forEach(link => {
    if (link.getAttribute("href") === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  const searchInput = document.getElementById("gameSearch");
  const filterButtons = [...document.querySelectorAll(".filter-btn")];
  const gameCards = [...document.querySelectorAll(".catalogue-card")];
  const gameCount = document.getElementById("gameCount");
  const noGames = document.getElementById("noGames");
  let activeFilter = "all";

  function filterGames() {
    const term = (searchInput?.value || "").trim().toLowerCase();
    let visibleCount = 0;
    gameCards.forEach(card => {
      const haystack = (card.dataset.name || "") + " " + card.textContent;
      const categories = (card.dataset.category || "").toLowerCase().split(/\s+/);
      const visible = haystack.toLowerCase().includes(term) &&
        (activeFilter === "all" || categories.includes(activeFilter));
      card.hidden = !visible;
      if (visible) visibleCount++;
    });
    if (gameCount) gameCount.textContent = visibleCount + (visibleCount === 1 ? " Game" : " Games");
    if (noGames) noGames.hidden = visibleCount !== 0;
  }

  filterButtons.forEach(button => button.addEventListener("click", () => {
    activeFilter = (button.dataset.filter || "all").toLowerCase();
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    filterGames();
  }));
  searchInput?.addEventListener("input", filterGames);

  const modal = document.getElementById("gameModal");
  const closeModal = document.getElementById("closeModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalDescription = document.getElementById("modalDescription");
  const modalGenre = document.getElementById("modalGenre");
  const gameDetails = {
    gta: { title: "Grand Theft Auto", description: "Explore a massive open world filled with missions, vehicles and opportunities.", genre: "ACTION · OPEN WORLD" },
    opbr: { title: "One Piece Bounty Rush", description: "Build your favourite One Piece team and compete in real-time treasure battles.", genre: "ANIME · ACTION" },
    pubg: { title: "PUBG Battlegrounds", description: "Fight to survive in an intense battle royale experience.", genre: "BATTLE ROYALE" },
    minecraft: { title: "Minecraft", description: "Explore, craft, build and survive in a world limited only by your imagination.", genre: "ADVENTURE · SANDBOX" },
    demon: { title: "Demon Slayer", description: "Discover action inspired by the Demon Slayer universe.", genre: "ANIME · ACTION" },
    elden: { title: "Elden Ring", description: "Discover a mysterious fantasy world filled with challenging enemies and secrets.", genre: "ACTION · RPG" }
  };
  function hideModal() {
    modal?.classList.remove("show");
    closeModal?.focus();
  }
  document.querySelectorAll(".details-btn").forEach(button => button.addEventListener("click", () => {
    const game = gameDetails[button.dataset.game];
    if (!game || !modal) return;
    modalTitle.textContent = game.title;
    modalDescription.textContent = game.description;
    modalGenre.textContent = game.genre;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    closeModal?.focus();
  }));
  closeModal?.addEventListener("click", hideModal);
  modal?.addEventListener("click", event => { if (event.target === modal) hideModal(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal?.classList.contains("show")) {
      modal.classList.remove("show");
      modal.setAttribute("aria-hidden", "true");
    }
  });
  filterGames();
});