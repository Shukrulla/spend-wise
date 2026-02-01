const BUDGET_COLORS = {
  Food: "from-amber-300 to-yellow-200",
  Transport: "from-purple-300 to-fuchsia-200",
  Entertainment: "from-orange-300 to-amber-200",
  Shopping: "from-rose-300 to-pink-200",
  Bills: "from-sky-300 to-blue-200",
  Health: "from-lime-300 to-emerald-200",
  Other: "from-teal-300 to-cyan-200"
};

const BUDGET_ICONS = window.CATEGORY_ICONS || {
  Food: "ph-fork-knife",
  Transport: "ph-bus",
  Entertainment: "ph-film-strip",
  Shopping: "ph-bag",
  Bills: "ph-receipt",
  Health: "ph-heartbeat",
  Other: "ph-grid-four"
};

function renderBudgets() {
  const container = document.getElementById("view-budgets");
  if (!container) return;

  container.innerHTML = `
    <section class="mb-6">
      <h1 class="text-xl font-semibold">Budgets</h1>
      <p class="text-sm text-slate-400">Loading budgets...</p>
    </section>
  `;

  Promise.all([getAllBudgets(), getAllTransactions()])
    .then(([budgets, transactions]) => {
      const categories =
        window.CATEGORIES || ["Food", "Transport", "Entertainment", "Shopping", "Bills", "Health", "Other"];
      const budgetMap = new Map(budgets.map((b) => [b.category, b.limit]));
      const now = new Date();
      const currentMonth = now.toISOString().slice(0, 7);
      const expenses = transactions.filter(
        (tx) =>
          tx.type === "expense" &&
          typeof tx.date === "string" &&
          tx.date.startsWith(currentMonth)
      );

      const spentByCategory = {};
      categories.forEach((category) => {
        spentByCategory[category] = 0;
      });

      expenses.forEach((tx) => {
        if (spentByCategory[tx.category] !== undefined) {
          spentByCategory[tx.category] += Number(tx.amount || 0);
        }
      });

      const totalSpent = expenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      const totalLimit = categories.reduce(
        (sum, category) => sum + Number(budgetMap.get(category) || 0),
        0
      );
      const totalPercent = totalLimit ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

      container.innerHTML = `
        <section class="mb-6">
          <h1 class="text-xl font-semibold">Budgets</h1>
          <p class="text-sm text-slate-400">Track monthly limits at a glance</p>
        </section>

        <section class="bg-slate-800 border border-slate-700 rounded-2xl p-5 mb-6">
          <div class="flex items-center justify-between mb-3">
            <div>
              <p class="text-sm text-slate-400 flex items-center gap-2">
                <i class="ph ph-trend-up"></i>
                Total spending
              </p>
              <p class="text-2xl font-semibold">$${totalSpent.toFixed(2)}</p>
            </div>
            <div class="text-right">
              <p class="text-xs text-slate-400">Limit</p>
              <p class="text-sm">${totalLimit ? `$${totalLimit.toFixed(2)}` : "Set budgets"}</p>
            </div>
          </div>
          <div class="bg-slate-700 rounded-full h-3 overflow-hidden">
            <div
              class="h-3 rounded-full bg-gradient-to-r from-emerald-400 to-lime-300"
              style="width: ${totalPercent}%;"
            ></div>
          </div>
        </section>

        <section class="space-y-4">
          ${categories
            .map((category) => {
              const limit = Number(budgetMap.get(category) || 0);
              const spent = spentByCategory[category] || 0;
              const percent = limit ? Math.min((spent / limit) * 100, 100) : 0;
              const color = BUDGET_COLORS[category] || "from-slate-300 to-slate-200";

              return `
                <div class="bg-slate-800 border border-slate-700 rounded-2xl p-4">
                  <div class="flex items-center justify-between mb-3">
                    <div>
                      <p class="text-sm text-slate-400 flex items-center gap-2">
                        <i class="ph ${BUDGET_ICONS[category] || "ph-tag"}"></i>
                        ${category}
                      </p>
                      <p class="text-lg font-semibold">${limit ? `$${spent.toFixed(2)}` : "$0.00"}</p>
                    </div>
                    <button
                      class="edit-budget text-xs text-emerald-400"
                      data-category="${category}"
                    >
                      ${limit ? "Edit" : "Set limit"}
                    </button>
                  </div>
                  <div class="bg-slate-700 rounded-full h-8 overflow-hidden relative">
                    <div
                      class="h-8 bg-gradient-to-r ${color} rounded-full"
                      style="width: ${percent}%;"
                    ></div>
                    <div class="absolute inset-0 flex items-center justify-between px-4 text-xs text-slate-900">
                      <span class="font-semibold">${Math.round(percent)}%</span>
                      <span class="font-semibold">${limit ? `$${limit.toFixed(2)}` : "No limit"}</span>
                    </div>
                  </div>
                  <div class="budget-input hidden mt-3" data-input="${category}">
                    <div class="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Set monthly limit"
                        class="w-full bg-slate-700 border border-slate-600 text-white rounded-lg p-2"
                        value="${limit || ""}"
                      />
                      <button
                        class="save-budget bg-emerald-500 text-white rounded-lg px-3 py-2"
                        data-category="${category}"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </section>
      `;

      container.querySelectorAll(".edit-budget").forEach((button) => {
        button.addEventListener("click", () => {
          const category = button.dataset.category;
          const inputRow = container.querySelector(`[data-input="${category}"]`);
          if (inputRow) inputRow.classList.toggle("hidden");
        });
      });

      container.querySelectorAll(".save-budget").forEach((button) => {
        button.addEventListener("click", () => {
          const category = button.dataset.category;
          const inputRow = container.querySelector(`[data-input="${category}"] input`);
          const limit = Number(inputRow.value);
          if (!limit || limit <= 0) return;
          setBudget(category, limit).then(() => {
            window.vibration.vibrate();
            renderBudgets();
            requestNotificationPermission().then(() => {
              checkBudgetAlerts();
            });
          });
        });
      });
    })
    .catch(() => {
      container.innerHTML = `
        <section class="mb-6">
          <h1 class="text-xl font-semibold">Budgets</h1>
          <p class="text-sm text-slate-400">Unable to load budgets</p>
        </section>
      `;
    });
}

window.renderBudgets = renderBudgets;
