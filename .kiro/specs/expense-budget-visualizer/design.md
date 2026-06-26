# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a zero-dependency, client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It provides a minimal, fast expense tracking experience with no setup, no server, and no framework overhead. All data lives in the browser's LocalStorage, making it portable and private.

The application renders as a single HTML page (`index.html`) referencing exactly one CSS file (`css/styles.css`) and one JavaScript file (`js/app.js`). Chart.js is loaded via CDN to power the pie chart visualization.

---

## Architecture

The application follows a simple **event-driven, single-page architecture** with no module bundler. The entire state is managed in memory as a JavaScript array that is synced to LocalStorage on every mutation.

```
┌─────────────────────────────────────────────────────────┐
│                     index.html                          │
│  ┌───────────────┐   ┌──────────────────────────────┐  │
│  │  Balance      │   │     Input Form               │  │
│  │  Display      │   │  (name / amount / category)  │  │
│  └───────────────┘   └──────────────────────────────┘  │
│  ┌──────────────────────┐  ┌───────────────────────┐   │
│  │  Transaction List    │  │   Pie Chart           │   │
│  │  (scrollable)        │  │   (Chart.js canvas)   │   │
│  └──────────────────────┘  └───────────────────────┘   │
└─────────────────────────────────────────────────────────┘
           │                        │
           ▼                        ▼
     js/app.js  ◄──────────► LocalStorage
```

**Data flow:**
1. User fills the Input Form and submits.
2. `app.js` validates the input.
3. On success: a Transaction object is created, pushed to the in-memory array, saved to LocalStorage, and all UI components (list, balance, chart) are re-rendered.
4. On delete: the transaction is removed from the array, LocalStorage is updated, and UI is re-rendered.
5. On page load: the array is hydrated from LocalStorage and UI is rendered from that state.

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <div id="app">
    <header>
      <h1>Expense Tracker</h1>
      <div id="balance-display">Total: $0.00</div>
    </header>

    <section id="form-section">
      <form id="transaction-form">
        <input id="item-name" type="text" placeholder="Item name" />
        <input id="item-amount" type="number" min="0.01" step="0.01" placeholder="Amount" />
        <select id="item-category">
          <option value="">Select category</option>
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Fun">Fun</option>
        </select>
        <button type="submit">Add</button>
        <p id="form-error" class="error hidden"></p>
      </form>
    </section>

    <main id="main-content">
      <section id="transaction-section">
        <h2>Transactions</h2>
        <ul id="transaction-list"></ul>
      </section>

      <section id="chart-section">
        <h2>Spending by Category</h2>
        <canvas id="spending-chart"></canvas>
        <p id="chart-empty" class="hidden">No data yet.</p>
      </section>
    </main>
  </div>
</body>
```

### JavaScript Module: `js/app.js`

All logic lives in a single file, organized into clearly named functions:

| Function | Responsibility |
|---|---|
| `loadTransactions()` | Reads and parses the transaction array from LocalStorage |
| `saveTransactions(transactions)` | Serializes and writes the transaction array to LocalStorage |
| `validateForm(name, amount, category)` | Returns `{ valid, error }` based on field values |
| `addTransaction(name, amount, category)` | Creates a Transaction object, appends to array, saves, re-renders |
| `deleteTransaction(id)` | Removes transaction by ID from array, saves, re-renders |
| `renderTransactionList(transactions)` | Clears and rebuilds the `<ul>` DOM from the current array |
| `renderBalance(transactions)` | Recomputes and updates the balance display text |
| `renderChart(transactions)` | Computes category totals and updates the Chart.js instance |
| `renderAll(transactions)` | Calls renderTransactionList, renderBalance, renderChart |
| `formatCurrency(amount)` | Returns a string like `"$12.50"` from a number |
| `initApp()` | Entry point — loads data, attaches event listeners, initial render |

### CSS: `css/styles.css`

Single CSS file providing:
- CSS custom properties (variables) for colors and spacing
- Flexbox layout: header stacked on top, main content row (list + chart side by side), stacked on mobile via `@media` query
- Scrollable transaction list via `overflow-y: auto` and a fixed `max-height`
- Responsive canvas sizing for the chart
- Clean typography and minimal color palette

---

## Data Models

### Transaction Object

```javascript
{
  id: string,        // crypto.randomUUID() or Date.now().toString()
  name: string,      // item name, trimmed, non-empty
  amount: number,    // positive float, e.g. 12.50
  category: string,  // "Food" | "Transport" | "Fun"
  createdAt: number  // Unix timestamp ms, Date.now()
}
```

### LocalStorage Schema

```
Key:   "ebv_transactions"
Value: JSON array of Transaction objects
       e.g. [{"id":"...", "name":"Lunch", "amount":12.5, "category":"Food", "createdAt":1700000000000}]
