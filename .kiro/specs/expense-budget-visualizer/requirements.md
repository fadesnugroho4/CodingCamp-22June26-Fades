# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to track personal expenses by entering transactions with a name, amount, and category. The app displays a running total balance, a scrollable transaction list with delete capability, and a live pie chart showing spending distribution by category. All data is persisted in the browser's LocalStorage with no backend required. The application can be run as a standalone HTML file or packaged as a browser extension.

## Glossary

- **App**: The Expense & Budget Visualizer web application
- **Transaction**: A single expense entry containing a name, amount, and category
- **Category**: One of three predefined spending categories — Food, Transport, or Fun
- **Transaction_List**: The scrollable UI component displaying all saved transactions
- **Balance_Display**: The UI element at the top of the page showing the total amount spent
- **Chart**: The pie chart visualizing spending distribution across categories
- **Input_Form**: The UI form used to enter new transaction data
- **LocalStorage**: The browser's built-in key-value persistence mechanism used to store transactions client-side
- **Validator**: The logic component responsible for checking that all required fields are filled before submission

---

## Requirements

### Requirement 1: Input Form

**User Story:** As a user, I want to fill in a form with expense details so that I can quickly add a new transaction to my tracker.

#### Acceptance Criteria

1. THE Input_Form SHALL provide three fields: Item Name (text), Amount (number), and Category (select with options Food, Transport, Fun).
2. WHEN a user submits the Input_Form with all fields filled, THE App SHALL create a new Transaction and add it to the Transaction_List.
3. WHEN a user submits the Input_Form, THE Validator SHALL check that Item Name is not empty, Amount is a positive number greater than zero, and Category is selected.
4. IF the Validator detects any field is empty or Amount is not a positive number, THEN THE App SHALL display an inline validation error message and prevent the Transaction from being created.
5. WHEN a Transaction is successfully added, THE Input_Form SHALL reset all fields to their default empty/unselected state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my expenses in a scrollable list so that I can review what I have spent.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all stored Transactions in reverse-chronological order (most recent first).
2. WHEN a Transaction is displayed, THE Transaction_List SHALL show the Item Name, Amount (formatted as currency with 2 decimal places), and Category for that Transaction.
3. WHEN the number of Transactions exceeds the visible area, THE Transaction_List SHALL scroll vertically without affecting the layout of other page components.
4. WHEN a user clicks the delete button on a Transaction, THE App SHALL remove that Transaction from the Transaction_List and from LocalStorage.
5. THE Transaction_List SHALL render within 100ms of a Transaction being added or deleted.

---

### Requirement 3: Total Balance Display

**User Story:** As a user, I want to see my total amount spent at the top of the page so that I know my current spending at a glance.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all Transaction amounts, formatted as currency with 2 decimal places and a currency symbol.
2. WHEN a Transaction is added, THE Balance_Display SHALL update to reflect the new total within 100ms.
3. WHEN a Transaction is deleted, THE Balance_Display SHALL update to reflect the new total within 100ms.
4. WHEN no Transactions exist, THE Balance_Display SHALL show a total of $0.00.

---

### Requirement 4: Visual Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart showing the proportional spending for each Category (Food, Transport, Fun) relative to the total.
2. WHEN a Transaction is added, THE Chart SHALL update to reflect the new spending distribution within 100ms.
3. WHEN a Transaction is deleted, THE Chart SHALL update to reflect the revised spending distribution within 100ms.
4. WHEN only one or two Categories have Transactions, THE Chart SHALL render only the slices for Categories with a non-zero total.
5. WHEN no Transactions exist, THE Chart SHALL display a placeholder state (e.g., an empty chart or a "no data" message).
6. THE Chart SHALL be rendered using Chart.js loaded via CDN.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved automatically so that my data is not lost when I reload the page.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL save the updated Transaction list to LocalStorage immediately.
2. WHEN a Transaction is deleted, THE App SHALL save the updated Transaction list to LocalStorage immediately.
3. WHEN the App loads, THE App SHALL read all Transactions from LocalStorage and populate the Transaction_List, Balance_Display, and Chart with the stored data.
4. IF LocalStorage is empty or contains no valid Transaction data, THEN THE App SHALL initialize with an empty Transaction_List, a $0.00 Balance_Display, and an empty Chart.

---

### Requirement 6: Layout and Technical Constraints

**User Story:** As a user, I want the app to feel fast, clean, and easy to use with no setup required, so that I can start tracking expenses immediately.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript — no frameworks or backend server.
2. THE App SHALL use exactly one CSS file located at `css/styles.css` and exactly one JavaScript file located at `js/app.js`.
3. THE App SHALL function correctly in modern versions of Chrome, Firefox, Edge, and Safari.
4. THE App SHALL display a responsive layout that adapts to both desktop and mobile viewport widths.
5. WHILE the App is running, THE App SHALL maintain a clear visual hierarchy with the Balance_Display at the top, Input_Form below it, and the Transaction_List and Chart displayed side by side (or stacked on mobile).
