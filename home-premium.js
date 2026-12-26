(() => {
  "use strict";
  const form=document.getElementById("homeSearchForm");
  const input=document.getElementById("homeSearch");
  form?.addEventListener("submit",event=>{
    event.preventDefault();
    const term=(input?.value||"").trim();
    const target=term?"games.html?search="+encodeURIComponent(term):"games.html";
    window.location.assign(target);
  });
})();
