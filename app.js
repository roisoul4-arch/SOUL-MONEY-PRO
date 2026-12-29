
const STORAGE_KEY = "soul_money_transactions_v1";
const GOAL_KEY = "soul_money_savings_goal_v1";

let transactions = [];
let savingsGoal = 0;

const $ = id => document.getElementById(id);

function loadData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (Array.isArray(saved)) {
      transactions = saved.filter(t =>
        t &&
        typeof t.description === "string" &&
        Number.isSafeInteger(t.amount) &&
        t.amount > 0 &&
        ["income", "expense"].includes(t.type)
      );
    }

    const goal = Number(localStorage.getItem(GOAL_KEY));
    savingsGoal = Number.isSafeInteger(goal) && goal > 0 ? goal : 0;

  } catch (error) {
    console.error("Erreur de lecture :", error);
    transactions = [];
    savingsGoal = 0;
  }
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
  } catch (error) {
    alert("Erreur : impossible de sauvegarder les opérations.");
    return false;
  }
}

function calculateTotals() {
  let income = 0;
  let expense = 0;

  transactions.forEach(t => {
    if (t.type === "income") {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });

  return {
    income,
    expense,
    balance: income - expense
  };
}

function addTransaction(event) {
  event.preventDefault();

  const description = $("description").value.trim();
  const amount = Number($("amount").value);
  const type = $("type").value;
  const category = $("category").value;

  if (
    !description ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    alert("Entre une description et un montant entier valide.");
    return;
  }

  const transaction = {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    description,
    amount,
    type,
    category,
    date: new Date().toISOString()
  };

  transactions.unshift(transaction);

  if (!saveTransactions()) {
    transactions.shift();
    return;
  }

  $("transactionForm").reset();
  updateDashboard();
}

function updateDashboard() {
  const totals = calculateTotals();

  $("balance").textContent = money(totals.balance);
  $("income").textContent = money(totals.income);
  $("expense").textContent = money(totals.expense);

  renderHistory();
  renderChart();
  renderCategories();
  renderSavings(totals.balance);
}

function renderHistory() {
  const history = $("history");
  history.replaceChildren();

  $("transactionCount").textContent =
    transactions.length + (
      transactions.length > 1 ? " opérations" : " opération"
    );

  if (transactions.length === 0) {
    history.textContent = "Aucune opération enregistrée.";
    return;
  }

  transactions.forEach(t => {
    const item = document.createElement("div");
    item.className = "transaction";

    const details = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = t.description;

    const date = document.createElement("p");
    const parsedDate = new Date(t.date);
    date.textContent =
      (t.category || "Autre") + " · " +
      (!Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleDateString("fr-FR")
        : "Date non disponible");

    details.append(title, date);

    const right = document.createElement("div");

    const amount = document.createElement("div");
    amount.className = "transaction-amount " +
      (t.type === "income" ? "income-color" : "expense-color");

    amount.textContent =
      (t.type === "income" ? "+ " : "- ") + money(t.amount);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Supprimer";

    deleteButton.addEventListener("click", () => {
      deleteTransaction(t.id);
    });

    right.append(amount, deleteButton);
    item.append(details, right);
    history.appendChild(item);
  });
}

function deleteTransaction(id) {
  if (!confirm("Supprimer cette opération ?")) return;

  const previous = transactions;
  transactions = transactions.filter(t => t.id !== id);

  if (!saveTransactions()) {
    transactions = previous;
    return;
  }

  updateDashboard();
}

function renderChart() {
  const chart = $("chart");
  chart.replaceChildren();

  const months = [];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - i,
      1
    );

    months.push({
      year: date.getFullYear(),
      month: date.getMonth(),
      label: date.toLocaleDateString("fr-FR", {
        month: "short"
      }),
      income: 0,
      expense: 0
    });
  }

  transactions.forEach(t => {
    const date = new Date(t.date);
    if (Number.isNaN(date.getTime())) return;

    const month = months.find(m =>
      m.year === date.getFullYear() &&
      m.month === date.getMonth()
    );

    if (!month) return;

    if (t.type === "income") {
      month.income += t.amount;
    } else {
      month.expense += t.amount;
    }
  });

  const maximum = Math.max(
    1,
    ...months.map(m => Math.max(m.income, m.expense))
  );

  months.forEach(m => {
    const group = document.createElement("div");
    group.className = "chart-month";

    const bars = document.createElement("div");
    bars.className = "bars";

    const incomeBar = document.createElement("div");
    incomeBar.className = "bar income-bar";
    incomeBar.style.height =
      Math.max(2, m.income / maximum * 140) + "px";
    incomeBar.title = "Revenus : " + money(m.income);

    const expenseBar = document.createElement("div");
    expenseBar.className = "bar expense-bar";
    expenseBar.style.height =
      Math.max(2, m.expense / maximum * 140) + "px";
    expenseBar.title = "Dépenses : " + money(m.expense);

    const label = document.createElement("div");
    label.className = "month-label";
    label.textContent = m.label;

    bars.append(incomeBar, expenseBar);
    group.append(bars, label);
    chart.appendChild(group);
  });
}

