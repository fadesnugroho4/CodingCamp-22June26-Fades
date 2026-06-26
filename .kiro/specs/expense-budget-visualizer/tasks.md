# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement the Expense & Budget Visualizer as a single-page client-side web app using plain HTML, CSS, and Vanilla JavaScript. The implementation proceeds in this order: project scaffold → data layer → UI rendering → form logic → chart → persistence → responsive layout → final wiring.

All code lives in exactly three files: `index.html`, `css/styles.css`, and `js/app.js`.

---

## Tasks

- [ ] 1. Scaffold the project structure and base HTML
  - Create `index.html` with the full semantic HTML structure: `<header>` containing balance display, `<section>` for the input form, and `<main>` split into transaction list section and chart section
  - Add `<link>` to `css/styles.css` and `<script src="js/app.js" defer>` in the `<head>`
  - Add Chart.js CDN `<script>` tag before `js/app.js`
  - Create empty `css/styles.css` and `js/app.js` files
  - Include all required IDs and classes: `#balance-display`, `#transaction-form`, `#item-name`, `#item-amount`, `#item-category`, `#form-error`, `#transaction-list`, `#spending-chart`, `#chart-empty`
  - _Requirements: 6.1, 6.2, 4.6_

- [ ] 2. Implement the data model and LocalStorage layer in `js/app.js`
  - [ ] 2.1 Implement data utilities
    - Define the `CATEGORIES` constant array `["Food", "Transport", "Fun"]` and `CATEGORY_COLORS` map
    - Implement `formatCurrency(amount)` — returns a `$X.XX` string from a number
    - Implement `generateId()` — returns `crypto.randomUUID()` with fallback to `Date.now().toString() + Math.random()`
    - _Requirements: 2.2, 3.1_
  - [ ]* 2.2 Write unit tests for `formatCurrency`
    - Test: `formatCurrency(12.5)` → `"$12.50"`
    - Test: `formatCurrency(0)` → `"$0.00"`
    - Test: `formatCurrency(1000)` → `"$1000.00"`
    - _Requirements: 2.2, 3.1_

  - [ ] 2.3 Implement LocalStorage read/write functions
    - Implement `loadTransactions()` — reads `"ebv_transactions"` key from LocalStorage, parses JSON, returns array; wraps in `try/catch` and returns `[]` on any error or missing key
    - Implement `saveTransactions(transactions)` — serializes array to JSON and writes to `"ebv_transactions"` key
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [ ]* 2.4 Write property test for LocalStorage round-trip (Property 9)
    - **Property 9: LocalStorage round-trip preserves transactions**
    - For 100 randomly generated transaction arrays, call `saveTransactions` then `loadTransactions` and assert deep equality
    - **Validates: Requirements 5.1, 5.2, 5.3**

- [ ] 3. Implement the balance calculation and display
  - [ ] 3.1 Implement `renderBalance(transactions)`
    - Sum all `transaction.amount` values
    - Update `#balance-display` text content using `formatCurrency(total)`
    - Display `$0.00` when the array is empty
    - _Requirements: 3.1, 3.4_
  - [ ]* 3.2 Write property test for balance calculation (Property 7)
    - **Property 7: Balance equals sum of all transaction amounts**
    - For 100 randomly generated transaction arrays, call `renderBalance` and compare `#balance-display` text against the independently computed sum formatted via `formatCurrency`
    - **Validates: Requirements 3.1**

- [ ] 4. Implement the transaction list rendering
  - [ ] 4.1 Implement `renderTransactionList(transactions)`
    - Clear `#transaction-list` (`innerHTML = ""`)
    - Sort transactions by `createdAt` descending (newest first)
    - For each transaction, create an `<li>` containing: name span, formatted amount span, category span, and a delete `<button data-id="...">` 
    - Append all `<li>` elements to `#transaction-list`
    - _Requirements: 2.1, 2.2_
  - [ ]* 4.2 Write property test for transaction list ordering (Property 4)
    - **Property 4: Transaction list is ordered newest-first**
    - For 100 randomly ordered transaction arrays, call `renderTransactionList` and verify `#transaction-list` children are sorted by `createdAt` descending
    - **Validates: Requirements 2.1**
  - [ ]* 4.3 Write property test for transaction list item content (Property 5)
    - **Property 5: Transaction list items display correct data**
    - For 100 randomly generated transactions, verify each rendered `<li>` contains the exact name, formatted amount string, and category
    - **Validates: Requirements 2.2**

- [ ] 5. Checkpoint — Ensure balance and list render correctly
  - Open `index.html` in a browser with manually hardcoded test data in `js/app.js` (a temporary array of 2–3 transactions)
  - Verify balance shows correct sum, list shows items in newest-first order with correct data
  - Remove hardcoded test data after verification
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement the pie chart rendering
  - [ ] 6.1 Implement `renderChart(transactions)`
    - Compute per-category totals by summing `amount` for all transactions in each category
    - Filter to only categories with total > 0
    - If the filtered list is empty, show `#chart-empty` and hide the canvas; otherwise hide `#chart-empty` and show the canvas
    - Destroy the existing Chart.js instance (if any) before creating a new one to avoid canvas reuse errors
    - Create a new `Chart` instance on `#spending-chart` of type `"pie"` with labels, data values, and `backgroundColor` from `CATEGORY_COLORS`
    - Guard with `if (typeof Chart === 'undefined') return;`
    - _Requirements: 4.1, 4.4, 4.5, 4.6_
  - [ ]* 6.2 Write property test for chart data values (Property 8)
    - **Property 8: Chart data values match per-category totals**
    - For 100 randomly generated transaction arrays, call `renderChart` and read back the Chart.js instance data; verify each label's data value equals the independently computed category sum; verify zero-total categories are absent
    - **Validates: Requirements 4.1, 4.4**

