let dbInstance = null;

function initDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) return resolve(dbInstance);

    const request = indexedDB.open("fintrack_db", 1);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains("transactions")) {
        const store = db.createObjectStore("transactions", {
          keyPath: "id",
          autoIncrement: true
        });
        store.createIndex("date", "date", { unique: false });
      }

      if (!db.objectStoreNames.contains("budgets")) {
        db.createObjectStore("budgets", { keyPath: "category" });
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onerror = () => reject(request.error);
  });
}

function addTransaction(transaction) {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("transactions", "readwrite");
        const store = tx.objectStore("transactions");
        const request = store.add(transaction);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })
  );
}

function getAllTransactions() {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("transactions", "readonly");
        const store = tx.objectStore("transactions");
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      })
  );
}

function deleteTransaction(id) {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("transactions", "readwrite");
        const store = tx.objectStore("transactions");
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })
  );
}

function updateTransaction(id, data) {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("transactions", "readwrite");
        const store = tx.objectStore("transactions");
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          const existing = getReq.result;
          if (!existing) return resolve();
          const updated = { ...existing, ...data, id };
          const putReq = store.put(updated);
          putReq.onsuccess = () => resolve();
          putReq.onerror = () => reject(putReq.error);
        };
        getReq.onerror = () => reject(getReq.error);
      })
  );
}

function setBudget(category, limit) {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("budgets", "readwrite");
        const store = tx.objectStore("budgets");
        const request = store.put({ category, limit });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })
  );
}

function getAllBudgets() {
  return initDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("budgets", "readonly");
        const store = tx.objectStore("budgets");
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      })
  );
}

window.initDB = initDB;
window.addTransaction = addTransaction;
window.getAllTransactions = getAllTransactions;
window.deleteTransaction = deleteTransaction;
window.updateTransaction = updateTransaction;
window.setBudget = setBudget;
window.getAllBudgets = getAllBudgets;