```

If the key is absent or the value is not parseable JSON array, the app defaults to `[]`.

### Category Color Map

```javascript
const CATEGORY_COLORS = {
  Food:      "#FF6384",
  Transport: "#36A2EB",
  Fun:       "#FFCE56"
};
```

### Chart.js Configuration Sketch

```javascript
new Chart(ctx, {
  type: "pie",
  data: {
    labels: [...categories with non-zero totals],
    datasets: [{
      data: [...corresponding totals],
      backgroundColor: [...colors for non-zero categories]
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: { position: "bottom" }
    }
  }
});
```

The chart instance is stored in a module-level variable and destroyed/recreated on every `renderChart` call to avoid Chart.js canvas reuse warnings.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction addition grows the list

*For any* valid transaction (non-empty name, positive amount, valid category), submitting the form should increase the transaction list length by exactly 1, and the new entry should contain the submitted name, amount, and category.

**Validates: Requirements 1.2**

---

### Property 2: Invalid transactions are rejected and list is unchanged

*For any* transaction input where the name is empty, the amount is zero or negative, or the category is unselected, the validation logic should reject it and the transaction list should remain unchanged in both length and content.

**Validates: Requirements 1.3, 1.4**

---

### Property 3: Form resets after valid submission

*For any* valid transaction that is successfully submitted, all three form fields (name, amount, category) should be empty/reset to their default state afterward.

**Validates: Requirements 1.5**

---

### Property 4: Transaction list is ordered newest-first

*For any* sequence of transaction additions, the rendered transaction list should always display entries in reverse-chronological order (most recently added at the top).

**Validates: Requirements 2.1**

---

### Property 5: Transaction list items display correct data

*For any* valid transaction, its rendered list item should contain the exact item name, the amount formatted as a currency string with 2 decimal places and a `$` prefix, and the category label.

**Validates: Requirements 2.2**

---

### Property 6: Delete removes transaction from list and storage

*For any* set of transactions, deleting one specific transaction should result in the list no longer containing that transaction, and LocalStorage should not contain a transaction with that ID. All other transactions should remain present and unchanged.

**Validates: Requirements 2.4**

---

### Property 7: Balance equals sum of all transaction amounts

*For any* collection of transactions with arbitrary amounts, the balance display value should equal the exact arithmetic sum of all amounts, formatted as a currency string with 2 decimal places and a `$` prefix.

**Validates: Requirements 3.1**

---

### Property 8: Chart data values match per-category totals

*For any* set of transactions, each category represented in the Chart.js dataset should have a data value equal to the sum of amounts for all transactions in that category. Categories with a zero total should be absent from the dataset.

**Validates: Requirements 4.1, 4.4**

---

### Property 9: LocalStorage round-trip preserves transactions

*For any* set of transactions saved to LocalStorage by the app, re-initializing the app (calling `loadTransactions()`) should produce an array that is deeply equal to the original saved array — preserving id, name, amount, category, and createdAt for every transaction.

**Validates: Requirements 5.1, 5.2, 5.3**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Empty item name | Validator returns error; message shown inline; form not submitted |
| Amount = 0 or negative | Validator returns error; message shown inline; form not submitted |
| No category selected | Validator returns error; message shown inline; form not submitted |
| LocalStorage parse error | `try/catch` around `JSON.parse`; defaults to `[]` on failure |
| Chart.js not loaded (CDN down) | `renderChart` guards with `if (typeof Chart === 'undefined') return;` |
| `crypto.randomUUID` unavailable | Falls back to `Date.now().toString() + Math.random()` |

---

## Testing Strategy

Because this is a pure Vanilla JavaScript application with no build toolchain or test runner configured (per NFR-1: no test setup required), testing is done using **inline browser-executable test helpers** rather than a formal test framework.

### Unit Tests

Unit tests cover specific examples and edge cases for pure functions:

- `formatCurrency(12.5)` → `"$12.50"`
- `formatCurrency(0)` → `"$0.00"`
- `validateForm("", 10, "Food")` → `{ valid: false }`
- `validateForm("Lunch", -5, "Food")` → `{ valid: false }`
- `validateForm("Lunch", 10, "")` → `{ valid: false }`
- `validateForm("Lunch", 10, "Food")` → `{ valid: true }`
- Balance calculation with empty array → `0`
- Category aggregation with mixed transactions

### Property-Based Tests

Property tests verify universal correctness properties across randomly generated inputs. Since no test framework is mandated, these are written as self-contained browser scripts using a lightweight inline random generator, or alternatively using **fast-check** loaded via CDN for richer shrinking.

Each property test runs a minimum of **100 iterations** with randomized inputs.

**Property test tags:**
- `Feature: expense-budget-visualizer, Property 1: Valid transaction addition grows the list`
- `Feature: expense-budget-visualizer, Property 2: Invalid transactions are rejected and list is unchanged`
- `Feature: expense-budget-visualizer, Property 3: Form resets after valid submission`
- `Feature: expense-budget-visualizer, Property 4: Transaction list is ordered newest-first`
- `Feature: expense-budget-visualizer, Property 5: Transaction list items display correct data`
- `Feature: expense-budget-visualizer, Property 6: Delete removes transaction from list and storage`
- `Feature: expense-budget-visualizer, Property 7: Balance equals sum of all transaction amounts`
- `Feature: expense-budget-visualizer, Property 8: Chart data values match per-category totals`
- `Feature: expense-budget-visualizer, Property 9: LocalStorage round-trip preserves transactions`

### Integration / Smoke Tests

- Verify Chart.js script tag is present with CDN URL
- Verify `css/styles.css` and `js/app.js` are the only stylesheet/script files
- Verify LocalStorage key `"ebv_transactions"` is written after first transaction add
- Verify app initializes correctly with an empty LocalStorage
