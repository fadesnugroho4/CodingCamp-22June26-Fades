// Expense & Budget Visualizer – app.js

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------
const STORAGE_KEY            = "ebv_transactions";
const STORAGE_KEY_CATEGORIES = "ebv_categories";
const STORAGE_KEY_THEME      = "ebv_theme";

// ---------------------------------------------------------------------------
// Default categories and colors
// ---------------------------------------------------------------------------
const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];

const DEFAULT_COLORS = {
  Food:      "#FF6384",
  Transport: "#36A2EB",
  Fun:       "#FFCE56"
};

// Auto-generated palette for custom categories
const AUTO_PALETTE = [
  "#4BC0C0", "#9966FF", "#FF9F40", "#C9CBCF",
  "#E7E9ED", "#36A2EB", "#FF6384", "#FFCE56",
  "#7CFC00", "#FF7F50", "#6495ED", "#DC143C"
];

// ---------------------------------------------------------------------------
// In-memory state
// ---------------------------------------------------------------------------
let transactions  = [];
let categories    = [];     // array of { name, color }
let chartInstance = null;

// ---------------------------------------------------------------------------
// Category helpers
// ---------------------------------------------------------------------------

/** Load categories from LocalStorage or seed with defaults */
function loadCategories() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CATEGORIES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) { /* fall through */ }
  // Seed defaults
  return DEFAULT_CATEGORIES.map(function (name) {
    return { name: name, color: DEFAULT_COLORS[name] || "#aaaaaa" };
  });
}

function saveCategories(cats) {
  localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(cats));
}

/** Pick a color for a new custom category */
function pickColor(existingCount) {
  return AUTO_PALETTE[existingCount % AUTO_PALETTE.length];
}

/** Get color for a category name */
function getCategoryColor(name) {
  const found = categories.find(function (c) { return c.name === name; });
  return found ? found.color : "#aaaaaa";
}

/** Rebuild the <select> in the transaction form */
function rebuildCategorySelect() {
  const select = document.getElementById("item-category");
  if (!select) return;
  select.innerHTML = '<option value="">Select category</option>';
  categories.forEach(function (cat) {
    const opt = document.createElement("option");
    opt.value = cat.name;
    opt.textContent = cat.name;
    select.appendChild(opt);
  });
}

/** Render the category management list */
function renderCategoryList() {
  const ul = document.getElementById("category-list");
  if (!ul) return;
  ul.innerHTML = "";
  categories.forEach(function (cat) {
    const li = document.createElement("li");
    li.className = "cat-item";

    const swatch = document.createElement("span");
    swatch.className = "cat-swatch";
    swatch.style.background = cat.color;

    const label = document.createElement("span");
    label.className = "cat-label";
    label.textContent = cat.name;

    const delBtn = document.createElement("button");
    delBtn.className = "cat-delete";
    delBtn.textContent = "✕";
    delBtn.setAttribute("data-cat", cat.name);
    delBtn.title = "Delete category";

    li.appendChild(swatch);
    li.appendChild(label);
    li.appendChild(delBtn);
    ul.appendChild(li);
  });
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function formatCurrency(amount) {
  return "$" + Number(amount).toFixed(2);
}

function formatNumber(amount) {
  return Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Date.now().toString() + Math.random();
}

// ---------------------------------------------------------------------------
// LocalStorage — transactions
// ---------------------------------------------------------------------------

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    return [];
  }
}

function saveTransactions(txns) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
}

// ---------------------------------------------------------------------------
// Balance
// ---------------------------------------------------------------------------

function renderBalance(txns) {
  const total = txns.reduce(function (sum, t) { return sum + t.amount; }, 0);
  const el = document.getElementById("balance-display");
  if (el) el.textContent = formatNumber(total);
}

// ---------------------------------------------------------------------------
// Transaction list
// ---------------------------------------------------------------------------

function renderTransactionList(txns) {
  const list     = document.getElementById("transaction-list");
  const emptyMsg = document.getElementById("transaction-empty");
  if (!list) return;

  list.innerHTML = "";

  if (txns.length === 0) {
    if (emptyMsg) emptyMsg.classList.remove("hidden");
    return;
  }
  if (emptyMsg) emptyMsg.classList.add("hidden");

  const sorted = txns.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });

  sorted.forEach(function (t) {
    const li = document.createElement("li");

    const nameSpan = document.createElement("span");
    nameSpan.className = "txn-name";
    nameSpan.textContent = t.name;

    const amountSpan = document.createElement("span");
    amountSpan.className = "txn-amount";
    amountSpan.textContent = formatCurrency(t.amount);

    const categorySpan = document.createElement("span");
    categorySpan.className = "txn-category";
    categorySpan.textContent = t.category;
    categorySpan.setAttribute("data-category", t.category);
    categorySpan.style.background = getCategoryColor(t.category);
    // Use dark text for light badge colors
    const hex = getCategoryColor(t.category).replace("#", "");
    const r = parseInt(hex.substring(0,2),16);
    const g = parseInt(hex.substring(2,4),16);
    const b = parseInt(hex.substring(4,6),16);
    const luminance = (0.299*r + 0.587*g + 0.114*b) / 255;
    categorySpan.style.color = luminance > 0.55 ? "#1a1d23" : "#ffffff";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "txn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("data-id", t.id);

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);
    list.appendChild(li);
  });
}

