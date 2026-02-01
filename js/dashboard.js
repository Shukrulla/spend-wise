const CATEGORY_COLORS = {
  Food: "#22c55e",
  Transport: "#38bdf8",
  Entertainment: "#f97316",
  Shopping: "#f43f5e",
  Bills: "#a855f7",
  Health: "#eab308",
  Other: "#94a3b8"
};

function renderDashboard() {
  const container = document.getElementById("view-dashboard");
  if (!container) return;

  Promise.all([getAllTransactions(), getAllBudgets()]).then(
    ([transactions]) => {
      const now = new Date();
      const currentMonth = now.toISOString().slice(0, 7);
      const monthTx = transactions.filter(
        (tx) =>
          typeof tx.date === "string" && tx.date.startsWith(currentMonth)
      );

      const income = monthTx
        .filter((tx) => tx.type === "income")
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      const expenses = monthTx
        .filter((tx) => tx.type === "expense")
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      const balance = income - expenses;

      const recent = [...transactions]
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 5);

      container.innerHTML = `
        <section class="flex items-center justify-between mb-6">
          <div>
            <h1 class="text-xl font-semibold">Finance</h1>
            <p class="text-sm text-slate-400">${currentMonth} overview</p>
          </div>
          <button
            id="share-summary"
            class="rounded-full border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-slate-100 flex items-center gap-2"
          >
            <i class="ph ph-share-network"></i>
            Share
          </button>
        </section>

        <section class="bg-gradient-to-br from-emerald-400/15 via-emerald-500/5 to-slate-900 border border-emerald-500/30 rounded-3xl p-5 mb-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-xs text-emerald-200 flex items-center gap-2">
                <i class="ph ph-chart-line"></i>
                Total Balance
              </p>
              <p class="text-3xl font-semibold">$${balance.toFixed(2)}</p>
              <p class="text-xs text-slate-300 mt-1">Income $${income.toFixed(2)} · Expenses $${expenses.toFixed(2)}</p>
            </div>
            <button
              id="enable-alerts"
              class="rounded-full bg-emerald-400 text-slate-900 px-3 py-2 text-xs font-semibold"
            >
              Enable Alerts
            </button>
          </div>
          <div class="mt-4 flex gap-2">
            <button
              id="quick-add"
              class="flex-1 rounded-full bg-slate-950/70 border border-slate-800 text-sm py-2 flex items-center justify-center gap-2"
            >
              <i class="ph ph-plus-circle"></i> Add
            </button>
            <button
              id="go-budgets"
              class="flex-1 rounded-full bg-slate-950/70 border border-slate-800 text-sm py-2 flex items-center justify-center gap-2"
            >
              <i class="ph ph-wallet"></i> Budgets
            </button>
          </div>
        </section>

        <section class="bg-slate-900/80 border border-slate-800 rounded-3xl p-4 mb-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-semibold">Spending mix</h2>
            <span class="text-xs text-slate-400">${currentMonth}</span>
          </div>
          <div class="flex flex-col items-center">
            <canvas id="expense-chart" width="220" height="220"></canvas>
            <div id="chart-legend" class="mt-4 text-xs text-slate-300 grid grid-cols-2 gap-2 w-full"></div>
          </div>
        </section>

        <section class="bg-slate-900/80 border border-slate-800 rounded-3xl p-4">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-base font-semibold">Recent</h2>
            <button
              id="go-transactions"
              class="text-xs text-emerald-300"
            >
              View all
            </button>
          </div>
          <div class="space-y-2">
            ${
              recent.length
                ? recent
                    .map(
                      (tx) => `
                        <div class="flex items-center justify-between bg-slate-950/50 rounded-2xl px-3 py-2">
                          <div class="flex items-center gap-3">
                            <div class="h-9 w-9 rounded-2xl bg-slate-800 flex items-center justify-center text-sm">
                              <i class="ph ${
                                tx.type === "income"
                                  ? "ph-arrow-up-right"
                                  : window.CATEGORY_ICONS?.[tx.category] || "ph-arrow-down-right"
                              }"></i>
                            </div>
                            <div>
                              <p class="text-sm">${tx.category || "Income"}${
                        tx.note ? ` • ${tx.note}` : ""
                      }</p>
                              <p class="text-xs text-slate-400">${tx.date || ""}</p>
                            </div>
                          </div>
                          <span class="text-sm ${
                            tx.type === "income" ? "text-emerald-400" : "text-rose-400"
                          }">$${Number(tx.amount || 0).toFixed(2)}</span>
                        </div>
                      `
                    )
                    .join("")
                : `<p class="text-sm text-slate-400">No transactions yet.</p>`
            }
          </div>
        </section>
      `;

      const enableButton = document.getElementById("enable-alerts");
      if (!("Notification" in window) || Notification.permission === "granted") {
        enableButton.classList.add("hidden");
      }

      enableButton.addEventListener("click", () => {
        requestNotificationPermission().then((permission) => {
          if (permission === "granted") {
            enableButton.classList.add("hidden");
            showToast("Alerts enabled");
          } else {
            showToast("Notifications blocked");
          }
        });
      });

      document.getElementById("quick-add").addEventListener("click", () => {
        setActiveView("transactions");
      });

      document.getElementById("go-budgets").addEventListener("click", () => {
        setActiveView("budgets");
      });

      document.getElementById("go-transactions").addEventListener("click", () => {
        setActiveView("transactions");
      });

      document.getElementById("share-summary").addEventListener("click", () => {
        const text = `My ${currentMonth} summary: Income $${income.toFixed(2)}, Expenses $${expenses.toFixed(2)}, Balance $${balance.toFixed(2)}.`;
        if (navigator.share) {
          navigator
            .share({
              title: "Finance Tracker",
              text
            })
            .then(() => showToast("Summary shared"))
            .catch(() => showToast("Share canceled"));
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(() => showToast("Copied to clipboard"));
        } else {
          showToast("Sharing not supported");
        }
      });

      drawExpenseChart(monthTx);
    }
  );
}

