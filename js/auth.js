/* ============================================
   AUTH MODULE
   Google + Facebook OAuth + Demo Mode
   ============================================ */

const AuthModule = (() => {
    'use strict';

    // ── Placeholder OAuth credentials ──
    // Replace these with your actual credentials
    const GOOGLE_CLIENT_ID = '905841306981-05899e21f20d2jap21e8ai8td1tgbo3g.apps.googleusercontent.com';
    const FACEBOOK_APP_ID = 'YOUR_FACEBOOK_APP_ID';

    let googleInitialized = false;
    let facebookInitialized = false;

    /**
     * Initialize authentication module
     */
    function init() {
        _loadGoogleSDK();
        _loadFacebookSDK();
        _bindDemoLogin();
        _bindSocialButtons();
    }

    // ── Google Identity Services ──

    function _loadGoogleSDK() {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
            try {
                google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: _handleGoogleResponse,
                    auto_select: false,
                });
                googleInitialized = true;
            } catch (e) {
                console.warn('Google SDK init failed (likely placeholder ID):', e.message);
            }
        };
        script.onerror = () => {
            console.warn('Could not load Google SDK');
        };
        document.head.appendChild(script);
    }

    function _handleGoogleResponse(response) {
        try {
            // Decode JWT token from Google
            const payload = _decodeJWT(response.credential);
            const user = {
                id: 'google_' + payload.sub,
                name: payload.name,
                email: payload.email,
                picture: payload.picture,
                provider: 'google',
            };
            _loginSuccess(user);
        } catch (e) {
            console.error('Google login parsing error:', e);
            if (typeof UIModule !== 'undefined') {
                UIModule.showToast('Google login failed. Please try again.', 'error');
            }
        }
    }

    function _decodeJWT(token) {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64).split('').map(c =>
                '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
            ).join('')
        );
        return JSON.parse(jsonPayload);
    }

    // ── Facebook SDK ──

    function _loadFacebookSDK() {
        window.fbAsyncInit = function () {
            try {
                FB.init({
                    appId: FACEBOOK_APP_ID,
                    cookie: true,
                    xfbml: false,
                    version: 'v18.0',
                });
                facebookInitialized = true;
            } catch (e) {
                console.warn('Facebook SDK init failed:', e.message);
            }
        };

        const script = document.createElement('script');
        script.src = 'https://connect.facebook.net/en_US/sdk.js';
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            console.warn('Could not load Facebook SDK');
        };
        document.head.appendChild(script);
    }

    function _handleFacebookLogin() {
        if (!facebookInitialized || typeof FB === 'undefined') {
            UIModule.showToast('Facebook SDK not loaded. Try Demo Mode instead.', 'warning');
            return;
        }

        FB.login(function (response) {
            if (response.authResponse) {
                FB.api('/me', { fields: 'id,name,email,picture.width(100)' }, function (userData) {
                    const user = {
                        id: 'fb_' + userData.id,
                        name: userData.name,
                        email: userData.email || '',
                        picture: userData.picture?.data?.url || '',
                        provider: 'facebook',
                    };
                    _loginSuccess(user);
                });
            } else {
                UIModule.showToast('Facebook login cancelled.', 'warning');
            }
        }, { scope: 'public_profile,email' });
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

    // ── Social Button Handlers ──

    function _bindSocialButtons() {
        const googleBtn = document.getElementById('googleLoginBtn');
        const facebookBtn = document.getElementById('facebookLoginBtn');

        if (googleBtn) {
            googleBtn.addEventListener('click', () => {
                if (googleInitialized && typeof google !== 'undefined') {
                    google.accounts.id.prompt((notification) => {
                        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
                            UIModule.showToast('Google popup blocked. Try Demo Mode.', 'warning');
                        }
                    });
                } else {
                    UIModule.showToast('Google SDK not loaded. Try Demo Mode instead.', 'warning');
                }
            });
        }

        if (facebookBtn) {
            facebookBtn.addEventListener('click', _handleFacebookLogin);
        }
    }

    // ── Login Success ──

    function _loginSuccess(user) {
        StorageModule.saveUser(user);
        UIModule.showToast(`Welcome, ${user.name}!`, 'success');

        // Slight delay for toast visibility
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 800);
    }

    // ── Logout ──

    function logout() {
        const user = StorageModule.getUser();

        // Revoke Google token if applicable
        if (user?.provider === 'google' && typeof google !== 'undefined') {
            try {
                google.accounts.id.disableAutoSelect();
            } catch (e) { /* silent */ }
        }

        // Facebook logout
        if (user?.provider === 'facebook' && typeof FB !== 'undefined') {
            try {
                FB.logout(() => { });
            } catch (e) { /* silent */ }
        }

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