- [ ] 7. Implement form validation and submission logic
  - [ ] 7.1 Implement `validateForm(name, amount, category)`
    - Returns `{ valid: true }` only when name (trimmed) is non-empty, amount is a finite number > 0, and category is a non-empty string in `CATEGORIES`
    - Returns `{ valid: false, error: "..." }` with a descriptive message otherwise
    - _Requirements: 1.3, 1.4_
  - [ ]* 7.2 Write property test for validation rejection (Property 2)
    - **Property 2: Invalid transactions are rejected and list is unchanged**
    - For 100 randomly generated invalid inputs (empty name, zero/negative amount, or blank category), verify `validateForm` returns `{ valid: false }` and the transaction list length does not change
    - **Validates: Requirements 1.3, 1.4**

  - [ ] 7.3 Implement `addTransaction(name, amount, category)` and `deleteTransaction(id)`
    - `addTransaction`: creates a Transaction object `{ id, name: name.trim(), amount: parseFloat(amount), category, createdAt: Date.now() }`, pushes to in-memory array, calls `saveTransactions`, calls `renderAll`
    - `deleteTransaction(id)`: filters the in-memory array to exclude the matching id, calls `saveTransactions`, calls `renderAll`
    - _Requirements: 1.2, 2.4, 5.1, 5.2_
  - [ ]* 7.4 Write property test for transaction addition (Property 1)
    - **Property 1: Valid transaction addition grows the list**
    - For 100 randomly generated valid transactions, call `addTransaction` and verify the transaction array length increased by exactly 1 and the new entry contains the submitted name, amount, and category
    - **Validates: Requirements 1.2**
  - [ ]* 7.5 Write property test for transaction deletion (Property 6)
    - **Property 6: Delete removes transaction from list and storage**
    - For 100 randomly generated transaction sets, pick a random transaction, call `deleteTransaction(id)`, and verify that transaction is absent from the in-memory array and from LocalStorage while all others remain
    - **Validates: Requirements 2.4**

  - [ ] 7.6 Wire form submit event listener
    - Attach `submit` event listener to `#transaction-form`
    - On submit: prevent default, read field values, call `validateForm`
    - On invalid: show `#form-error` with error message
    - On valid: hide `#form-error`, call `addTransaction`, reset form fields (`.reset()`)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [ ]* 7.7 Write property test for form reset after submission (Property 3)
    - **Property 3: Form resets after valid submission**
    - For 100 randomly generated valid transaction inputs, simulate form submit and verify all three fields are empty/reset to default after submission
    - **Validates: Requirements 1.5**

  - [ ] 7.8 Wire delete button event delegation on `#transaction-list`
    - Attach a single `click` event listener to `#transaction-list` (event delegation)
    - On click: check if `event.target` matches `[data-id]` delete button; call `deleteTransaction(event.target.dataset.id)`
    - _Requirements: 2.4_

- [ ] 8. Checkpoint — Ensure full CRUD and chart work end-to-end
  - Add several transactions across all three categories, verify list, balance, and chart update correctly
  - Delete a transaction, verify list, balance, and chart update correctly
  - Reload the page, verify all transactions are restored from LocalStorage
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Implement `renderAll` and `initApp` entry point
  - Implement `renderAll(transactions)` — calls `renderTransactionList`, `renderBalance`, and `renderChart` in sequence
  - Implement `initApp()`:
    - Calls `loadTransactions()` and stores in the in-memory `transactions` variable
    - Calls `renderAll(transactions)` for initial render
  - Call `initApp()` at the bottom of `js/app.js` (or via `DOMContentLoaded` event listener)
  - _Requirements: 5.3, 5.4_

- [ ] 10. Write CSS layout and styles in `css/styles.css`
  - Define CSS custom properties: `--color-food`, `--color-transport`, `--color-fun`, `--bg`, `--surface`, `--text`, `--accent`, base spacing values
  - Style the overall page: neutral background, centered max-width container, clean sans-serif font
  - Style `<header>`: flex row, app title left, balance display right, prominent balance font size
  - Style `#form-section`: card-style container, flex row for inputs and button, gap spacing
  - Style `#main-content`: flex row with `#transaction-section` and `#chart-section` side by side, equal width
  - Style `#transaction-list`: `max-height: 400px`, `overflow-y: auto`, remove list bullets
  - Style each `<li>`: flex row, name left, amount center, category and delete button right; hover background
  - Style `#spending-chart` canvas: responsive width, reasonable height cap
  - Style `#form-error`: red color, small font, hidden by default (`.hidden { display: none }`)
  - Add `@media (max-width: 640px)` breakpoint: stack `#main-content` to column, stack form inputs to column
  - _Requirements: 6.3, 6.4, 6.5_

- [ ] 11. Final checkpoint — Cross-browser and responsive verification
  - Open `index.html` in Chrome, Firefox, and Edge; verify full functionality in each
  - Resize viewport to mobile width; verify layout stacks correctly
  - Verify all form validation error messages display correctly
  - Verify LocalStorage persists correctly across page reloads
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests are placed immediately after the feature they validate to catch regressions early
- The chart instance must be destroyed before recreation — store it in a module-level `let chartInstance = null` variable
- Use `parseFloat` when reading the amount field value; never store amounts as strings
- All event listeners use delegation where possible to avoid stale references after re-render
