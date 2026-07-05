/* ============================================
   BUDGET MODULE
   Budget planner + Savings goal
   ============================================ */

const BudgetModule = (() => {
    'use strict';

    // ── Initialize ──

    function init() {
        _bindBudgetForm();
        _bindSavingsForm();
        update();
    }

    // ── Update All Budget/Savings Displays ──

    function update() {
        _updateBudgetDisplay();
        _updateSavingsDisplay();
    }

    // ── Budget Planner ──

    function _bindBudgetForm() {
        const form = document.getElementById('budgetForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = parseFloat(document.getElementById('budgetAmount')?.value);
            if (!amount || amount <= 0) {
                UIModule.showToast('Please enter a valid budget amount', 'warning');
                return;
            }

            const now = new Date();
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalHTML = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            }

            try {
                await StorageModule.saveBudget({
                    amount,
                    month: now.getMonth(),
                    year: now.getFullYear(),
                });

                UIModule.showToast('Budget set successfully!', 'success');
                _updateBudgetDisplay();
            } catch (err) {
                UIModule.showToast(err.message || 'Failed to save budget', 'error');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalHTML;
                }
            }
        });
    }

    function _updateBudgetDisplay() {
        const budget = StorageModule.getBudget();
        const now = new Date();

        // Get current month's expenses
        const transactions = StorageModule.getTransactions();
        let monthlyExpense = 0;

        transactions.forEach(t => {
            if (t.type === 'expense') {
                const d = new Date(t.date);
                if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
                    monthlyExpense += parseFloat(t.amount);
                }
            }
        });

        const budgetAmount = budget.amount || 0;
        const remaining = budgetAmount - monthlyExpense;
        const percentage = budgetAmount > 0 ? Math.min((monthlyExpense / budgetAmount) * 100, 100) : 0;

        // Update display elements
        const spentEl = document.getElementById('budgetSpent');
        const totalEl = document.getElementById('budgetTotal');
        const remainingEl = document.getElementById('budgetRemaining');
        const percentEl = document.getElementById('budgetPercent');
        const fillEl = document.getElementById('budgetFill');
        const inputEl = document.getElementById('budgetAmount');

        if (spentEl) spentEl.textContent = UIModule.formatCurrency(monthlyExpense);
        if (totalEl) totalEl.textContent = `/ ${UIModule.formatCurrency(budgetAmount)}`;
        if (remainingEl) remainingEl.textContent = `${UIModule.formatCurrency(Math.abs(remaining))} ${remaining >= 0 ? 'remaining' : 'over budget'}`;
        if (percentEl) percentEl.textContent = `${Math.round(percentage)}%`;
        if (inputEl && budgetAmount > 0) inputEl.value = budgetAmount;

        if (fillEl) {
            fillEl.style.width = `${percentage}%`;
            fillEl.className = 'progress-bar-fill';
            if (percentage >= 90) {
                fillEl.classList.add('warning');
            } else if (percentage <= 50) {
                fillEl.classList.add('success');
            }
        }

        // Budget warning
        if (budgetAmount > 0 && monthlyExpense > budgetAmount) {
            const warningEl = document.getElementById('budgetWarning');
            if (warningEl) {
                warningEl.style.display = 'flex';
                warningEl.innerHTML = `
          <i class="fas fa-triangle-exclamation" style="color:var(--danger-500);font-size:1.2rem;"></i>
          <span style="color:var(--danger-500);font-weight:var(--fw-medium);font-size:var(--fs-sm);">
            You've exceeded your budget by ${UIModule.formatCurrency(Math.abs(remaining))}!
          </span>
        `;
            }
        } else {
            const warningEl = document.getElementById('budgetWarning');
            if (warningEl) warningEl.style.display = 'none';
        }

        // Check budget alert levels
        if (budgetAmount > 0) {
            _checkBudgetAlerts(monthlyExpense, budgetAmount);
        }

        // Category breakdown
        _renderCategoryBreakdown(transactions, now, budgetAmount);
    }

    function _renderCategoryBreakdown(transactions, now, budgetAmount) {
        const container = document.getElementById('budgetCategories');
        if (!container) return;

        const categoryMap = {};
        transactions.forEach(t => {
            if (t.type === 'expense') {
                const d = new Date(t.date);
                if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
                    categoryMap[t.category] = (categoryMap[t.category] || 0) + parseFloat(t.amount);
                }
            }
        });

        const sorted = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);

        if (sorted.length === 0) {
            container.innerHTML = '<p style="color:var(--text-tertiary);font-size:var(--fs-sm);text-align:center;padding:var(--space-4);">No expenses this month</p>';
            return;
        }

        const max = sorted[0][1];

        container.innerHTML = sorted.map(([cat, amount]) => {
            const catInfo = UIModule.getCategoryInfo(cat);
            const pct = max > 0 ? (amount / max) * 100 : 0;
            return `
        <div class="budget-category-item">
          <span class="budget-category-name"><i class="fas ${catInfo.icon}" style="color:${catInfo.color};margin-right:6px;"></i>${cat}</span>
          <div class="budget-category-bar">
            <div class="budget-category-fill" style="width:${pct}%;background:${catInfo.color};"></div>
          </div>
          <span class="budget-category-amount">${UIModule.formatCurrency(amount)}</span>
        </div>
      `;
        }).join('');
    }

    // ── Savings Goal ──

    function _bindSavingsForm() {
        const form = document.getElementById('savingsForm');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('savingsName')?.value.trim();
            const target = parseFloat(document.getElementById('savingsTarget')?.value);

            if (!name || !target || target <= 0) {
                UIModule.showToast('Please enter a valid savings goal', 'warning');
                return;
            }

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalHTML = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            }

            try {
                await StorageModule.saveSavingsGoal({ name, target });
                UIModule.showToast('Savings goal set!', 'success');
                _updateSavingsDisplay();
            } catch (err) {
                UIModule.showToast(err.message || 'Failed to save savings goal', 'error');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalHTML;
                }
            }
        });
    }

    function _updateSavingsDisplay() {
        const goal = StorageModule.getSavingsGoal();
        const stats = AppModule.getStats();
        const saved = Math.max(0, stats.savings);
        const target = goal.target || 0;
        const percentage = target > 0 ? Math.min((saved / target) * 100, 100) : 0;

        // Update display
        const goalNameEl = document.getElementById('savingsGoalName');
        const savedEl = document.getElementById('savingsSaved');
        const targetEl = document.getElementById('savingsTargetDisplay');
        const percentEl = document.getElementById('savingsPercent');
        const remainEl = document.getElementById('savingsRemaining');
        const nameInput = document.getElementById('savingsName');
        const targetInput = document.getElementById('savingsTarget');

        if (goalNameEl) goalNameEl.textContent = goal.name || 'Set a Goal';
        if (savedEl) savedEl.textContent = UIModule.formatCurrency(saved);
        if (targetEl) targetEl.textContent = `of ${UIModule.formatCurrency(target)}`;
        if (percentEl) percentEl.textContent = `${Math.round(percentage)}%`;
        if (remainEl) {
            const remaining = Math.max(0, target - saved);
            remainEl.textContent = `${UIModule.formatCurrency(remaining)} remaining`;
        }
        if (nameInput && goal.name) nameInput.value = goal.name;
        if (targetInput && goal.target) targetInput.value = goal.target;

        // Update SVG progress ring
        const ring = document.getElementById('savingsRing');
        if (ring) {
            const radius = 70;
            const circumference = 2 * Math.PI * radius;
            const offset = circumference - (percentage / 100) * circumference;
            ring.style.strokeDasharray = circumference;
            ring.style.strokeDashoffset = offset;
        }
    }

    function _checkBudgetAlerts(spent, budget) {
        if (budget <= 0) return;

        // Check if alerts settings are enabled (default to true)
        const settings = StorageModule.getSettings();
        if (settings.enableAlerts === false) return;

        const percentage = (spent / budget) * 100;
        const now = new Date();
        const monthKey = `${now.getFullYear()}-${now.getMonth()}`;
        const user = StorageModule.getUser();
        const userId = user ? user.id : 'default';

        const sessionKey80 = `etpro_alert_80_${userId}_${monthKey}`;
        const sessionKey100 = `etpro_alert_100_${userId}_${monthKey}`;

        // 100% threshold
        if (percentage >= 100) {
            if (!sessionStorage.getItem(sessionKey100)) {
                _triggerNotification(
                    'Budget Exceeded! ⚠️',
                    `You have spent ${UIModule.formatCurrency(spent)} of your ${UIModule.formatCurrency(budget)} monthly budget.`
                );
                sessionStorage.setItem(sessionKey100, 'true');
            }
        } 
        // 80% threshold
        else if (percentage >= 80) {
            if (!sessionStorage.getItem(sessionKey80)) {
                _triggerNotification(
                    'Budget Warning! 🔔',
                    `You have spent ${Math.round(percentage)}% (${UIModule.formatCurrency(spent)}) of your monthly budget.`
                );
                sessionStorage.setItem(sessionKey80, 'true');
            }
        }
    }

    function _triggerNotification(title, body) {
        // Show in-app warning notification toast
        UIModule.showToast(`${title}: ${body}`, 'warning');

        // Show browser HTML5 desktop notification if permission is granted
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification(title, {
                    body: body,
                    icon: 'assets/icon-192.png'
                });
            } catch (e) {
                console.error('Failed to trigger desktop notification:', e);
            }
        }
    }

    return { init, update };
})();
