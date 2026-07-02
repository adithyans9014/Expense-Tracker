/* ============================================
   UI MODULE
   Theme, toasts, modals, sidebar, navigation
   ============================================ */

const UIModule = (() => {
    'use strict';

    // ── Category Config ──
    const CATEGORIES = {
        'Food': { icon: 'fa-utensils', color: '#f97316' },
        'Transport': { icon: 'fa-car', color: '#3b82f6' },
        'Shopping': { icon: 'fa-bag-shopping', color: '#ec4899' },
        'Entertainment': { icon: 'fa-gamepad', color: '#8b5cf6' },
        'Bills': { icon: 'fa-file-invoice-dollar', color: '#ef4444' },
        'Education': { icon: 'fa-graduation-cap', color: '#06b6d4' },
        'Health': { icon: 'fa-heart-pulse', color: '#10b981' },
        'Salary': { icon: 'fa-money-bill-trend-up', color: '#22c55e' },
        'Freelancing': { icon: 'fa-laptop-code', color: '#6366f1' },
        'Investments': { icon: 'fa-chart-line', color: '#f59e0b' },
        'Other': { icon: 'fa-ellipsis', color: '#64748b' },
    };

    const CURRENCY_LIST = [
        { code: 'USD', symbol: '$', name: 'US Dollar' },
        { code: 'EUR', symbol: '€', name: 'Euro' },
        { code: 'GBP', symbol: '£', name: 'British Pound' },
        { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
        { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
        { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
        { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
        { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
        { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
        { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
    ];

    // ── Theme ──

    function initTheme() {
        const saved = StorageModule.getTheme();
        document.documentElement.setAttribute('data-theme', saved);
        _updateThemeIcons(saved);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        StorageModule.saveTheme(next);
        _updateThemeIcons(next);
        return next;
    }

    function _updateThemeIcons(theme) {
        // Update all theme toggle icons on the page
        document.querySelectorAll('.theme-toggle i, #themeToggleLogin i').forEach(icon => {
            icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        });
    }

    // ── Toast Notifications ──

    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const icons = {
            success: 'fa-circle-check',
            error: 'fa-circle-xmark',
            warning: 'fa-triangle-exclamation',
            info: 'fa-circle-info',
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
      <i class="fas ${icons[type] || icons.info} toast-icon"></i>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.closest('.toast').remove()">
        <i class="fas fa-xmark"></i>
      </button>
      <div class="toast-progress"></div>
    `;

        container.appendChild(toast);

        // Auto-dismiss after 3s
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ── Modal ──

    function openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    function closeAllModals() {
        document.querySelectorAll('.modal-backdrop.active').forEach(m => {
            m.classList.remove('active');
        });
        document.body.style.overflow = '';
    }

    // ── Sidebar Navigation ──

    function initSidebar() {
        const navItems = document.querySelectorAll('.nav-item[data-section]');
        const hamburger = document.getElementById('hamburgerBtn');
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.sidebar-overlay');

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const section = item.dataset.section;
                switchSection(section);

                // Close mobile sidebar
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                    overlay.classList.remove('active');
                }
            });
        });

        // Hamburger toggle
        if (hamburger) {
            hamburger.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                overlay.classList.toggle('active');
            });
        }

        // Overlay click to close
        if (overlay) {
            overlay.addEventListener('click', () => {
                sidebar.classList.remove('open');
                overlay.classList.remove('active');
            });
        }
    }

    function switchSection(sectionId) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

        // Show target
        const target = document.getElementById(sectionId);
        if (target) target.classList.add('active');

        // Update nav active state
        document.querySelectorAll('.nav-item[data-section]').forEach(item => {
            item.classList.toggle('active', item.dataset.section === sectionId);
        });

        // Update header title
        const headerTitle = document.getElementById('headerTitle');
        const titles = {
            'dashboard': 'Dashboard',
            'addTransaction': 'Add Transaction',
            'transactions': 'Transactions',
            'analytics': 'Analytics',
            'budget': 'Budget Planner',
            'savings': 'Savings Goal',
            'recurring': 'Recurring',
            'settings': 'Settings',
        };
        if (headerTitle) headerTitle.textContent = titles[sectionId] || 'Dashboard';
    }

    // ── User Display ──

    function displayUser(user) {
        const nameEl = document.getElementById('sidebarUserName');
        const emailEl = document.getElementById('sidebarUserEmail');
        const avatarEl = document.getElementById('sidebarAvatar');

        if (nameEl) nameEl.textContent = user.name || 'User';
        if (emailEl) emailEl.textContent = user.email || '';

        if (avatarEl) {
            if (user.picture) {
                avatarEl.innerHTML = `<img src="${user.picture}" alt="${user.name}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" />`;
            } else {
                // Show initials
                const initials = (user.name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                avatarEl.textContent = initials;
            }
        }
    }

    // ── Format Currency ──

    function formatCurrency(amount) {
        const settings = StorageModule.getSettings();
        const symbol = settings.currencySymbol || '$';
        const num = parseFloat(amount) || 0;
        return `${symbol}${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    // ── Format Date ──

    function formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    }

    // ── Get Category Info ──

    function getCategoryInfo(category) {
        return CATEGORIES[category] || CATEGORIES['Other'];
    }

    // ── Confirm Dialog ──

    function confirm(message, title = 'Confirm') {
        return new Promise(resolve => {
            const backdrop = document.createElement('div');
            backdrop.className = 'modal-backdrop active';
            backdrop.innerHTML = `
        <div class="modal" style="max-width:400px;">
          <div class="modal-header">
            <h3>${title}</h3>
          </div>
          <div class="modal-body">
            <p style="color:var(--text-secondary);font-size:var(--fs-sm);">${message}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="confirmCancel">Cancel</button>
            <button class="btn btn-danger" id="confirmOk">Confirm</button>
          </div>
        </div>
      `;
            document.body.appendChild(backdrop);
            document.body.style.overflow = 'hidden';

            backdrop.querySelector('#confirmOk').addEventListener('click', () => {
                backdrop.remove();
                document.body.style.overflow = '';
                resolve(true);
            });
            backdrop.querySelector('#confirmCancel').addEventListener('click', () => {
                backdrop.remove();
                document.body.style.overflow = '';
                resolve(false);
            });
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    backdrop.remove();
                    document.body.style.overflow = '';
                    resolve(false);
                }
            });
        });
    }

    return {
        CATEGORIES,
        CURRENCY_LIST,
        initTheme,
        toggleTheme,
        showToast,
        openModal,
        closeModal,
        closeAllModals,
        initSidebar,
        switchSection,
        displayUser,
        formatCurrency,
        formatDate,
        getCategoryInfo,
        confirm,
    };
})();
