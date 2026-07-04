# Expense Tracker Pro 💰

Expense Tracker Pro is a premium, client-side personal finance dashboard designed to help users track their transactions, manage budgets, set savings goals, and visualize their spending with modern analytics.

## 🚀 Current Project Status: Demo Mode

> [!IMPORTANT]
> **Work in Progress:** This application is currently running in a fully-functional **Demo Mode** using browser local storage for state management. 
> 
> **Roadmap Note:** Google Identity Services (OAuth2) and Facebook API login integrations are planned to be added eventually. The program is not yet fully complete and does not currently connect to external authentication servers.

---

## ✨ Features

- **Dashboard Overview**: Visual cards tracking total balance, monthly income, monthly expenses, and net savings.
- **Interactive Analytics**: Rich category breakdown charts (powered by Chart.js) that automatically adapt to light/dark themes.
- **Budget Planner**: Create and track monthly budgets with progress bars and threshold warnings.
- **Savings Goals**: Set savings targets and visualize your progress towards achieving them.
- **Recurring Transactions**: Set up automated weekly, monthly, or yearly transactions.
- **Data Portability**: Export your transactions to CSV format or import them from external backups.
- **Responsive & Dynamic Design**: Full support for system-wide light/dark modes with glassmorphic animations.

---

## 🛠️ How to Run Locally

Since the application uses local scripts and assets, you can run it using any static file server:

### Option 1: Live Server (VS Code Extension)
Right-click on `index.html` and select **Open with Live Server**.

### Option 2: Node.js (http-server)
If you have Node.js installed, run:
```bash
npx http-server -p 8000
```
Then navigate to `http://localhost:8000`.

### Option 3: Python Server
If you have Python installed, run:
```bash
python -m http.server 8000
```
Then navigate to `http://localhost:8000`.
