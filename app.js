
const STORAGE_KEY = "soul_money_transactions_v1";

let transactions = [];

try {
  const saved = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
  );

  if (Array.isArray(saved)) {
    transactions = saved.filter(t =>
      t &&
      typeof t.description === "string" &&
      Number.isFinite(t.amount) &&
      t.amount > 0 &&
      ["income", "expense"].includes(t.type)
    );
  }
} catch {
  transactions = [];
}

function money(value) {
  return new Intl.NumberFormat("fr-FR").format(value) + " FCFA";
}

function saveTransactions() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
    return true;
  } catch {
    alert("Impossible de sauvegarder les données.");
    return false;
  }
}

function addTransaction() {
  const description = document
    .getElementById("description").value.trim();

  const amount = Number(
    document.getElementById("amount").value
  );

  const type = document.getElementById("type").value;

  if (!description || !Number.isSafeInteger(amount) || amount <= 0) {
    alert("Entre une description et un montant entier valide.");
    return;
  }

  const transaction = {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    description,
    amount,
    type,
    date: new Date().toLocaleDateString("fr-FR")
  };

  transactions.unshift(transaction);

  if (!saveTransactions()) {
    transactions.shift();
    return;
  }

  document.getElementById("description").value = "";
  document.getElementById("amount").value = "";

  updateDashboard();
}

function updateDashboard() {
  let income = 0;
  let expense = 0;

  transactions.forEach(t => {
    if (t.type === "income") {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });

  document.getElementById("balance").textContent =
    money(income - expense);

  document.getElementById("income").textContent =
    money(income);

  document.getElementById("expense").textContent =
    money(expense);

  const history = document.getElementById("history");
  history.replaceChildren();

  if (transactions.length === 0) {
    history.textContent = "Aucune opération";
    return;
  }

  transactions.forEach(t => {
    const item = document.createElement("div");
    item.className = "transaction";

    const title = document.createElement("strong");
    title.textContent = t.description;

    const detail = document.createElement("p");

    detail.textContent =
      (t.type === "income" ? "+ " : "- ") +
      money(t.amount) + " · " + t.date;

    item.append(title, detail);
    history.appendChild(item);
  });
}

updateDashboard();
