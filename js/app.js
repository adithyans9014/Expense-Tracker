/* ============================================
   APP MODULE
   Transaction CRUD, filtering, sorting, stats
   ============================================ */

const AppModule = (() => {
    'use strict';

    // ── Categories ──
    const CATEGORIES = [
        'Food', 'Transport', 'Shopping', 'Entertainment', 'Bills',
        'Education', 'Health', 'Salary', 'Freelancing', 'Investments', 'Other'
    ];

    const PAYMENT_METHODS = [
        'Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'UPI', 'PayPal', 'Other'
    ];

    let currentFilter = 'all';
    let currentCategory = 'all';
    let currentSort = 'newest';
    let searchQuery = '';
    let editingId = null;

    // ── Initialize ──

    function init() {
        _bindAddForm();
        _bindFilters();
        _bindSearch();
        _populateFormSelects();
        updateDashboard();
        renderTransactions();
    }

    // ── Stats Calculation ──

    function getStats() {
        const transactions = StorageModule.getTransactions();
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        let totalIncome = 0;
        let totalExpense = 0;
        let monthlyIncome = 0;
        let monthlyExpense = 0;

        transactions.forEach(t => {
            const amount = parseFloat(t.amount) || 0;
            const txDate = new Date(t.date);

            if (t.type === 'income') {
                totalIncome += amount;
                if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
                    monthlyIncome += amount;
                }
            } else {
                totalExpense += amount;
                if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
                    monthlyExpense += amount;
                }
            }
        });

        return {
            totalBalance: totalIncome - totalExpense,
            totalIncome,
            totalExpense,
            savings: totalIncome - totalExpense,
            monthlyIncome,
            monthlyExpense,
            monthlyBalance: monthlyIncome - monthlyExpense,
            transactionCount: transactions.length,
        };
    }

    // ── Update Dashboard ──

    function updateDashboard() {
        const stats = getStats();

        _updateEl('statBalance', UIModule.formatCurrency(stats.totalBalance));
        _updateEl('statIncome', UIModule.formatCurrency(stats.totalIncome));
        _updateEl('statExpense', UIModule.formatCurrency(stats.totalExpense));
        _updateEl('statSavings', UIModule.formatCurrency(stats.savings));

        // Monthly overview
        _updateEl('monthlyIncome', UIModule.formatCurrency(stats.monthlyIncome));
        _updateEl('monthlyExpense', UIModule.formatCurrency(stats.monthlyExpense));
        _updateEl('monthlyBalance', UIModule.formatCurrency(stats.monthlyBalance));

        // Recent transactions on dashboard
        _renderRecentTransactions();
    }

    function _updateEl(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    // ── Recent Transactions (Dashboard) ──

    function _renderRecentTransactions() {
        const container = document.getElementById('recentTransactions');
        if (!container) return;

        const transactions = StorageModule.getTransactions().slice(0, 5);

        if (transactions.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fas fa-receipt"></i></div>
          <div class="empty-state-title">No transactions yet</div>
          <div class="empty-state-text">Add your first transaction to get started</div>
        </div>
      `;
            return;
        }

        container.innerHTML = transactions.map(t => _transactionItemHTML(t, false)).join('');
    }

    // ── Render Transactions (Full List) ──

    function renderTransactions() {
        const container = document.getElementById('transactionListFull');
        if (!container) return;

        let transactions = StorageModule.getTransactions();

        // Filter by type
        if (currentFilter !== 'all') {
            transactions = transactions.filter(t => t.type === currentFilter);
        }

        // Filter by category
        if (currentCategory !== 'all') {
            transactions = transactions.filter(t => t.category === currentCategory);
        }

        // Search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            transactions = transactions.filter(t =>
                t.name.toLowerCase().includes(q) ||
                t.category.toLowerCase().includes(q) ||
                t.notes?.toLowerCase().includes(q)
            );
        }

        // Sort
        transactions = _sortTransactions(transactions, currentSort);

        // Update count
        _updateEl('transactionCount', `${transactions.length} transactions`);

        if (transactions.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fas fa-search"></i></div>
          <div class="empty-state-title">No transactions found</div>
          <div class="empty-state-text">Try adjusting your filters or add a new transaction</div>
        </div>
      `;
            return;
        }

        container.innerHTML = transactions.map(t => _transactionItemHTML(t, true)).join('');

        // Bind edit/delete
        container.querySelectorAll('.btn-edit-tx').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                _editTransaction(btn.dataset.id);
            });
        });
        container.querySelectorAll('.btn-delete-tx').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const confirmed = await UIModule.confirm('Are you sure you want to delete this transaction?', 'Delete Transaction');
                if (confirmed) {
                    try {
                        await StorageModule.deleteTransaction(btn.dataset.id);
                        UIModule.showToast('Transaction deleted', 'success');
                        renderTransactions();
                        updateDashboard();
                        if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
                        if (typeof BudgetModule !== 'undefined') BudgetModule.update();
                    } catch (err) {
                        UIModule.showToast(err.message || 'Failed to delete transaction', 'error');
                    }
                }
            });
        });
    }

    function _transactionItemHTML(t, showActions) {
        const cat = UIModule.getCategoryInfo(t.category);
        const amountClass = t.type === 'income' ? 'income' : 'expense';
        const prefix = t.type === 'income' ? '+' : '-';

        return `
      <div class="transaction-item slide-up">
        <div class="transaction-icon" style="background:${cat.color}15;color:${cat.color}">
          <i class="fas ${cat.icon}"></i>
        </div>
        <div class="transaction-details">
          <div class="transaction-name">${_escapeHTML(t.name)}</div>
          <div class="transaction-meta">
            <span class="category-tag"><i class="fas ${cat.icon}" style="font-size:0.6rem"></i> ${t.category}</span>
            <span>${UIModule.formatDate(t.date)}</span>
            ${t.paymentMethod ? `<span>• ${t.paymentMethod}</span>` : ''}
          </div>
        </div>
        <div class="transaction-amount ${amountClass}">${prefix}${UIModule.formatCurrency(t.amount)}</div>
        ${showActions ? `
          <div class="transaction-actions">
            <button class="btn btn-icon btn-ghost btn-edit-tx" data-id="${t.id}" title="Edit">
              <i class="fas fa-pen"></i>
            </button>
            <button class="btn btn-icon btn-ghost btn-delete-tx" data-id="${t.id}" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        ` : ''}
      </div>
    `;
    }

    // ── Sort ──

    function _sortTransactions(txns, sortBy) {
        const sorted = [...txns];
        switch (sortBy) {
            case 'newest':
                return sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
            case 'oldest':
                return sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
            case 'highest':
                return sorted.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
            case 'lowest':
                return sorted.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
            default:
                return sorted;
        }
    }

    // ── Add / Edit Transaction Form ──

    function _bindAddForm() {
        const form = document.getElementById('transactionForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await _saveTransaction();
        });

        // Clear form
        const clearBtn = document.getElementById('clearFormBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', _clearForm);
        }

        // Income/Expense toggle
        document.querySelectorAll('.toggle-option').forEach(opt => {
            opt.addEventListener('click', () => {
                document.querySelectorAll('.toggle-option').forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
            });
        });
    }

    async function _saveTransaction() {
        const name = document.getElementById('txName')?.value.trim();
        const amount = document.getElementById('txAmount')?.value;
        const category = document.getElementById('txCategory')?.value;
        const date = document.getElementById('txDate')?.value;
        const paymentMethod = document.getElementById('txPayment')?.value;
        let notes = document.getElementById('txNotes')?.value.trim();
        const typeEl = document.querySelector('.toggle-option.active');
        const type = typeEl?.dataset.type || 'expense';

        if (!name || !amount || !category || !date) {
            UIModule.showToast('Please fill in all required fields', 'warning');
            return;
        }

        const parsedAmount = parseFloat(amount);
        if (parsedAmount <= 0) {
            UIModule.showToast('Amount must be greater than zero', 'warning');
            return;
        }

        // Multi-currency conversion logic
        let finalAmount = parsedAmount;
        if (typeof CurrencyModule !== 'undefined') {
            const selectedCurrency = CurrencyModule.getSelectedCurrency();
            const baseCurrency = StorageModule.getSettings().currency || 'INR';

            if (selectedCurrency !== baseCurrency) {
                finalAmount = CurrencyModule.convert(parsedAmount, selectedCurrency, baseCurrency);
                
                // Append conversion info to notes
                const currencyTag = `[Spent ${selectedCurrency} ${parsedAmount.toFixed(2)}]`;
                notes = notes ? `${notes}\n${currencyTag}` : currencyTag;
            }
        }

        const txData = { name, amount: finalAmount, category, date, paymentMethod, notes, type };

        const submitBtn = document.getElementById('submitBtn');
        const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        }

        try {
            if (editingId) {
                await StorageModule.updateTransaction(editingId, txData);
                UIModule.showToast('Transaction updated successfully!', 'success');
                editingId = null;
                document.getElementById('formTitle')?.textContent && (document.getElementById('formTitle').textContent = 'Add Transaction');
                if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Transaction';
            } else {
                await StorageModule.addTransaction(txData);
                UIModule.showToast('Transaction added successfully!', 'success');
            }

            _clearForm();
            updateDashboard();
            renderTransactions();
            if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
            if (typeof BudgetModule !== 'undefined') BudgetModule.update();
        } catch (err) {
            UIModule.showToast(err.message || 'Failed to save transaction', 'error');
            if (submitBtn) {
                submitBtn.innerHTML = originalBtnHTML;
            }
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    function _editTransaction(id) {
        const txns = StorageModule.getTransactions();
        const tx = txns.find(t => t.id === id);
        if (!tx) return;

        editingId = id;

        // Switch to Add Transaction section
        UIModule.switchSection('addTransaction');

        // Fill form
        document.getElementById('txName').value = tx.name;
        document.getElementById('txAmount').value = tx.amount;
        document.getElementById('txCategory').value = tx.category;
        document.getElementById('txDate').value = tx.date;
        document.getElementById('txPayment').value = tx.paymentMethod || '';
        document.getElementById('txNotes').value = tx.notes || '';

        // Set type toggle
        document.querySelectorAll('.toggle-option').forEach(opt => {
            opt.classList.toggle('active', opt.dataset.type === tx.type);
        });

        // Update form title
        const formTitle = document.getElementById('formTitle');
        if (formTitle) formTitle.textContent = 'Edit Transaction';
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-check"></i> Update Transaction';
    }

    function _clearForm() {
        editingId = null;
        document.getElementById('transactionForm')?.reset();

        if (typeof CurrencyModule !== 'undefined') {
            CurrencyModule.resetCurrency();
        }

        // Reset toggle
        document.querySelectorAll('.toggle-option').forEach((opt, i) => {
            opt.classList.toggle('active', i === 1); // default to expense
        });

        // Set today's date
        const dateInput = document.getElementById('txDate');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

        const formTitle = document.getElementById('formTitle');
        if (formTitle) formTitle.textContent = 'Add Transaction';
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Transaction';
    }

    // ── Filters ──

    function _bindFilters() {
        // Type filter tabs
        document.querySelectorAll('.filter-tab[data-filter]').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.filter-tab[data-filter]').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentFilter = tab.dataset.filter;
                renderTransactions();
            });
        });

        // Category filter
        const catSelect = document.getElementById('filterCategory');
        if (catSelect) {
            catSelect.addEventListener('change', () => {
                currentCategory = catSelect.value;
                renderTransactions();
            });
        }

        // Sort
        const sortSelect = document.getElementById('sortSelect');
        if (sortSelect) {
            sortSelect.addEventListener('change', () => {
                currentSort = sortSelect.value;
                renderTransactions();
            });
        }
    }

    function _bindSearch() {
        const searchInput = document.getElementById('searchTransactions');
        if (searchInput) {
            let debounce;
            searchInput.addEventListener('input', () => {
                clearTimeout(debounce);
                debounce = setTimeout(() => {
                    searchQuery = searchInput.value.trim();
                    renderTransactions();
                }, 250);
            });
        }
    }

    // ── Populate Form Selects ──

    function _populateFormSelects() {
        const catSelect = document.getElementById('txCategory');
        const filterCat = document.getElementById('filterCategory');

        if (catSelect) {
            CATEGORIES.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                opt.textContent = cat;
                catSelect.appendChild(opt);
            });
        }

        if (filterCat) {
            CATEGORIES.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                opt.textContent = cat;
                filterCat.appendChild(opt);
            });
        }

        const paymentSelect = document.getElementById('txPayment');
        if (paymentSelect) {
            PAYMENT_METHODS.forEach(method => {
                const opt = document.createElement('option');
                opt.value = method;
                opt.textContent = method;
                paymentSelect.appendChild(opt);
            });
        }

        // Set default date
        const dateInput = document.getElementById('txDate');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
    }

    // ── Helpers ──

    function _escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    return {
        CATEGORIES,
        PAYMENT_METHODS,
        init,
        getStats,
        updateDashboard,
        renderTransactions,
    };
})();
