(() => {
  const $ = id => document.getElementById(id);
  const money = value => "₹" + Math.round(value).toLocaleString("en-IN");
  const readNumber = id => Number($(id).value);
  const safeCopy = async (text, button) => {
    try { await navigator.clipboard.writeText(text); }
    catch { const area=document.createElement("textarea");area.value=text;document.body.appendChild(area);area.select();document.execCommand("copy");area.remove(); }
    const old=button.textContent;button.textContent="COPIED ✓";setTimeout(()=>button.textContent=old,1600);
  };

  const reserve=$("reservePercent");
  reserve.addEventListener("input",()=> $("reserveValue").textContent=reserve.value+"%");
  let budgetReport="";
  function calculateBudget(){
    const target=readNumber("targetCost"), saved=readNumber("savedAmount"), monthly=readNumber("monthlySave"), pct=readNumber("reservePercent");
    if(!Number.isFinite(target)||!Number.isFinite(saved)||!Number.isFinite(monthly)||target<=0||saved<0||monthly<0)return;
    const reserveAmount=target*pct/100, usableTarget=target+reserveAmount, remaining=Math.max(0,usableTarget-saved);
    const months=remaining===0?0:monthly>0?Math.ceil(remaining/monthly):null;
    $("remainingValue").textContent=money(remaining);$("monthsValue").textContent=months===null?"Not set":months===0?"Ready":months+" month"+(months===1?"":"s");
    $("reserveAmount").textContent=money(reserveAmount);$("usableTarget").textContent=money(usableTarget);
    $("budgetHeadline").textContent=months===0?"You're at your target!":months===null?"Set a monthly saving amount":"Your gaming goal is in sight";
    $("budgetSummary").textContent=months===0?"Your saved amount already covers the target after the reserve.":months===null?"You still need "+money(remaining)+". Add a monthly saving amount to estimate your timeline.":"Save "+money(monthly)+" each month and you could reach your target in about "+months+" month"+(months===1?"":"s")+".";
    $("budgetNote").textContent="Estimate excludes price changes, fees and unexpected expenses. Keep essential expenses and emergency savings separate.";
    budgetReport=["VIZ SAGA GAMING BUDGET PLAN","Purchase target: "+money(target),"Safety reserve: "+money(reserveAmount),"Savings available: "+money(saved),"Still needed: "+money(remaining),"Monthly saving: "+money(monthly),"Estimated time: "+(months===null?"Not set":months+" months")].join("\n");
  }
  $("budgetForm").addEventListener("submit",e=>{e.preventDefault();calculateBudget();});
  $("copyBudget").addEventListener("click",()=>budgetReport&&safeCopy(budgetReport,$("copyBudget")));
  calculateBudget();

  let subscriptionReport="";
  $("subscriptionForm").addEventListener("submit",e=>{
    e.preventDefault();
    const price=readNumber("subscriptionCost"), months=readNumber("billingCycle"), weekly=readNumber("hoursPerWeek");
    if(price<=0||weekly<0||weekly>168)return;
    const annual=price*12/months, hours=weekly*52, hourly=hours?annual/hours:null, monthly=annual/12;
    const name=$("subscriptionName").value.trim()||"Gaming subscription";
    $("subscriptionHeadline").textContent=hours===0?"Add your weekly playtime":hourly<=2?"Strong usage for your playtime":hourly<=10?"Check whether you're using the benefits":"Your cost per hour is on the high side";
    $("subscriptionSummary").textContent=hours===0?"Your estimated yearly cost is "+money(annual)+". Enter your average weekly playtime to calculate cost per hour.":name+" costs about "+money(hourly)+" per hour based on your estimated playtime.";
    $("hourCost").textContent=hourly===null?"—":money(hourly);
    $("annualCost").textContent=money(annual);$("annualHours").textContent=Math.round(hours).toLocaleString("en-IN")+" hrs";$("monthlyCost").textContent=money(monthly);
    $("subscriptionNote").textContent="Value labels are rough usage indicators, not a judgement of the service. Include games, cloud saves, online play and other benefits in your decision.";
    subscriptionReport=["VIZ SAGA SUBSCRIPTION REPORT",name,"Entered price: "+money(price),"Billing period: "+months+" months","Estimated annual cost: "+money(annual),"Estimated yearly playtime: "+Math.round(hours)+" hours","Cost per play hour: "+(hourly===null?"Not available":money(hourly))].join("\n");
  });
  $("copySubscription").addEventListener("click",()=>subscriptionReport&&safeCopy(subscriptionReport,$("copySubscription")));

  const checks={
    pc:[
      "Check that your game and graphics drivers are from the device or GPU manufacturer's official source.",
      "Confirm Windows and your game are updated; restart after major updates.",
      "Check free SSD space and close unnecessary background apps before launching.",
      "Set your monitor to its supported refresh rate in display settings.",
      "Check temperatures and fan airflow; clean dust safely with the device powered off.",
      "Use a stable network connection and pause large downloads while playing."
    ],
    console:[
      "Install the latest stable system software and game updates.",
      "Keep the console in an open, ventilated position.",
      "Check available storage and remove games you no longer use.",
      "Use a wired connection where practical, or improve Wi-Fi signal strength.",
      "Check display resolution, HDR and refresh-rate settings supported by your TV.",
      "Keep controllers charged and check for controller firmware updates if available."
    ],
    mobile:[
      "Update the game and your phone's operating system.",
      "Close heavy background apps and pause large downloads.",
      "Keep the phone cool; avoid direct sunlight and blocked vents.",
      "Use a stable Wi-Fi or mobile data connection with good signal.",
      "Check in-game graphics and frame-rate settings for a stable balance.",
      "Avoid playing in excessive heat while fast charging; protect battery health."
    ]
  };
  const tips={
    pc:["Consistency beats peak numbers","A clean startup and stable drivers can help avoid stutters. Change one setting at a time so you can tell what helped."],
    console:["Give your console room to breathe","Keep vents clear and avoid enclosed cabinets. Heat can cause noise and performance problems."],
    mobile:["Sustained performance matters","A cooler phone often maintains performance longer. Lower one graphics setting if frame pacing becomes unstable."]
  };
  function renderChecks(){
    const type=$("deviceType").value, list=$("checklistItems");
    list.innerHTML="";
    checks[type].forEach((label,index)=>{
      const item=document.createElement("label");item.className="check-item";
      const input=document.createElement("input");input.type="checkbox";input.dataset.index=String(index);
      const text=document.createElement("span");text.textContent=label;
      input.addEventListener("change",updateProgress);item.append(input,text);list.append(item);
    });
    $("performanceTipTitle").textContent=tips[type][0];$("performanceTip").textContent=tips[type][1];updateProgress();
  }
  function updateProgress(){
    const total=checks[$("deviceType").value].length, done=$("checklistItems").querySelectorAll("input:checked").length, pct=Math.round(done/total*100);
    $("checkProgressText").textContent=done+" of "+total+" checks completed";$("checkProgressPercent").textContent=pct+"%";$("checkProgressBar").style.width=pct+"%";
  }
  $("deviceType").addEventListener("change",renderChecks);
  $("resetChecklist").addEventListener("click",()=>{$("checklistItems").querySelectorAll("input").forEach(input=>input.checked=false);updateProgress();});
  renderChecks();
})();