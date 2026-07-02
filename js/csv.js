/* ============================================
   CSV MODULE
   Export & Import transactions as CSV
   ============================================ */

const CSVModule = (() => {
    'use strict';

    // ── Export ──

    function exportCSV() {
        const transactions = StorageModule.getTransactions();

        if (transactions.length === 0) {
            UIModule.showToast('No transactions to export', 'warning');
            return;
        }

        const headers = ['Date', 'Name', 'Type', 'Category', 'Amount', 'Payment Method', 'Notes'];
        const rows = transactions.map(t => [
            _escapeCSV(t.date || t.createdAt?.split('T')[0] || new Date().toISOString().split('T')[0]),
            _escapeCSV(t.name),
            _escapeCSV(t.type),
            _escapeCSV(t.category),
            t.amount,
            _escapeCSV(t.paymentMethod || ''),
            _escapeCSV(t.notes || ''),
        ]);

        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `expense_tracker_export_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        UIModule.showToast(`Exported ${transactions.length} transactions`, 'success');
    }

    // ── Import ──

    function importCSV() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const text = event.target.result;
                    const lines = text.split('\n').filter(l => l.trim());

                    if (lines.length < 2) {
                        UIModule.showToast('CSV file is empty or invalid', 'error');
                        return;
                    }

                    // Skip header row
                    const rows = lines.slice(1);
                    let imported = 0;
                    let skipped = 0;

                    rows.forEach(row => {
                        const cols = _parseCSVRow(row);
                        if (cols.length >= 5) {
                            const [date, name, type, category, amount, paymentMethod, notes] = cols;

                            if (name && amount && !isNaN(parseFloat(amount))) {
                                StorageModule.addTransaction({
                                    date: date || new Date().toISOString().split('T')[0],
                                    name: name.trim(),
                                    type: (type || 'expense').toLowerCase().trim(),
                                    category: category || 'Other',
                                    amount: parseFloat(amount),
                                    paymentMethod: paymentMethod || '',
                                    notes: notes || '',
                                });
                                imported++;
                            } else {
                                skipped++;
                            }
                        } else {
                            skipped++;
                        }
                    });

                    UIModule.showToast(`Imported ${imported} transactions${skipped > 0 ? ` (${skipped} skipped)` : ''}`, 'success');

                    // Refresh UI
                    AppModule.updateDashboard();
                    AppModule.renderTransactions();
                    if (typeof ChartsModule !== 'undefined') ChartsModule.updateAll();
                    if (typeof BudgetModule !== 'undefined') BudgetModule.update();

                } catch (err) {
                    console.error('CSV import error:', err);
                    UIModule.showToast('Failed to parse CSV file', 'error');
                }
            };

            reader.readAsText(file);
        });

        input.click();
    }

    // ── Helpers ──

    function _escapeCSV(str) {
        if (str === undefined || str === null) return '';
        const s = String(str);
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
            return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
    }

    function _parseCSVRow(row) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < row.length; i++) {
            const char = row[i];
            if (char === '"') {
                if (inQuotes && row[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result;
    }

    return { exportCSV, importCSV };
})();
