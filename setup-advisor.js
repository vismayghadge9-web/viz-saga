(() => {
  const form = document.getElementById("setupForm");
  if (!form) return;
  const budget = document.getElementById("budget");
  const budgetValue = document.getElementById("budgetValue");
  const result = document.getElementById("resultContent");
  const actions = document.getElementById("resultActions");
  const copyButton = document.getElementById("copyPlan");
  const resetButton = document.getElementById("resetPlan");
  let latestPlan = "";

  const money = value => "₹" + Number(value).toLocaleString("en-IN");
  const get = id => document.getElementById(id).value;
  const escapeText = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

  function updateBudget() {
    budgetValue.textContent = money(budget.value);
  }
  budget.addEventListener("input", updateBudget);
  updateBudget();

  function buildPlan(data) {
    const {platform, amount, games, priority, owned} = data;
    const sections = [];
    let heading = "";
    let summary = "";
    if (platform === "pc") {
      heading = amount < 45000 ? "Entry-level PC gaming plan" : amount < 80000 ? "Balanced 1080p gaming plan" : amount < 125000 ? "High-refresh 1440p-ready plan" : "Enthusiast gaming plan";
      summary = amount < 45000
        ? "Keep the build balanced and avoid spending the whole budget on one component. If you already own a capable PC, put more of this budget into a graphics upgrade."
        : amount < 80000
          ? "Prioritise a balanced CPU and dedicated GPU combination, reliable power delivery and an upgrade-friendly platform."
          : amount < 125000
            ? "Aim for strong 1440p-class performance, 32 GB memory and a quality display rather than overspending on cosmetic parts."
            : "You have room for a stronger graphics tier, a quality high-refresh display and quieter cooling. Keep the power supply and case airflow high quality.";
      let core;
      if (amount < 45000) core = ["CPU: modern 6-core class processor or a capable integrated-graphics APU if no discrete GPU fits the budget","GPU: prioritise a dedicated graphics card with 8 GB VRAM if the budget allows; otherwise plan a later GPU upgrade","Memory: 16 GB dual-channel RAM; choose a board that supports a future 32 GB upgrade","Storage: 1 TB NVMe SSD if possible; 500 GB minimum for a tight starter build","Power: reputable 550 W-class PSU for a modest discrete-GPU build; verify the exact GPU recommendation"];
      else if (amount < 80000) core = ["CPU: current-generation 6-core class processor","GPU: dedicated 8 GB VRAM class or better, selected against the games you play","Memory: 16–32 GB dual-channel RAM; 32 GB is preferable if the budget permits","Storage: 1 TB NVMe SSD","Power and case: quality 650 W-class PSU where required, with mesh airflow and two or more fans"];
      else if (amount < 125000) core = ["CPU: strong 6–8 core class processor with a current motherboard platform","GPU: target a capable 12 GB VRAM class where value and availability make sense","Memory: 32 GB dual-channel RAM","Storage: 1–2 TB NVMe SSD","Power and cooling: reputable 650–750 W-class PSU as required by the selected GPU; use a well-ventilated case"];
      else core = ["CPU: high-performance 8-core class processor; avoid paying extra for a tiny gaming uplift","GPU: choose the strongest graphics tier that fits the target resolution and actual game requirements","Memory: 32 GB dual-channel RAM; consider 64 GB only for demanding creator workloads","Storage: 2 TB NVMe SSD, with a second drive only if your library needs it","Power and cooling: quality PSU sized to the GPU maker's recommendation, plus a quiet airflow-focused case"];
      if (owned === "device" || owned === "display" || owned === "full") core.unshift("Upgrade rule: identify your current CPU, GPU, RAM, PSU and monitor first; replace the weakest limiting part rather than rebuilding blindly.");
      if (games === "competitive") core.push("Display: 1080p high-refresh monitor (144–240 Hz target) with adaptive sync; prioritise stable frame rates and low input lag.");
      else if (games === "openworld") core.push("Display: prioritise image quality and adaptive sync; choose 1440p only if the GPU can sustain your target settings.");
      else core.push("Display: a colour-accurate 1080p or 1440p monitor with adaptive sync is a sensible all-round choice.");
      sections.push({title:"Core hardware priorities", items:core});
    } else if (platform === "console") {
      heading = "Console gaming comfort plan";
      summary = "Keep your console as the centre of the setup. Spend on the display, comfort, storage and reliable networking before buying accessories that do not improve your actual play.";
      const items = ["Display: match the TV / monitor to your console's supported resolution and refresh rate; check HDMI port capabilities","Network: use Ethernet where practical; otherwise use a stable 5 GHz Wi-Fi connection and place the router nearby","Comfort: choose a headset with a comfortable fit and a clear microphone; check platform compatibility","Storage: add only officially compatible expansion storage and verify the console model before purchase","Protection: use a ventilated shelf with safe cable routing; avoid enclosed cabinets that trap heat"];
      if (owned === "nothing") items.unshift("First purchase: choose the console model based on the games you want and its subscription / online-play requirements.");
      if (priority === "streaming") items.push("Content creation: check supported capture-card passthrough and recording resolution before buying a capture card.");
      sections.push({title:"Console setup priorities",items});
    } else {
      heading = "Mobile gaming optimisation plan";
      summary = "Prioritise sustained performance, touch comfort, stable internet and battery health. A phone that stays cool and consistent often feels better than one with a short peak-performance burst.";
      const items = ["Device: check the specific games' supported chipset, RAM and OS requirements before upgrading","Thermals: use a ventilated environment and remove thick cases during long sessions; avoid unsafe cooling hacks","Controls: consider a phone-compatible controller only for games that support controller input","Network: use stable low-latency Wi-Fi; avoid downloads and cloud backups during competitive matches","Power: use a reputable charger and cable; avoid playing in excessive heat while fast charging"];
      if (amount < 10000) items.unshift("Budget approach: start with a stable connection, a stand and a comfortable headset before replacing the phone.");
      else if (amount > 40000) items.unshift("Upgrade approach: compare sustained gaming tests, thermal behaviour, software support and battery replacement options—not just benchmark scores.");
      sections.push({title:"Mobile setup priorities",items});
    }

    if (priority === "comfort") sections.push({title:"Comfort upgrade",items:["Use an adjustable chair and keep the screen near eye level","Take a short movement break every hour; keep wrists relaxed and shoulders neutral","Choose a headset that does not clamp tightly and a mouse / controller that fits your hands"]});
    if (priority === "streaming") sections.push({title:"Creator add-ons",items:["Start with clear audio: a decent USB microphone or headset mic in a quiet room","Use wired networking where possible and leave upload bandwidth headroom","Upgrade lighting and webcam only after your gameplay and audio are stable"]});
    if (priority === "performance") sections.push({title:"Performance tuning",items:["Update stable device drivers and system software","Use the display's correct refresh-rate setting and enable adaptive sync if supported","Monitor temperatures and frame-time consistency; do not chase peak FPS at the cost of stability"]});
    if (priority === "value") sections.push({title:"Save money wisely",items:["Do not buy RGB or cosmetic upgrades before performance, storage and comfort are covered","Compare total cost including compatible cables, shipping, warranty and required adapters","Keep a small reserve for repairs or a future upgrade instead of spending the entire budget"]});
    if (games === "competitive") sections.push({title:"Game-style tip",items:["Prioritise stable frame times, low input latency and a reliable connection over maximum graphics settings"]});
    else if (games === "openworld") sections.push({title:"Game-style tip",items:["Check each game's recommended specs and storage size; open-world titles can be demanding on both GPU and SSD capacity"]});
    return {heading,summary,sections};
  }

  function renderPlan(plan, data) {
    const sectionsHtml = plan.sections.map(section => `<section class="recommendation"><h3>${escapeText(section.title)}</h3><ul>${section.items.map(item => `<li>${escapeText(item)}</li>`).join("")}</ul></section>`).join("");
    result.className = "";
    result.innerHTML = `<span class="result-kicker">${escapeText(data.platform.toUpperCase())} · ${escapeText(money(data.amount))} BUDGET</span><h2 class="result-title">${escapeText(plan.heading)}</h2><p class="result-summary">${escapeText(plan.summary)}</p>${sectionsHtml}<p class="advisor-note">Recommendations are general planning guidance. Confirm exact compatibility and current local pricing before purchasing.</p>`;
    latestPlan = [plan.heading, "Platform: " + data.platform, "Budget: " + money(data.amount), plan.summary, ...plan.sections.flatMap(section => [section.title, ...section.items.map(item => "• " + item)])].join("\n\n");
    actions.hidden = false;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = {platform:get("platform"),amount:Number(budget.value),games:get("games"),priority:get("priority"),owned:get("owned")};
    renderPlan(buildPlan(data),data);
  });

  copyButton.addEventListener("click", async () => {
    if (!latestPlan) return;
    try {
      await navigator.clipboard.writeText(latestPlan);
      copyButton.textContent = "COPIED ✓";
    } catch {
      const field = document.createElement("textarea");
      field.value = latestPlan;
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
      copyButton.textContent = "COPIED ✓";
    }
  });
  resetButton.addEventListener("click", () => {
    form.reset();
    updateBudget();
    latestPlan = "";
    result.className = "result-empty";
    result.textContent = "Complete the setup details and tap Generate my setup plan. Your recommendations will appear here.";
    actions.hidden = true;
    copyButton.textContent = "COPY MY PLAN";
  });
})();