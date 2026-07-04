# 📋 Supabase Database & Auth Integration Checklist

This file tracks our progress as we move Expense Tracker Pro from a static client-only prototype to a cloud-connected SaaS application.

---

## 🛠️ Step 1: Supabase Dashboard Configuration (User Actions)
*You will need to configure these settings on the Supabase dashboard:*

- [ ] **Create a Supabase Project**: Set up a free project on [supabase.com](https://supabase.com).
- [ ] **Collect Keys**: Copy the **Project URL** and **API Anon Key** (from Settings > API).
- [ ] **Create Database Tables**:
  - Run the SQL script (to be provided) in the Supabase **SQL Editor** to create the `transactions`, `budgets`, `savings_goals`, and `recurring_transactions` tables with Row Level Security (RLS) enabled.

---

## 💻 Step 2: Code Modifications (Agent Actions)
*We will update the frontend logic to replace local storage with database calls:*

- [ ] **Load Supabase SDK**:
  - Add the Supabase JS client script to the `<head>` of `index.html` and `dashboard.html`.
- [ ] **Configure Client Connection**:
  - Create a config/initialization block in `js/auth.js` to initialize the Supabase client using your Project URL and Anon Key.
- [ ] **Implement Real Authentication**:
  - Update `js/auth.js` to use `supabase.auth.signUp()` and `supabase.auth.signInWithPassword()` for user accounts.
  - Update route guard (`checkAuth`) to listen to Supabase auth state changes.
- [ ] **Migrate Database Storage**:
  - Update `js/storage.js` to perform `async` SQL queries (select, insert, update, delete) to the database tables instead of local storage.
- [ ] **UI Sync & Loading States**:
  - Add smooth loading state indicators (skeletons or spinners) during data fetches to match standard SaaS quality.

---

## 🔐 Step 3: Enable Social Login (Future Roadmap)
*Once email/password auth is working, we can easily add these back:*

- [ ] Configure Google OAuth Client ID in Supabase console.
- [ ] Configure Facebook App ID in Supabase console.
- [ ] Restore social buttons in `index.html` and wire them to `supabase.auth.signInWithOAuth()`.
