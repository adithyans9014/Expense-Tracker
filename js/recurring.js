/* ============================================
   RECURRING MODULE
   Manage recurring transactions
   ============================================ */

const RecurringModule = (() => {
    'use strict';

    const FREQUENCIES = ['Monthly', 'Weekly', 'Bi-Weekly', 'Yearly'];

    const PRESETS = [
        { name: 'Salary', category: 'Salary', type: 'income', icon: 'fa-money-bill-trend-up' },
        { name: 'Rent', category: 'Bills', type: 'expense', icon: 'fa-house' },
        { name: 'Subscription', category: 'Entertainment', type: 'expense', icon: 'fa-tv' },
        { name: 'EMI', category: 'Bills', type: 'expense', icon: 'fa-landmark' },
        { name: 'Utility Bills', category: 'Bills', type: 'expense', icon: 'fa-bolt' },
    ];

    // ── Initialize ──

    async function init() {
        _bindForm();
        await _processRecurring();
        render();
    }

    // ── Process Recurring (auto-generate if due) ──

    async function _processRecurring() {
        const recurring = StorageModule.getRecurring();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let added = 0;

        // Use sequential loop to process database insertions safely
        for (const item of recurring) {
            if (!item.active) continue;

            const lastProcessed = item.lastProcessed ? new Date(item.lastProcessed) : null;
            let shouldAdd = false;

            if (!lastProcessed) {
                shouldAdd = true;
            } else {
                const daysDiff = Math.floor((today - lastProcessed) / (1000 * 60 * 60 * 24));
                switch (item.frequency) {
                    case 'Monthly': shouldAdd = daysDiff >= 30; break;
                    case 'Weekly': shouldAdd = daysDiff >= 7; break;
                    case 'Bi-Weekly': shouldAdd = daysDiff >= 14; break;
                    case 'Yearly': shouldAdd = daysDiff >= 365; break;
                }
            }

            if (shouldAdd) {
                try {
                    await StorageModule.addTransaction({
                        name: `${item.name} (Recurring)`,
                        amount: item.amount,
                        category: item.category,
                        date: today.toISOString().split('T')[0],
                        paymentMethod: item.paymentMethod || 'Bank Transfer',
                        notes: `Auto-generated recurring transaction`,
                        type: item.type,
                    });

                    item.lastProcessed = today.toISOString();
                    added++;
                } catch (err) {
                    console.error('Failed to auto-process recurring transaction:', err);
                }
            }
        }

        if (added > 0) {
            try {
                await StorageModule.saveRecurring(recurring);
                UIModule.showToast(`${added} recurring transaction(s) processed`, 'info');
                
                // Refresh dashboard to display the newly auto-generated items and check budget alerts!
                AppModule.updateDashboard();
                AppModule.renderTransactions();
                if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
                if (typeof BudgetModule !== 'undefined') BudgetModule.update();
            } catch (err) {
                console.error('Failed to sync processed recurring transactions:', err);
            }
        }
    }

    // ── Render List ──

    function render() {
        const container = document.getElementById('recurringList');
        if (!container) return;

        const recurring = StorageModule.getRecurring();

        if (recurring.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fas fa-rotate"></i></div>
          <div class="empty-state-title">No recurring transactions</div>
          <div class="empty-state-text">Set up recurring transactions like salary, rent, or subscriptions</div>
        </div>
      `;
            return;
        }

        container.innerHTML = recurring.map(item => {
            const catInfo = UIModule.getCategoryInfo(item.category);
            const amountClass = item.type === 'income' ? 'income' : 'expense';
            const prefix = item.type === 'income' ? '+' : '-';

            return `
        <div class="recurring-item">
          <div class="recurring-icon" style="background:${catInfo.color}15;color:${catInfo.color}">
            <i class="fas ${catInfo.icon}"></i>
          </div>
          <div class="recurring-details">
            <div class="recurring-name">${item.name}</div>
            <div class="recurring-schedule">${item.frequency} • ${item.category}</div>
          </div>
          <div class="recurring-amount ${amountClass}">${prefix}${UIModule.formatCurrency(item.amount)}</div>
          <button class="btn btn-icon btn-ghost btn-delete-recurring" data-id="${item.id}" title="Delete">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      `;
        }).join('');

        // Bind delete
        container.querySelectorAll('.btn-delete-recurring').forEach(btn => {
            btn.addEventListener('click', async () => {
                const confirmed = await UIModule.confirm('Remove this recurring transaction?', 'Delete Recurring');
                if (confirmed) {
                    try {
                        await StorageModule.deleteRecurring(btn.dataset.id);
                        UIModule.showToast('Recurring transaction removed', 'success');
                        render();
                    } catch (err) {
                        UIModule.showToast(err.message || 'Failed to remove recurring transaction', 'error');
                    }
                }
            });
        });
    }

    // ── Form ──

    function _bindForm() {
        const form = document.getElementById('recurringForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('recName')?.value.trim();
            const amount = parseFloat(document.getElementById('recAmount')?.value);
            const category = document.getElementById('recCategory')?.value;
            const frequency = document.getElementById('recFrequency')?.value;
            const type = document.getElementById('recType')?.value;

            if (!name || !amount || !category || !frequency) {
                UIModule.showToast('Please fill in all fields', 'warning');
                return;
            }

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalHTML = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
            }

            try {
                await StorageModule.addRecurring({
                    name, amount, category, frequency, type,
                    active: true,
                    lastProcessed: null,
                });

                UIModule.showToast('Recurring transaction added!', 'success');
                form.reset();
                render();
            } catch (err) {
                UIModule.showToast(err.message || 'Failed to add recurring transaction', 'error');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalHTML;
                }
            }
        });
    }

    return { init, render };
})();
