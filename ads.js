/* VIZ SAGA — conservative, manually placed AdSense loader.
 * No ad requests are made unless the site is enabled and real IDs are configured.
 * Auto ads are intentionally not enabled; private/account pages are never targeted.
 */
(() => {
  "use strict";
  const config = window.VIZ_AD_CONFIG || {};
  const publisherId = String(config.publisherId || "").trim();
  const slots = config.slots || {};
  if (config.enabled !== true || !/^ca-pub-\\d{16}$/.test(publisherId)) return;

  const placements = Array.from(document.querySelectorAll("[data-viz-ad-slot]"))
    .filter((element) => /^\\d{8,20}$/.test(String(slots[element.dataset.vizAdSlot] || "")));

  if (!placements.length) return;

  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(publisherId);
  script.onload = () => {
    placements.forEach((element) => {
      const slotId = String(slots[element.dataset.vizAdSlot]);
      const ad = document.createElement("ins");
      ad.className = "adsbygoogle";
      ad.style.display = "block";
      ad.style.width = "100%";
      ad.style.minHeight = "90px";
      ad.setAttribute("data-ad-client", publisherId);
      ad.setAttribute("data-ad-slot", slotId);
      ad.setAttribute("data-ad-format", "auto");
      ad.setAttribute("data-full-width-responsive", "true");
      element.replaceChildren(ad);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
      catch (error) { element.textContent = "Advertisement currently unavailable."; }
    });
  };
  document.head.appendChild(script);
})();
