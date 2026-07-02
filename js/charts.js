/* ============================================
   CHARTS MODULE
   Chart.js visualizations for Analytics
   ============================================ */

const ChartsModule = (() => {
    'use strict';

    let pieChart = null;
    let barChart = null;
    let lineChart = null;

    // ── Chart Colors ──
    const CHART_COLORS = [
        '#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#f59e0b',
        '#10b981', '#06b6d4', '#3b82f6', '#ef4444', '#84cc16', '#64748b'
    ];

    // ── Initialize ──

    function init() {
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded');
            return;
        }

        // Global Chart.js defaults
        Chart.defaults.font.family = "'Poppins', sans-serif";
        Chart.defaults.font.size = 12;
        Chart.defaults.plugins.legend.display = false;
        Chart.defaults.animation.duration = 800;
        Chart.defaults.animation.easing = 'easeOutQuart';

        _createPieChart();
        _createBarChart();
        _createLineChart();
        updateAll();
    }

    // ── Update All Charts ──

    function updateAll() {
        const transactions = StorageModule.getTransactions();
        _updatePieChart(transactions);
        _updateBarChart(transactions);
        _updateLineChart(transactions);
        _updateAnalyticsSummary(transactions);
    }

    // ── Analytics Summary ──

    function _updateAnalyticsSummary(transactions) {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const monthTxns = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        let monthIncome = 0, monthExpense = 0;
        monthTxns.forEach(t => {
            if (t.type === 'income') monthIncome += parseFloat(t.amount);
            else monthExpense += parseFloat(t.amount);
        });

        const el1 = document.getElementById('analyticsTotalIncome');
        const el2 = document.getElementById('analyticsTotalExpense');
        const el3 = document.getElementById('analyticsNetSavings');

        if (el1) el1.textContent = UIModule.formatCurrency(monthIncome);
        if (el2) el2.textContent = UIModule.formatCurrency(monthExpense);
        if (el3) el3.textContent = UIModule.formatCurrency(monthIncome - monthExpense);
    }

    // ── Pie Chart: Category-wise Spending ──

    function _createPieChart() {
        const ctx = document.getElementById('pieChart');
        if (!ctx) return;

        pieChart = new Chart(ctx, {
            type: 'doughnut',
            data: { labels: [], datasets: [{ data: [], backgroundColor: CHART_COLORS, borderWidth: 0, hoverOffset: 8 }] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        titleFont: { weight: '600' },
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (ctx) => ` ${ctx.label}: ${UIModule.formatCurrency(ctx.parsed)}`
                        }
                    }
                }
            }
        });
    }

    function _updatePieChart(transactions) {
        if (!pieChart) return;

        const expenses = transactions.filter(t => t.type === 'expense');
        const categoryMap = {};

        expenses.forEach(t => {
            categoryMap[t.category] = (categoryMap[t.category] || 0) + parseFloat(t.amount);
        });

        const labels = Object.keys(categoryMap);
        const data = Object.values(categoryMap);

        pieChart.data.labels = labels;
        pieChart.data.datasets[0].data = data;
        pieChart.update();

        // Update custom legend
        const legendContainer = document.getElementById('pieChartLegend');
        if (legendContainer) {
            legendContainer.innerHTML = labels.map((label, i) =>
                `<div class="chart-legend-item">
          <span class="chart-legend-dot" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span>
          ${label}
        </div>`
            ).join('');
        }
    }

    // ── Bar Chart: Monthly Income vs Expense ──

    function _createBarChart() {
        const ctx = document.getElementById('barChart');
        if (!ctx) return;

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        barChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Income',
                        data: [],
                        backgroundColor: 'rgba(16,185,129,0.8)',
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.6,
                        categoryPercentage: 0.7,
                    },
                    {
                        label: 'Expense',
                        data: [],
                        backgroundColor: 'rgba(239,68,68,0.8)',
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.6,
                        categoryPercentage: 0.7,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        align: 'end',
                        labels: {
                            boxWidth: 12,
                            boxHeight: 12,
                            borderRadius: 3,
                            useBorderRadius: true,
                            padding: 16,
                            color: isDark ? '#94a3b8' : '#64748b',
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: ${UIModule.formatCurrency(ctx.parsed.y)}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                    },
                    y: {
                        grid: { color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
                        ticks: {
                            color: isDark ? '#94a3b8' : '#64748b',
                            callback: (val) => UIModule.formatCurrency(val),
                        },
                        beginAtZero: true,
                    }
                }
            }
        });
    }

    function _updateBarChart(transactions) {
        if (!barChart) return;

        const monthlyData = {};
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        transactions.forEach(t => {
            const d = new Date(t.date);
            const key = `${d.getFullYear()}-${d.getMonth()}`;
            if (!monthlyData[key]) monthlyData[key] = { income: 0, expense: 0, label: `${months[d.getMonth()]} ${d.getFullYear().toString().slice(2)}` };
            if (t.type === 'income') monthlyData[key].income += parseFloat(t.amount);
            else monthlyData[key].expense += parseFloat(t.amount);
        });

        const sortedKeys = Object.keys(monthlyData).sort();
        const last6 = sortedKeys.slice(-6);

        barChart.data.labels = last6.map(k => monthlyData[k].label);
        barChart.data.datasets[0].data = last6.map(k => monthlyData[k].income);
        barChart.data.datasets[1].data = last6.map(k => monthlyData[k].expense);
        barChart.update();
    }

    // ── Line Chart: Weekly Spending ──

    function _createLineChart() {
        const ctx = document.getElementById('lineChart');
        if (!ctx) return;

        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        lineChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Spending',
                    data: [],
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99,102,241,0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2.5,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: '#6366f1',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.9)',
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (ctx) => ` Spent: ${UIModule.formatCurrency(ctx.parsed.y)}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                    },
                    y: {
                        grid: { color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
                        ticks: {
                            color: isDark ? '#94a3b8' : '#64748b',
                            callback: (val) => UIModule.formatCurrency(val),
                        },
                        beginAtZero: true,
                    }
                }
            }
        });
    }

    function _updateLineChart(transactions) {
        if (!lineChart) return;

        const expenses = transactions.filter(t => t.type === 'expense');
        const weeklyData = {};

        expenses.forEach(t => {
            const d = new Date(t.date);
            const weekStart = _getWeekStart(d);
            const key = weekStart.toISOString().split('T')[0];
            weeklyData[key] = (weeklyData[key] || 0) + parseFloat(t.amount);
        });

        const sortedKeys = Object.keys(weeklyData).sort();
        const last8 = sortedKeys.slice(-8);

        lineChart.data.labels = last8.map(k => {
            const d = new Date(k);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        lineChart.data.datasets[0].data = last8.map(k => weeklyData[k]);
        lineChart.update();
    }

    function _getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        d.setDate(d.getDate() - day);
        d.setHours(0, 0, 0, 0);
        return d;
    }

    return { init, updateAll };
})();
