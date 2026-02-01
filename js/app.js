window.CATEGORIES = [
  "Food",
  "Transport",
  "Entertainment",
  "Shopping",
  "Bills",
  "Health",
  "Other"
];

window.CATEGORY_ICONS = {
  Food: "ph-fork-knife",
  Transport: "ph-bus",
  Entertainment: "ph-film-strip",
  Shopping: "ph-bag",
  Bills: "ph-receipt",
  Health: "ph-heartbeat",
  Other: "ph-grid-four"
};

const viewMap = {
  dashboard: "view-dashboard",
  transactions: "view-transactions",
  budgets: "view-budgets"
};

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 2200);
}

function setActiveView(view) {
  Object.keys(viewMap).forEach((key) => {
    const section = document.getElementById(viewMap[key]);
    if (!section) return;
    if (key === view) {
      section.classList.remove("hidden");
    } else {
      section.classList.add("hidden");
    }
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    if (button.dataset.view === view) {
      button.classList.add("text-emerald-400");
      button.classList.remove("text-slate-500");
    } else {
      button.classList.remove("text-emerald-400");
      button.classList.add("text-slate-500");
    }
  });

  if (view === "dashboard") renderDashboard();
  if (view === "transactions") renderTransactions();
  if (view === "budgets") renderBudgets();
}

function toggleOfflineBanner() {
  const banner = document.getElementById("offline-banner");
  if (!banner) return;
  if (navigator.onLine) {
    banner.classList.add("hidden");
  } else {
    banner.classList.remove("hidden");
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

initDB().then(() => {
  toggleOfflineBanner();
  setActiveView("dashboard");
});

window.addEventListener("online", toggleOfflineBanner);
window.addEventListener("offline", toggleOfflineBanner);

document.querySelectorAll(".nav-btn").forEach((button) => {
  button.addEventListener("click", () => setActiveView(button.dataset.view));
});

window.setActiveView = setActiveView;
window.showToast = showToast;
