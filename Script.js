
document.addEventListener("DOMContentLoaded", function () {

  // SIDEBAR ACTIVE PAGE
  const currentPage = location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".sidebar a").forEach(link => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === currentPage
    );
  });

  // GAME SEARCH AND FILTER
  const searchInput = document.getElementById("gameSearch");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const gameCards = document.querySelectorAll(".catalogue-card");
  const gameCount = document.getElementById("gameCount");
  const noGames = document.getElementById("noGames");

  let activeFilter = "all";

  function filterGames() {
    const searchText = searchInput
      ? searchInput.value.toLowerCase().trim()
      : "";

    let visibleCount = 0;

    gameCards.forEach(card => {
      const name = (
        card.dataset.name + " " + card.textContent
      ).toLowerCase();

      const categories = (
        card.dataset.category || ""
      ).toLowerCase().split(/\s+/);

      const matchesSearch = name.includes(searchText);

      const matchesFilter =
        activeFilter === "all" ||
        categories.includes(activeFilter);

      const visible = matchesSearch && matchesFilter;

      card.hidden = !visible;

      if (visible) visibleCount++;
    });

    if (gameCount) {
      gameCount.textContent = visibleCount + " Games";
    }

    if (noGames) {
      noGames.hidden = visibleCount !== 0;
    }
  }

  filterButtons.forEach(button => {
    button.addEventListener("click", function () {
      activeFilter = this.dataset.filter.toLowerCase();

      filterButtons.forEach(btn =>
        btn.classList.remove("active")
      );

      this.classList.add("active");

      filterGames();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", filterGames);
  }

  // GAME DETAILS MODAL
  const modal = document.getElementById("gameModal");
  const closeModal = document.getElementById("closeModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalDescription = document.getElementById("modalDescription");
  const modalGenre = document.getElementById("modalGenre");

  const gameDetails = {
    gta: {
      title: "Grand Theft Auto",
      description: "Explore a massive open world filled with missions, vehicles and opportunities.",
      genre: "ACTION • OPEN WORLD"
    },
    opbr: {
      title: "One Piece Bounty Rush",
      description: "Build your favourite One Piece team and compete in real-time treasure battles.",
      genre: "ANIME • ACTION"
    },
    pubg: {
      title: "PUBG Battlegrounds",
      description: "Fight to survive in an intense battle royale experience.",
      genre: "BATTLE ROYALE"
    },
    minecraft: {
      title: "Minecraft",
      description: "Explore, craft, build and survive in a world limited only by your imagination.",
      genre: "ADVENTURE • SANDBOX"
    },
    demon: {
      title: "Demon Slayer",
      description: "Experience intense sword battles inspired by the Demon Slayer universe.",
      genre: "ANIME • ACTION"
    },
    elden: {
      title: "Elden Ring",
      description: "Discover a mysterious fantasy world filled with challenging enemies and secrets.",
      genre: "ACTION • RPG"
    }
  };

  document.querySelectorAll(".details-btn").forEach(button => {
    button.addEventListener("click", function () {
      const game = gameDetails[this.dataset.game];

      if (!game || !modal) return;

      modalTitle.textContent = game.title;
      modalDescription.textContent = game.description;
      modalGenre.textContent = game.genre;

      modal.classList.add("show");
    });
  });

  if (closeModal && modal) {
    closeModal.addEventListener("click", () => {
      modal.classList.remove("show");
    });

    modal.addEventListener("click", event => {
      if (event.target === modal) {
        modal.classList.remove("show");
      }
    });
  }

  // INITIALIZE
  filterGames();

});
