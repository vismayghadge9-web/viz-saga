
document.addEventListener("DOMContentLoaded", () => {
  const currentPage = location.pathname.split("/").pop() || "index.html";

  document.querySelectorAll(".sidebar > a").forEach(link => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === currentPage
    );
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("gameSearch");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const gameCards = document.querySelectorAll(".catalogue-card");

  let activeFilter = "all";

  function filterGames() {
    const searchText = searchInput
      ? searchInput.value.toLowerCase().trim()
      : "";

    gameCards.forEach(card => {
      const name = (card.dataset.name || card.textContent).toLowerCase();
      const category = (card.dataset.category || "").toLowerCase();

      const matchesSearch = name.includes(searchText);
      const matchesFilter =
        activeFilter === "all" ||
        category.includes(activeFilter);

      card.style.display =
        matchesSearch && matchesFilter ? "" : "none";
    });
  }

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      activeFilter = (button.dataset.filter || "all").toLowerCase();

      filterButtons.forEach(btn =>
        btn.classList.remove("active")
      );

      button.classList.add("active");
      filterGames();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", filterGames);
  }

  filterGames();
});