function renderCategories() {
  const container = $("categories");
  container.replaceChildren();

  const totals = {};

  transactions
    .filter(t => t.type === "expense")
    .forEach(t => {
      const category = t.category || "Autre";
      totals[category] = (totals[category] || 0) + t.amount;
    });

  const entries = Object.entries(totals);
  const totalExpense = entries.reduce(
    (sum, entry) => sum + entry[1], 0
  );

  if (entries.length === 0) {
    container.textContent = "Aucune dépense enregistrée.";
    return;
  }

  entries.sort((a, b) => b[1] - a[1]);

  entries.forEach(([category, amount]) => {
    const percentage = totalExpense
      ? amount / totalExpense * 100
      : 0;

    const row = document.createElement("div");
    row.className = "category-row";

    const info = document.createElement("div");
    info.className = "category-info";

    const name = document.createElement("span");
    name.textContent = category;

    const value = document.createElement("strong");
    value.textContent = money(amount);

    info.append(name, value);

    const track = document.createElement("div");
    track.className = "category-track";

    const fill = document.createElement("div");
    fill.className = "category-fill";
    fill.style.width = percentage + "%";

    track.appendChild(fill);
    row.append(info, track);
    container.appendChild(row);
  });
}

function renderSavings(balance) {
  $("savedAmount").textContent = money(Math.max(0, balance));

  if (savingsGoal <= 0) {
    $("savingsProgress").style.width = "0%";
    $("savingsText").textContent = "Aucun objectif défini.";
    $("savingsGoal").value = "";
    return;
  }

  $("savingsGoal").value = savingsGoal;

  const saved = Math.max(0, balance);
  const percentage = Math.min(
    100,
    saved / savingsGoal * 100
  );

  $("savingsProgress").style.width = percentage + "%";

  $("savingsText").textContent =
    percentage.toFixed(1) + "% de votre objectif atteint (" +
    money(savingsGoal) + ").";
}

function saveSavingsGoal() {
  const goal = Number($("savingsGoal").value);

  if (!Number.isSafeInteger(goal) || goal <= 0) {
    alert("Entre un objectif d'épargne valide.");
    return;
  }

  try {
    localStorage.setItem(GOAL_KEY, String(goal));
    savingsGoal = goal;
    renderSavings(calculateTotals().balance);
    alert("Objectif d'épargne enregistré !");
  } catch (error) {
    alert("Impossible d'enregistrer l'objectif.");
  }
}

$("transactionForm").addEventListener(
  "submit",
  addTransaction
);

$("saveGoal").addEventListener(
  "click",
  saveSavingsGoal
);

loadData();
updateDashboard();
