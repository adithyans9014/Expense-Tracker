/* ============================================
   AUTH MODULE
   Demo Mode Only
   ============================================ */

const AuthModule = (() => {
    'use strict';

    /**
     * Initialize authentication module
     */
    function init() {
        _bindDemoLogin();
    }

    // ── Demo Mode ──

    function _bindDemoLogin() {
        const btn = document.getElementById('demoLoginBtn');
        if (btn) {
            btn.addEventListener('click', () => {
                const demoUser = {
                    id: 'demo_user_001',
                    name: 'Alex Johnson',
                    email: 'alex@demo.com',
                    picture: '',
                    provider: 'demo',
                };
                _loginSuccess(demoUser);
            });
        }
    }

    // ── Login Success ──

    function _loginSuccess(user) {
        StorageModule.saveUser(user);
        if (typeof UIModule !== 'undefined') {
            UIModule.showToast(`Welcome, ${user.name}!`, 'success');
        }

        // Slight delay for toast visibility
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 800);
    }

    // ── Logout ──

    function logout() {
        StorageModule.clearUser();

        if (typeof UIModule !== 'undefined') {
            UIModule.showToast('Logged out successfully.', 'info');
        }

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 600);
    }

    // ── Auth Guard ──

    function checkAuth() {
        const user = StorageModule.getUser();
        if (!user) {
            window.location.href = 'index.html';
            return null;
        }
        return user;
    }

    return { init, logout, checkAuth };
})();


