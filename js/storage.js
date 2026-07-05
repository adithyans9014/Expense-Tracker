/* ============================================
   STORAGE MODULE
   Manages in-memory cache and synchronizes with
   the Supabase Cloud database.
   ============================================ */

const StorageModule = (() => {
  'use strict';

  const KEYS = {
    USER: 'etpro_user',
    SETTINGS: 'etpro_settings_',
    THEME: 'etpro_theme',
  };

  // ── In-Memory Application State Cache ──
  const _cache = {
    transactions: [],
    budget: { amount: 0, month: '', year: '' },
    savingsGoal: { target: 0, name: '' },
    recurring: [],
    settings: {
      currency: 'INR',
      currencySymbol: '₹',
      dateFormat: 'DD/MM/YYYY',
    }
  };

  /**
   * Get the current user ID for keying local-only settings.
   */
  function _userId() {
    const user = getUser();
    return user ? user.id : 'default';
  }

  // ── User Session (Stored in LocalStorage) ──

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

  // ── Data Loader (Async) ──

  async function loadAllData() {
    const user = getUser();
    if (!user) return;

    const client = AuthModule.getClient();
    if (!client) {
      console.warn('Supabase client is not initialized.');
      return;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    try {
      // Fetch all user tables in parallel from Supabase Cloud DB
      const [txRes, budgetRes, savingsRes, recurringRes] = await Promise.all([
        client.from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
        client.from('budgets').select('*').eq('month', currentMonth).eq('year', currentYear).maybeSingle(),
        client.from('savings_goals').select('*').maybeSingle(),
        client.from('recurring_transactions').select('*')
      ]);

      if (txRes.error) throw txRes.error;
      if (budgetRes.error) throw budgetRes.error;
      if (savingsRes.error) throw savingsRes.error;
      if (recurringRes.error) throw recurringRes.error;

      // Cache database models locally in memory
      _cache.transactions = (txRes.data || []).map(mapTransactionFromDB);

      if (budgetRes.data) {
        _cache.budget = {
          amount: parseFloat(budgetRes.data.amount),
          month: budgetRes.data.month,
          year: budgetRes.data.year
        };
      } else {
        _cache.budget = { amount: 0, month: currentMonth, year: currentYear };
      }

      if (savingsRes.data) {
        _cache.savingsGoal = {
          name: savingsRes.data.name,
          target: parseFloat(savingsRes.data.target)
        };
      } else {
        _cache.savingsGoal = { target: 0, name: '' };
      }

      _cache.recurring = (recurringRes.data || []).map(mapRecurringFromDB);

    } catch (err) {
      console.error('Failed to load user data from Supabase:', err);
      throw err;
    }

    // Load local-only settings
    const settingsData = localStorage.getItem(KEYS.SETTINGS + _userId());
    _cache.settings = settingsData ? JSON.parse(settingsData) : {
      currency: 'INR',
      currencySymbol: '₹',
      dateFormat: 'DD/MM/YYYY',
    };
  }

  // ── Sync Getters (Instantly returns data from cache) ──

  function getTransactions() {
    return _cache.transactions;
  }

  function getBudget() {
    return _cache.budget;
  }

  function getSavingsGoal() {
    return _cache.savingsGoal;
  }

  function getRecurring() {
    return _cache.recurring;
  }

  function getSettings() {
    return _cache.settings;
  }

  function getTheme() {
    return localStorage.getItem(KEYS.THEME) || 'light';
  }

  // ── Async Setters / Mutations (Writes to Supabase) ──

  async function addTransaction(transaction) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const { data, error } = await client
      .from('transactions')
      .insert([{
        user_id: user.id,
        name: transaction.name,
        amount: transaction.amount,
        category: transaction.category,
        date: transaction.date,
        payment_method: transaction.paymentMethod,
        notes: transaction.notes,
        type: transaction.type
      }])
      .select();

    if (error) throw error;
    const newTx = mapTransactionFromDB(data[0]);
    _cache.transactions.unshift(newTx);
    return newTx;
  }

  async function batchAddTransactions(transactionsArray) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const rows = transactionsArray.map(t => ({
      user_id: user.id,
      name: t.name,
      amount: t.amount,
      category: t.category,
      date: t.date,
      payment_method: t.paymentMethod || '',
      notes: t.notes || '',
      type: t.type
    }));

    const { data, error } = await client
      .from('transactions')
      .insert(rows)
      .select();

    if (error) throw error;

    const newTxns = (data || []).map(mapTransactionFromDB);
    _cache.transactions = [...newTxns, ..._cache.transactions];
    return newTxns;
  }

  async function updateTransaction(id, updates) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const { data, error } = await client
      .from('transactions')
      .update({
        name: updates.name,
        amount: updates.amount,
        category: updates.category,
        date: updates.date,
        payment_method: updates.paymentMethod,
        notes: updates.notes,
        type: updates.type
      })
      .eq('id', id)
      .select();

    if (error) throw error;
    if (data && data.length > 0) {
      const updatedTx = mapTransactionFromDB(data[0]);
      const index = _cache.transactions.findIndex(t => t.id === id);
      if (index !== -1) {
        _cache.transactions[index] = updatedTx;
      }
      return updatedTx;
    }
    return null;
  }

  async function deleteTransaction(id) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const { error } = await client
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;
    _cache.transactions = _cache.transactions.filter(t => t.id !== id);
    return _cache.transactions;
  }

  async function saveBudget(budget) {
    _cache.budget = budget;
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const { error } = await client
      .from('budgets')
      .upsert({
        user_id: user.id,
        amount: budget.amount,
        month: budget.month,
        year: budget.year
      }, { onConflict: 'user_id,month,year' });

    if (error) throw error;
  }

  async function saveSavingsGoal(goal) {
    _cache.savingsGoal = goal;
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const { error } = await client
      .from('savings_goals')
      .upsert({
        user_id: user.id,
        name: goal.name,
        target: goal.target
      }, { onConflict: 'user_id' });

    if (error) throw error;
  }

  async function addRecurring(item) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const { data, error } = await client
      .from('recurring_transactions')
      .insert([{
        user_id: user.id,
        name: item.name,
        amount: item.amount,
        category: item.category,
        frequency: item.frequency,
        type: item.type,
        active: item.active
      }])
      .select();

    if (error) throw error;
    const newRec = mapRecurringFromDB(data[0]);
    _cache.recurring.push(newRec);
    return newRec;
  }

  async function saveRecurring(recurring) {
    _cache.recurring = recurring;
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const rows = recurring.map(r => ({
      id: r.id,
      user_id: user.id,
      name: r.name,
      amount: r.amount,
      category: r.category,
      frequency: r.frequency,
      type: r.type,
      active: r.active,
      last_processed: r.lastProcessed
    }));

    const { error } = await client
      .from('recurring_transactions')
      .upsert(rows);

    if (error) throw error;
  }

  async function deleteRecurring(id) {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const { error } = await client
      .from('recurring_transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;
    _cache.recurring = _cache.recurring.filter(r => r.id !== id);
    return _cache.recurring;
  }

  function saveSettings(settings) {
    _cache.settings = settings;
    const key = KEYS.SETTINGS + _userId();
    localStorage.setItem(key, JSON.stringify(settings));
  }

  function saveTheme(theme) {
    localStorage.setItem(KEYS.THEME, theme);
  }

  async function resetAllData() {
    const client = AuthModule.getClient();
    if (!client) throw new Error('Supabase client is not initialized.');

    const user = getUser();
    const [tRes, bRes, sRes, rRes] = await Promise.all([
      client.from('transactions').delete().eq('user_id', user.id),
      client.from('budgets').delete().eq('user_id', user.id),
      client.from('savings_goals').delete().eq('user_id', user.id),
      client.from('recurring_transactions').delete().eq('user_id', user.id)
    ]);
    if (tRes.error) throw tRes.error;
    if (bRes.error) throw bRes.error;
    if (sRes.error) throw sRes.error;
    if (rRes.error) throw rRes.error;

    _cache.transactions = [];
    _cache.budget = { amount: 0, month: '', year: '' };
    _cache.savingsGoal = { target: 0, name: '' };
    _cache.recurring = [];
  }

  // ── Database Model Mappers ──

  function mapTransactionFromDB(dbTx) {
    return {
      id: dbTx.id,
      name: dbTx.name,
      amount: parseFloat(dbTx.amount),
      category: dbTx.category,
      date: dbTx.date,
      paymentMethod: dbTx.payment_method || '',
      notes: dbTx.notes || '',
      type: dbTx.type,
      createdAt: dbTx.created_at,
      updatedAt: dbTx.updated_at
    };
  }

  function mapRecurringFromDB(dbRec) {
    return {
      id: dbRec.id,
      name: dbRec.name,
      amount: parseFloat(dbRec.amount),
      category: dbRec.category,
      frequency: dbRec.frequency,
      type: dbRec.type,
      active: dbRec.active,
      lastProcessed: dbRec.last_processed || null
    };
  }

  // ── Public API ──
  return {
    saveUser, getUser, clearUser, loadAllData,
    getTransactions, addTransaction, batchAddTransactions, updateTransaction, deleteTransaction,
    getBudget, saveBudget,
    getSavingsGoal, saveSavingsGoal,
    getRecurring, addRecurring, saveRecurring, deleteRecurring,
    getSettings, saveSettings,
    getTheme, saveTheme,
    resetAllData,
  };
})();
