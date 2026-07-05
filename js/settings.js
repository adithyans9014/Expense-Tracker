/* ============================================
   SETTINGS MODULE
   Currency, theme, reset, data management
   ============================================ */

const SettingsModule = (() => {
    'use strict';

    // ── Initialize ──

    function init() {
        _renderCurrencySelect();
        _bindSettings();
        _loadSettings();
    }

    // ── Render Currency Select ──

    function _renderCurrencySelect() {
        const select = document.getElementById('currencySelect');
        if (!select) return;

        UIModule.CURRENCY_LIST.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.code;
            opt.textContent = `${c.symbol} — ${c.name} (${c.code})`;
            select.appendChild(opt);
        });
    }

    // ── Load Saved Settings ──

    function _loadSettings() {
        const settings = StorageModule.getSettings();
        const select = document.getElementById('currencySelect');
        if (select) select.value = settings.currency || 'USD';

        const alertsCheckbox = document.getElementById('settingsAlertsCheckbox');
        if (alertsCheckbox) {
            alertsCheckbox.checked = settings.enableAlerts !== false;
        }
    }

    // ── Bind All Settings Handlers ──

    function _bindSettings() {
        // Currency change
        const currSelect = document.getElementById('currencySelect');
        if (currSelect) {
            currSelect.addEventListener('change', () => {
                const code = currSelect.value;
                const currency = UIModule.CURRENCY_LIST.find(c => c.code === code);
                if (currency) {
                    const settings = StorageModule.getSettings();
                    settings.currency = code;
                    settings.currencySymbol = currency.symbol;
                    StorageModule.saveSettings(settings);
                    UIModule.showToast(`Currency changed to ${currency.name}`, 'success');

                    // Refresh all displays
                    AppModule.updateDashboard();
                    AppModule.renderTransactions();
                    if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
                    if (typeof BudgetModule !== 'undefined') BudgetModule.update();
                }
            });
        }

        // Reset all data
        const resetBtn = document.getElementById('resetDataBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', async () => {
                const confirmed = await UIModule.confirm(
                    'This will permanently delete all your transactions, budgets, savings goals, and recurring transactions. This action cannot be undone.',
                    'Reset All Data'
                );
                if (confirmed) {
                    StorageModule.resetAllData();
                    UIModule.showToast('All data has been reset', 'success');
                    AppModule.updateDashboard();
                    AppModule.renderTransactions();
                    if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
                    if (typeof BudgetModule !== 'undefined') BudgetModule.update();
                    if (typeof RecurringModule !== 'undefined') RecurringModule.render();
                }
            });
        }

        // Export CSV
        const exportBtn = document.getElementById('exportCSVBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => CSVModule.exportCSV());
        }

        // Import CSV
        const importBtn = document.getElementById('importCSVBtn');
        if (importBtn) {
            importBtn.addEventListener('click', () => CSVModule.importCSV());
        }

        // Theme toggle in settings
        const themeBtn = document.getElementById('settingsThemeBtn');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => {
                const newTheme = UIModule.toggleTheme();
                themeBtn.innerHTML = `<i class="fas fa-${newTheme === 'dark' ? 'sun' : 'moon'}"></i> ${newTheme === 'dark' ? 'Light' : 'Dark'} Mode`;
            });
        }

        // Budget Alerts Toggle
        const alertsCheckbox = document.getElementById('settingsAlertsCheckbox');
        if (alertsCheckbox) {
            alertsCheckbox.addEventListener('change', () => {
                const settings = StorageModule.getSettings();
                settings.enableAlerts = alertsCheckbox.checked;
                StorageModule.saveSettings(settings);

                if (alertsCheckbox.checked) {
                    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
                        Notification.requestPermission().then(permission => {
                            if (permission === 'granted') {
                                UIModule.showToast('Budget alerts enabled!', 'success');
                            }
                        });
                    } else {
                        UIModule.showToast('Budget alerts enabled!', 'success');
                    }
                } else {
                    UIModule.showToast('Budget alerts disabled.', 'info');
                }
            });
        }
    }

    return { init };
})();