// ---------------------------------------------------------------------------
// Pie chart
// ---------------------------------------------------------------------------

function renderChart(txns) {
  const canvas   = document.getElementById("spending-chart");
  const emptyMsg = document.getElementById("chart-empty");

  if (typeof Chart === "undefined") {
    if (canvas)   canvas.classList.add("hidden");
    if (emptyMsg) emptyMsg.classList.remove("hidden");
    return;
  }
  if (!canvas || !emptyMsg) return;

  // Compute totals using current categories
  const totals = {};
  categories.forEach(function (cat) { totals[cat.name] = 0; });
  txns.forEach(function (t) {
    if (totals[t.category] !== undefined) totals[t.category] += t.amount;
    // Handle transactions with deleted categories
    else totals[t.category] = (totals[t.category] || 0) + t.amount;
  });

  const activeNames = Object.keys(totals).filter(function (n) { return totals[n] > 0; });

  if (activeNames.length === 0) {
    emptyMsg.classList.remove("hidden");
    canvas.classList.add("hidden");
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    return;
  }

  emptyMsg.classList.add("hidden");
  canvas.classList.remove("hidden");
  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }

  chartInstance = new Chart(canvas.getContext("2d"), {
    type: "pie",
    data: {
      labels: activeNames,
      datasets: [{
        data: activeNames.map(function (n) { return totals[n]; }),
        backgroundColor: activeNames.map(function (n) { return getCategoryColor(n); })
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom" } }
    }
  });
}

// ---------------------------------------------------------------------------
// Monthly Summary
// ---------------------------------------------------------------------------

/** Build month picker options from all transactions */
function buildMonthPicker() {
  const picker = document.getElementById("summary-month-picker");
  if (!picker) return;

  const months = new Set();
  transactions.forEach(function (t) {
    const d = new Date(t.createdAt);
    months.add(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"));
  });

  // Always include current month
  const now = new Date();
  const currentKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  months.add(currentKey);

  const sorted = Array.from(months).sort().reverse();
  const previous = picker.value;

  picker.innerHTML = "";
  sorted.forEach(function (key) {
    const [year, month] = key.split("-");
    const label = new Date(Number(year), Number(month) - 1, 1)
      .toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = label;
    picker.appendChild(opt);
  });

  // Restore previous selection if still valid
  if (previous && sorted.includes(previous)) picker.value = previous;
  else picker.value = currentKey;
}

function renderMonthlySummary() {
  const picker     = document.getElementById("summary-month-picker");
  const emptyMsg   = document.getElementById("summary-empty");
  const table      = document.getElementById("summary-table");
  const tbody      = document.getElementById("summary-tbody");
  const grandTotal = document.getElementById("summary-grand-total");
  if (!picker || !emptyMsg || !table || !tbody) return;

  const selected = picker.value; // "YYYY-MM"
  if (!selected) return;

  const [year, month] = selected.split("-").map(Number);

  // Filter transactions for selected month
  const monthly = transactions.filter(function (t) {
    const d = new Date(t.createdAt);
    return d.getFullYear() === year && (d.getMonth() + 1) === month;
  });

  if (monthly.length === 0) {
    emptyMsg.classList.remove("hidden");
    table.classList.add("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");
  table.classList.remove("hidden");
  tbody.innerHTML = "";

  // Group by category
  const grouped = {};
  monthly.forEach(function (t) {
    if (!grouped[t.category]) grouped[t.category] = { count: 0, total: 0 };
    grouped[t.category].count += 1;
    grouped[t.category].total += t.amount;
  });

  let total = 0;
  Object.keys(grouped).sort().forEach(function (cat) {
    const row = document.createElement("tr");
    const color = getCategoryColor(cat);

    const tdCat = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "txn-category";
    badge.textContent = cat;
    badge.setAttribute("data-category", cat);
    badge.style.background = color;
    const hex = color.replace("#","");
    const r = parseInt(hex.substring(0,2),16);
    const g = parseInt(hex.substring(2,4),16);
    const b = parseInt(hex.substring(4,6),16);
    badge.style.color = ((0.299*r+0.587*g+0.114*b)/255) > 0.55 ? "#1a1d23" : "#ffffff";
    tdCat.appendChild(badge);

    const tdCount = document.createElement("td");
    tdCount.textContent = grouped[cat].count;

    const tdTotal = document.createElement("td");
    tdTotal.className = "summary-amount";
    tdTotal.textContent = formatCurrency(grouped[cat].total);

    row.appendChild(tdCat);
    row.appendChild(tdCount);
    row.appendChild(tdTotal);
    tbody.appendChild(row);
    total += grouped[cat].total;
  });

  if (grandTotal) grandTotal.textContent = formatCurrency(total);
}

// ---------------------------------------------------------------------------
// Validation & CRUD
// ---------------------------------------------------------------------------

function validateForm(name, amount, category) {
  if (!name || name.trim() === "") {
    return { valid: false, error: "Item name is required." };
  }
  const parsed = parseFloat(amount);
  if (!isFinite(parsed) || parsed <= 0) {
    return { valid: false, error: "Amount must be a positive number greater than zero." };
  }
  const catNames = categories.map(function (c) { return c.name; });
  if (!category || !catNames.includes(category)) {
    return { valid: false, error: "Please select a valid category." };
  }
  return { valid: true };
}

function addTransaction(name, amount, category) {
  const transaction = {
    id:        generateId(),
    name:      name.trim(),
    amount:    parseFloat(amount),
    category:  category,
    createdAt: Date.now()
  };
  transactions.push(transaction);
  saveTransactions(transactions);
  renderAll(transactions);
}

function deleteTransaction(id) {
  transactions = transactions.filter(function (t) { return t.id !== id; });
  saveTransactions(transactions);
  renderAll(transactions);
}

// ---------------------------------------------------------------------------
// renderAll
// ---------------------------------------------------------------------------

function renderAll(txns) {
  renderTransactionList(txns);
  renderBalance(txns);
  renderChart(txns);
  buildMonthPicker();
  renderMonthlySummary();
}

// ---------------------------------------------------------------------------
// initApp
// ---------------------------------------------------------------------------

function initApp() {
  // Load state
  categories   = loadCategories();
  transactions = loadTransactions();

  // Initial UI
  rebuildCategorySelect();
  renderCategoryList();
  renderAll(transactions);

  // ── Transaction form submit ──────────────────────────────────────────────
  const form      = document.getElementById("transaction-form");
  const formError = document.getElementById("form-error");

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const name     = document.getElementById("item-name").value;
      const amount   = document.getElementById("item-amount").value;
      const category = document.getElementById("item-category").value;
      const result   = validateForm(name, amount, category);

      if (!result.valid) {
        if (formError) {
          formError.textContent = result.error;
          formError.classList.remove("hidden");
        }
        return;
      }
      if (formError) {
        formError.textContent = "";
        formError.classList.add("hidden");
      }
      addTransaction(name, amount, category);
      form.reset();
    });
  }

  // ── Delete transaction delegation ───────────────────────────────────────
  const list = document.getElementById("transaction-list");
  if (list) {
    list.addEventListener("click", function (event) {
      const id = event.target.dataset.id;
      if (id) deleteTransaction(id);
    });
  }

  // ── Add custom category ──────────────────────────────────────────────────
  const addCatBtn  = document.getElementById("add-category-btn");
  const catError   = document.getElementById("category-error");
  const catInput   = document.getElementById("new-category-name");

  if (addCatBtn) {
    addCatBtn.addEventListener("click", function () {
      const name = catInput ? catInput.value.trim() : "";
      if (!name) {
        if (catError) { catError.textContent = "Category name cannot be empty."; catError.classList.remove("hidden"); }
        return;
      }
      const exists = categories.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); });
      if (exists) {
        if (catError) { catError.textContent = "Category \"" + name + "\" already exists."; catError.classList.remove("hidden"); }
        return;
      }
      if (catError) catError.classList.add("hidden");
      categories.push({ name: name, color: pickColor(categories.length) });
      saveCategories(categories);
      rebuildCategorySelect();
      renderCategoryList();
      if (catInput) catInput.value = "";
    });
  }

  // ── Delete custom category delegation ───────────────────────────────────
  const catList = document.getElementById("category-list");
  if (catList) {
    catList.addEventListener("click", function (event) {
      const catName = event.target.dataset.cat;
      if (!catName) return;
      // Prevent deleting if transactions use this category
      const inUse = transactions.some(function (t) { return t.category === catName; });
      if (inUse) {
        alert("Cannot delete \"" + catName + "\" — it is used by existing transactions.");
        return;
      }
      categories = categories.filter(function (c) { return c.name !== catName; });
      saveCategories(categories);
      rebuildCategorySelect();
      renderCategoryList();
    });
  }

  // ── Monthly summary picker change ────────────────────────────────────────
  const monthPicker = document.getElementById("summary-month-picker");
  if (monthPicker) {
    monthPicker.addEventListener("change", renderMonthlySummary);
  }
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", initApp);

// ---------------------------------------------------------------------------
// Dark / Light mode toggle
// ---------------------------------------------------------------------------
(function initTheme() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  if (localStorage.getItem(STORAGE_KEY_THEME) === "dark") {
    document.body.classList.add("dark");
    btn.textContent = "☀️";
  }
  btn.addEventListener("click", function () {
    const isDark = document.body.classList.toggle("dark");
    btn.textContent = isDark ? "☀️" : "🌙";
    localStorage.setItem(STORAGE_KEY_THEME, isDark ? "dark" : "light");
  });
})();
