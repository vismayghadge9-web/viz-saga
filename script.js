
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
/* =================================
   VIZ SAGA PROFILE SYSTEM
================================= */

document.addEventListener("DOMContentLoaded", function () {

  const form = document.getElementById("profileForm");

  // Only run on the profile page
  if (!form) return;

  const editor = document.getElementById("profileEditor");
  const editButton = document.getElementById("editProfileBtn");
  const cancelButton = document.getElementById("cancelEdit");
  const message = document.getElementById("profileMessage");

  const fields = {
    name: document.getElementById("playerName"),
    username: document.getElementById("playerUsername"),
    bio: document.getElementById("playerBio"),
    game: document.getElementById("playerGame"),
    platform: document.getElementById("playerPlatform"),
    style: document.getElementById("playerStyle")
  };

  const storageKey = "vizSagaGamerProfile";

  const defaultProfile = {
    name: "VIZ Gamer",
    username: "vizgamer",
    bio: "Building my gaming legacy.",
    game: "",
    platform: "",
    style: "",
    xp: 0
  };

  let profile = { ...defaultProfile };

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      profile = {
        ...defaultProfile,
        ...JSON.parse(saved)
      };
    }
  } catch (error) {
    console.error("Could not load profile:", error);
  }

  function updateDisplay() {
    document.getElementById("displayName").textContent = profile.name;
    document.getElementById("displayUsername").textContent =
      "@" + profile.username;

    document.getElementById("displayBio").textContent =
      profile.bio || "No bio added yet.";

    document.getElementById("profileAvatar").textContent =
      (profile.name.trim()[0] || "V").toUpperCase();

    document.getElementById("infoUsername").textContent =
      "@" + profile.username;

    document.getElementById("infoGame").textContent =
      profile.game || "Not set";

    document.getElementById("infoPlatform").textContent =
      profile.platform || "Not set";

    document.getElementById("infoStyle").textContent =
      profile.style || "Not set";

    document.getElementById("statGame").textContent =
      profile.game || "Not set";

    const xp = Math.max(0, Number(profile.xp) || 0);
    const level = Math.floor(xp / 100) + 1;
    const currentXP = xp % 100;

    document.getElementById("levelNumber").textContent = level;
    document.getElementById("xpLevel").textContent = level;
    document.getElementById("xpNumber").textContent = xp;

    document.getElementById("xpProgressText").textContent =
      currentXP + " / 100 XP";

    document.getElementById("xpFill").style.width =
      currentXP + "%";

    document.getElementById("xpMessage").textContent =
      (100 - currentXP) + " XP needed for your next level.";
  }

  function fillForm() {
    fields.name.value = profile.name;
    fields.username.value = profile.username;
    fields.bio.value = profile.bio;
    fields.game.value = profile.game;
    fields.platform.value = profile.platform;
    fields.style.value = profile.style;
  }

  function openEditor() {
    fillForm();
    editor.classList.add("open");
    editor.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  editButton.addEventListener("click", openEditor);

  cancelButton.addEventListener("click", function () {
    editor.classList.remove("open");
    message.textContent = "";
    fillForm();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const username = fields.username.value
      .trim()
      .replace(/^@+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");

    if (!fields.name.value.trim() || !username) {
      message.textContent = "Enter a valid display name and username.";
      return;
    }

    profile = {
      ...profile,
      name: fields.name.value.trim(),
      username: username,
      bio: fields.bio.value.trim(),
      game: fields.game.value,
      platform: fields.platform.value,
      style: fields.style.value
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(profile));
      updateDisplay();
      editor.classList.remove("open");
      message.textContent = "Profile saved successfully!";
    } catch (error) {
      message.textContent = "Could not save profile in this browser.";
      console.error(error);
    }
  });

  fillForm();
  updateDisplay();

});
