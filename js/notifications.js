let notificationPermission = "default";
const notifiedCategories = new Set();

if ("Notification" in window) {
  notificationPermission = Notification.permission || "default";
}

function sendNotification(title, body) {
  if (notificationPermission !== "granted") return;

  const options = {
    body,
    icon: "./assets/icons/icon-192.png",
    badge: "./assets/icons/icon-192.png",
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    }
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => registration.showNotification(title, options))
      .catch(() => {
        new Notification(title, options);
      });
    return;
  }

  new Notification(title, options);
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
          sendNotification(
            "Budget Alert",
            `${budget.category}: You've reached ${percent}% of your limit`
          );
          notifiedCategories.add(budget.category);
        }
      });
    }
  );
}

window.checkBudgetAlerts = checkBudgetAlerts;
window.requestNotificationPermission = requestNotificationPermission;
window.sendNotification = sendNotification;
