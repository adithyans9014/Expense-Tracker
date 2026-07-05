# Expense Tracker Pro 💰

Expense Tracker Pro is a premium, cloud-synchronized personal finance dashboard designed to help users track transactions, manage budgets, set savings goals, and visualize spending with modern, dynamic analytics. 

It is built as a highly responsive Progressive Web App (PWA) using HTML5, CSS3, Vanilla JavaScript, and Supabase Cloud.

---

## ✨ Features

- **Supabase Cloud Engine**: User authentication (Email/Password & Google Social Auth) and real-time private database synchronization.
- **Smart Receipt Scanner (OCR)**: In-app camera and upload scanner using `Tesseract.js` to automatically extract merchant name, total price, transaction date, and categories from receipt photos.
- **Multi-Currency Converter**: Live currency exchange converter powered by `ExchangeRate-API`, rendering real-time base currency conversions (e.g. converting USD transactions to INR) with session storage caching and offline fallbacks.
- **Progressive Web App (PWA)**: Installable onto desktops and mobile phones as a standalone application with static caching in `sw.js` supporting offline loads.
- **HTML5 Desktop Budget Alerts**: Automated checks that trigger visual toast alerts and native desktop push notifications when monthly spending reaches 80% or 100% of the set budget.
- **Interactive Analytics**: Rich category breakdown charts (powered by `Chart.js`) that automatically adapt to light/dark themes.
- **CSV Data Portability**: Export your transactions to CSV format or import batches from external backups.

---

## 📂 Project Structure

```
Expense-Tracker/
├── assets/                  # Application icons & PWA assets
│   ├── icon-192.png
│   └── icon-512.png
├── database/                # Relational SQL schema definitions
│   └── supabase_schema.sql
├── docs/                    # Architecture blueprints & roadmap documentation
│   ├── professional_improvements.md
│   └── supabase_roadmap.md
├── js/                      # Core JavaScript application scripts
│   ├── app.js               # Dashboard & core CRUD logic
│   ├── auth.js              # Supabase Client & session handlers
│   ├── budget.js            # Monthly budget planner & savings goals
│   ├── charts.js            # Chart.js graphs helper
│   ├── csv.js               # CSV import/export parser
│   ├── currency.js          # Exchange rates converter client
│   ├── ocr.js               # Tesseract OCR engine helper
│   ├── recurring.js         # Automated recurring scheduler
│   ├── settings.js          # Preferences, theme toggling, and configs
│   ├── storage.js           # Cloud caching & client DB syncing
│   └── ui.js                # Shared UI animations & toast helpers
├── styles/                  # Theme styling files
│   ├── base.css
│   ├── charts.css
│   ├── components.css
│   ├── dashboard.css
│   ├── login.css
│   ├── responsive.css
│   └── variables.css
├── dashboard.html           # Main user application screen
├── index.html               # Entry page (Sign In / Sign Up)
├── manifest.json            # PWA configuration manifest
├── sw.js                    # PWA Service Worker caching script
└── README.md                # Project documentation
```

---

## 🛠️ How to Run Locally

Because the application utilizes Service Workers and OAuth login protocols, it must be served using a local static server rather than opening HTML files directly via the `file://` protocol.

### Step 1: Set Up Supabase Keys
Before running, ensure your private Supabase configuration is set in [js/auth.js](js/auth.js):
```javascript
const supabaseUrl = 'YOUR_SUPABASE_PROJECT_URL';
const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';
```

### Step 2: Serve the Folder
Serve the project directory using any static file server:

#### Option 1: Live Server (VS Code Extension)
Right-click on `index.html` and select **Open with Live Server**.

#### Option 2: Node.js (http-server)
If you have Node.js installed, run:
```bash
npx http-server -p 8000
```
Navigate to `http://localhost:8000`.

#### Option 3: Python Server
If you have Python installed, run:
```bash
python -m http.server 8000
```
Navigate to `http://localhost:8000`.
