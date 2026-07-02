/* ============================================
   STORAGE MODULE
   All LocalStorage operations for the app
   ============================================ */

const StorageModule = (() => {
  'use strict';

  // ── Keys ──
  const KEYS = {
    USER: 'etpro_user',
    TRANSACTIONS: 'etpro_transactions_',
    BUDGET: 'etpro_budget_',
    SAVINGS: 'etpro_savings_',
    RECURRING: 'etpro_recurring_',
    SETTINGS: 'etpro_settings_',
    THEME: 'etpro_theme',
  };

  /**
   * Get the current user ID for keying data.
   * Falls back to 'demo' if no user found.
   */
  function _userId() {
    const user = getUser();
    return user ? user.id : 'demo';
  }

  // ── User Session ──

  function saveUser(userData) {
    localStorage.setItem(KEYS.USER, JSON.stringify(userData));
  }

  function getUser() {
    const data = localStorage.getItem(KEYS.USER);
    return data ? JSON.parse(data) : null;
  }

  function clearUser() {
    localStorage.removeItem(KEYS.USER);
  }

  // ── Transactions ──

  function getTransactions() {
    const key = KEYS.TRANSACTIONS + _userId();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  function saveTransactions(transactions) {
    const key = KEYS.TRANSACTIONS + _userId();
    localStorage.setItem(key, JSON.stringify(transactions));
  }

  function addTransaction(transaction) {
    const txns = getTransactions();
    transaction.id = _generateId();
    transaction.createdAt = new Date().toISOString();
    txns.unshift(transaction);
    saveTransactions(txns);
    return transaction;
  }

  function updateTransaction(id, updates) {
    const txns = getTransactions();
    const index = txns.findIndex(t => t.id === id);
    if (index !== -1) {
      txns[index] = { ...txns[index], ...updates, updatedAt: new Date().toISOString() };
      saveTransactions(txns);
      return txns[index];
    }
    return null;
  }

  function deleteTransaction(id) {
    const txns = getTransactions();
    const filtered = txns.filter(t => t.id !== id);
    saveTransactions(filtered);
    return filtered;
  }

  // ── Budget ──

  function getBudget() {
    const key = KEYS.BUDGET + _userId();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : { amount: 0, month: '', year: '' };
  }

  function saveBudget(budget) {
    const key = KEYS.BUDGET + _userId();
    localStorage.setItem(key, JSON.stringify(budget));
  }

  // ── Savings Goal ──

  function getSavingsGoal() {
    const key = KEYS.SAVINGS + _userId();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : { target: 0, name: '' };
  }

  function saveSavingsGoal(goal) {
    const key = KEYS.SAVINGS + _userId();
    localStorage.setItem(key, JSON.stringify(goal));
  }

  // ── Recurring Transactions ──

  function getRecurring() {
    const key = KEYS.RECURRING + _userId();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  function saveRecurring(recurring) {
    const key = KEYS.RECURRING + _userId();
    localStorage.setItem(key, JSON.stringify(recurring));
  }

  function addRecurring(item) {
    const list = getRecurring();
    item.id = _generateId();
    list.push(item);
    saveRecurring(list);
    return item;
  }

  function deleteRecurring(id) {
    const list = getRecurring().filter(r => r.id !== id);
    saveRecurring(list);
    return list;
  }

  // ── Settings ──

  function getSettings() {
    const key = KEYS.SETTINGS + _userId();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : {
      currency: 'USD',
      currencySymbol: '$',
      dateFormat: 'MM/DD/YYYY',
    };
  }

  function saveSettings(settings) {
    const key = KEYS.SETTINGS + _userId();
    localStorage.setItem(key, JSON.stringify(settings));
  }

  // ── Theme ──

  function getTheme() {
    return localStorage.getItem(KEYS.THEME) || 'light';
  }

  function saveTheme(theme) {
    localStorage.setItem(KEYS.THEME, theme);
  }

  // ── Reset All Data ──

  function resetAllData() {
    const uid = _userId();
    localStorage.removeItem(KEYS.TRANSACTIONS + uid);
    localStorage.removeItem(KEYS.BUDGET + uid);
    localStorage.removeItem(KEYS.SAVINGS + uid);
    localStorage.removeItem(KEYS.RECURRING + uid);
    localStorage.removeItem(KEYS.SETTINGS + uid);
  }

  // ── Helpers ──

  function _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  // ── Public API ──
  return {
    saveUser, getUser, clearUser,
    getTransactions, saveTransactions, addTransaction, updateTransaction, deleteTransaction,
    getBudget, saveBudget,
    getSavingsGoal, saveSavingsGoal,
    getRecurring, saveRecurring, addRecurring, deleteRecurring,
    getSettings, saveSettings,
    getTheme, saveTheme,
    resetAllData,
  };
})();
