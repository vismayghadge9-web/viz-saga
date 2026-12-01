(() => {
  "use strict";
  const plans = {
    plus: {1:{total:99,monthly:99,saving:0},3:{total:269,monthly:89.67,saving:28},6:{total:499,monthly:83.17,saving:95},12:{total:899,monthly:74.92,saving:289}},
    pro: {1:{total:199,monthly:199,saving:0},3:{total:549,monthly:183,saving:48},6:{total:999,monthly:166.5,saving:195},12:{total:1799,monthly:149.92,saving:589}}
  };
  const money = amount => "₹" + Math.round(amount).toLocaleString("en-IN");
  document.querySelectorAll("[data-plan]").forEach(select => {
    const plan = select.dataset.plan;
    const price = document.getElementById(plan + "Price");
    const meta = document.getElementById(plan + "PriceMeta");
    const update = () => {
      const term = plans[plan]?.[select.value];
      if (!term || !price || !meta) return;
      price.textContent = money(term.total);
      const duration = Number(select.value);
      const perMonth = duration === 1 ? "per month" : "≈ " + money(term.monthly) + " / month";
      const saving = term.saving ? "Save " + money(term.saving) + " vs monthly" : "Monthly plan";
      meta.textContent = perMonth + " · " + saving;
    };
    select.addEventListener("change", update);
    update();
  });
})();
