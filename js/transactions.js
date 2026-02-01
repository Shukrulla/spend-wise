function renderTransactions() {
  const container = document.getElementById("view-transactions");
  if (!container) return;

  getAllTransactions().then((transactions) => {
    const sorted = [...transactions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = `
      <section class="mb-6">
        <h1 class="text-xl font-semibold">Transactions</h1>
        <p class="text-sm text-slate-400">Capture every movement</p>
      </section>

      <section class="bg-slate-900/80 border border-slate-800 rounded-3xl p-4 mb-6">
        <h2 class="text-base font-semibold mb-3">New entry</h2>
        <form id="transaction-form" class="space-y-3">
          <div class="bg-slate-950/60 border border-slate-800 rounded-2xl px-4 py-3">
            <p class="text-xs text-slate-400">Amount</p>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              class="w-full bg-transparent text-2xl font-semibold outline-none"
              required
            />
          </div>
          <input id="tx-type" type="hidden" value="" />
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="type-btn rounded-2xl border border-slate-800 py-2 text-sm"
              data-type="income"
            >
              <i class="ph ph-arrow-up-right"></i> Income
            </button>
            <button
              type="button"
              class="type-btn rounded-2xl border border-slate-800 py-2 text-sm"
              data-type="expense"
            >
              <i class="ph ph-arrow-down-right"></i> Expense
            </button>
          </div>
          <select
            id="tx-category"
            class="w-full bg-slate-800 border border-slate-700 text-white rounded-2xl p-3 hidden"
          >
            <option value="">Select category</option>
            ${(window.CATEGORIES || []).map((cat) => `<option value="${cat}">${cat}</option>`).join("")}
          </select>
          <div class="grid grid-cols-2 gap-2">
            <input
              id="tx-note"
              type="text"
              placeholder="Note"
              class="w-full bg-slate-800 border border-slate-700 text-white rounded-2xl p-3"
            />
            <input
              id="tx-date"
              type="date"
              value="${today}"
              class="w-full bg-slate-800 border border-slate-700 text-white rounded-2xl p-3"
              required
            />
          </div>
          <button
            type="submit"
            class="w-full bg-emerald-400 text-slate-900 rounded-2xl py-3 font-semibold"
          >
            Add transaction
          </button>
        </form>
      </section>

      <section class="bg-slate-900/80 border border-slate-800 rounded-3xl p-4">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold">History</h2>
          <span class="text-xs text-slate-400">${sorted.length} items</span>
        </div>
        <div class="space-y-2 max-h-[50vh] overflow-y-auto" id="transactions-list">
          ${
            sorted.length
              ? sorted
                  .map(
                    (tx) => `
                      <div class="flex items-center justify-between bg-slate-950/50 rounded-2xl px-3 py-2">
                        <div class="flex items-center gap-3">
                          <div class="h-9 w-9 rounded-2xl bg-slate-800 flex items-center justify-center text-sm">
                            <i class="ph ${
                              tx.type === "income"
                                ? "ph-arrow-up-right"
                                : window.CATEGORY_ICONS?.[tx.category] || "ph-receipt"
                            }"></i>
                          </div>
                          <div>
                            <p class="text-sm">${tx.category || "Income"}${
                      tx.note ? ` • ${tx.note}` : ""
                    }</p>
                            <p class="text-xs text-slate-400">${tx.date || ""}</p>
                          </div>
                        </div>
                        <div class="flex items-center gap-3">
                          <span class="text-sm ${
                            tx.type === "income" ? "text-emerald-400" : "text-rose-400"
                          }">$${Number(tx.amount || 0).toFixed(2)}</span>
                          <button
                            class="delete-tx text-sm text-rose-400"
                            data-id="${tx.id}"
                            aria-label="Delete transaction"
                          >
                            <i class="ph ph-trash"></i>
                          </button>
                        </div>
                      </div>
                    `
                  )
                  .join("")
              : `<p class="text-sm text-slate-400">No transactions yet.</p>`
          }
        </div>
      </section>
    `;

    const form = document.getElementById("transaction-form");
    const typeSelect = document.getElementById("tx-type");
    const categorySelect = document.getElementById("tx-category");
    const list = document.getElementById("transactions-list");

    container.querySelectorAll(".type-btn").forEach((button) => {
      button.addEventListener("click", () => {
        const value = button.dataset.type;
        typeSelect.value = value;
        container.querySelectorAll(".type-btn").forEach((btn) => {
          if (btn.dataset.type === value) {
            btn.classList.add("bg-emerald-400", "text-slate-900");
            btn.classList.remove("border-slate-800");
          } else {
            btn.classList.remove("bg-emerald-400", "text-slate-900");
            btn.classList.add("border", "border-slate-800");
          }
        });
        if (value === "expense") {
          categorySelect.classList.remove("hidden");
        } else {
          categorySelect.classList.add("hidden");
          categorySelect.value = "";
        }
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const amount = Number(document.getElementById("tx-amount").value);
      const type = typeSelect.value;
      const category = categorySelect.value;
      const note = document.getElementById("tx-note").value.trim();
      const date = document.getElementById("tx-date").value;

      if (!amount || amount <= 0 || !type) {
        showToast("Enter amount and type");
        return;
      }
      if (type === "expense" && !category) {
        showToast("Choose a category");
        return;
      }

      addTransaction({
        amount,
        type,
        category: type === "expense" ? category : "",
        note,
        date
      }).then(() => {
        window.vibration.vibrate();
        renderTransactions();
        requestNotificationPermission().then(() => {
          checkBudgetAlerts();
        });
      });
    });

    list.addEventListener("click", (event) => {
      const button = event.target.closest(".delete-tx");
      if (!button) return;
      const id = Number(button.dataset.id);
      deleteTransaction(id).then(() => {
        window.vibration.vibrate();
        renderTransactions();
        requestNotificationPermission().then(() => {
          checkBudgetAlerts();
        });
      });
    });
  });
}

window.renderTransactions = renderTransactions;