function drawExpenseChart(transactions) {
  const canvas = document.getElementById("expense-chart");
  const legend = document.getElementById("chart-legend");
  if (!canvas || !legend) return;

  const ctx = canvas.getContext("2d");
  const expenses = transactions.filter((tx) => tx.type === "expense");
  const totals = {};

  (window.CATEGORIES || []).forEach((category) => {
    totals[category] = 0;
  });

  expenses.forEach((tx) => {
    if (totals[tx.category] !== undefined) {
      totals[tx.category] += Number(tx.amount || 0);
    }
  });

  const sum = Object.values(totals).reduce((acc, val) => acc + val, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!sum) {
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(110, 110, 90, 0, Math.PI * 2);
    ctx.fill();
    legend.innerHTML = `<span class="col-span-2 text-center text-slate-400">No expenses this month</span>`;
    return;
  }

  let start = -Math.PI / 2;
  Object.keys(totals).forEach((category) => {
    const value = totals[category];
    if (!value) return;
    const slice = (value / sum) * Math.PI * 2;
    ctx.fillStyle = CATEGORY_COLORS[category] || "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(110, 110);
    ctx.arc(110, 110, 90, start, start + slice);
    ctx.closePath();
    ctx.fill();
    start += slice;
  });

  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(110, 110, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  legend.innerHTML = Object.keys(totals)
    .filter((category) => totals[category] > 0)
    .map(
      (category) => `
        <div class="flex items-center gap-2">
          <span class="inline-block w-3 h-3 rounded" style="background:${
            CATEGORY_COLORS[category] || "#94a3b8"
          }"></span>
          <span>${category}</span>
        </div>
      `
    )
    .join("");
}

window.renderDashboard = renderDashboard;
