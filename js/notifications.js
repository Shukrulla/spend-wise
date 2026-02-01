let notificationPermission = "default";
const notifiedCategories = new Set();

if ("Notification" in window) {
  notificationPermission = Notification.permission || "default";
}

function requestNotificationPermission() {
  if (!("Notification" in window)) return Promise.resolve("unsupported");
  return Notification.requestPermission().then((permission) => {
    notificationPermission = permission;
    return permission;
  });
}

function checkBudgetAlerts() {
  if ("Notification" in window) {
    notificationPermission = Notification.permission || notificationPermission;
  }
  if (notificationPermission !== "granted") return;

  Promise.all([getAllBudgets(), getAllTransactions()]).then(
    ([budgets, transactions]) => {
      const now = new Date();
      const currentMonth = now.toISOString().slice(0, 7);
      const expenses = transactions.filter(
        (tx) =>
          tx.type === "expense" &&
          typeof tx.date === "string" &&
          tx.date.startsWith(currentMonth)
      );

      budgets.forEach((budget) => {
        const limit = Number(budget.limit);
        if (!limit || limit <= 0) return;

        const spent = expenses
          .filter((tx) => tx.category === budget.category)
          .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
        const percent = Math.round((spent / limit) * 100);

        if (percent >= 80 && !notifiedCategories.has(budget.category)) {
          new Notification("Budget Alert", {
            body: `${budget.category}: You've reached ${percent}% of your limit`
          });
          notifiedCategories.add(budget.category);
        }
      });
    }
  );
}

window.checkBudgetAlerts = checkBudgetAlerts;
window.requestNotificationPermission = requestNotificationPermission;
