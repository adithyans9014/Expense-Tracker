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
    let googleTokenClient = null;

    /**
     * Initialize authentication module
     */
    function init() {
        _injectMockStyles();
        _loadGoogleSDK();
        _loadFacebookSDK();
        _bindDemoLogin();
        _bindSocialButtons();
    }

    // ── Inject CSS Styles for Mock Dialogs ──

    function _injectMockStyles() {
        if (document.getElementById('mock-auth-styles')) return;
        const style = document.createElement('style');
        style.id = 'mock-auth-styles';
        style.textContent = `
            .mock-auth-backdrop {
                position: fixed;
                inset: 0;
                background: rgba(15, 23, 42, 0.6);
                backdrop-filter: blur(4px);
                z-index: 10000;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                opacity: 0;
                visibility: hidden;
                transition: all 0.3s ease;
            }
            .mock-auth-backdrop.active {
                opacity: 1;
                visibility: visible;
            }
            .mock-auth-modal {
                background: var(--bg-card, #ffffff);
                border: 1px solid var(--border-primary, #e2e8f0);
                border-radius: 16px;
                box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                width: 100%;
                max-width: 400px;
                padding: 2rem;
                position: relative;
                transform: scale(0.9) translateY(10px);
                transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
                color: var(--text-primary, #0f172a);
                font-family: 'Poppins', sans-serif;
            }
            .mock-auth-backdrop.active .mock-auth-modal {
                transform: scale(1) translateY(0);
            }
            .mock-auth-header {
                text-align: center;
                margin-bottom: 1.5rem;
            }
            .mock-auth-logo {
                display: flex;
                justify-content: center;
                margin-bottom: 1rem;
            }
            .mock-auth-logo svg, .mock-auth-logo i {
                width: 40px;
                height: 40px;
                font-size: 40px;
            }
            .mock-auth-title {
                font-size: 1.25rem;
                font-weight: 600;
                margin-bottom: 0.25rem;
                color: var(--text-primary, #0f172a);
            }
            .mock-auth-subtitle {
                font-size: 0.875rem;
                color: var(--text-secondary, #64748b);
            }
            .mock-auth-accounts-list {
                display: flex;
                flex-direction: column;
                gap: 0.75rem;
                margin-bottom: 1.5rem;
            }
            .mock-auth-account-item {
                display: flex;
                align-items: center;
                gap: 0.75rem;
                padding: 0.75rem 1rem;
                border: 1px solid var(--border-primary, #e2e8f0);
                border-radius: 12px;
                cursor: pointer;
                background: transparent;
                transition: all 0.2s ease;
                text-align: left;
                width: 100%;
                color: var(--text-primary, #0f172a);
            }
            .mock-auth-account-item:hover {
                background: var(--bg-hover, #f8fafc);
                border-color: var(--border-hover, #cbd5e1);
            }
            .mock-auth-avatar {
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background: #e2e8f0;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 600;
                color: #475569;
                font-size: 0.875rem;
            }
            .mock-auth-account-info {
                flex-grow: 1;
            }
            .mock-auth-account-name {
                font-size: 0.875rem;
                font-weight: 500;
            }
            .mock-auth-account-email {
                font-size: 0.75rem;
                color: var(--text-secondary, #64748b);
            }
            .mock-auth-form {
                display: flex;
                flex-direction: column;
                gap: 0.75rem;
                margin-bottom: 1rem;
            }
            .mock-auth-input-group {
                display: flex;
                flex-direction: column;
                gap: 0.25rem;
            }
            .mock-auth-label {
                font-size: 0.75rem;
                font-weight: 500;
                color: var(--text-secondary, #475569);
                text-align: left;
            }
            .mock-auth-input {
                padding: 0.625rem 0.875rem;
                border: 1px solid var(--border-primary, #e2e8f0);
                border-radius: 8px;
                font-size: 0.875rem;
                outline: none;
                transition: border-color 0.2s ease;
                background: var(--bg-card, #ffffff);
                color: var(--text-primary, #0f172a);
            }
            .mock-auth-input:focus {
                border-color: #4f46e5;
            }
            .mock-auth-btn-primary {
                background: #4f46e5;
                color: white;
                padding: 0.625rem;
                border-radius: 8px;
                font-weight: 500;
                font-size: 0.875rem;
                border: none;
                cursor: pointer;
                transition: background 0.2s ease;
            }
            .mock-auth-btn-primary:hover {
                background: #4338ca;
            }
            .mock-auth-btn-facebook {
                background: #1877f2;
                color: white;
                padding: 0.75rem;
                border-radius: 8px;
                font-weight: 500;
                font-size: 0.875rem;
                border: none;
                cursor: pointer;
                transition: background 0.2s ease;
                width: 100%;
            }
            .mock-auth-btn-facebook:hover {
                background: #166fe5;
            }
            .mock-auth-divider {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                margin: 1rem 0;
                color: var(--text-secondary, #64748b);
                font-size: 0.75rem;
            }
            .mock-auth-divider::before,
            .mock-auth-divider::after {
                content: '';
                flex-grow: 1;
                height: 1px;
                background: var(--border-primary, #e2e8f0);
            }
            .mock-auth-footer {
                display: flex;
                justify-content: space-between;
                font-size: 0.75rem;
                color: var(--text-secondary, #64748b);
                margin-top: 1.5rem;
                border-top: 1px solid var(--border-primary, #e2e8f0);
                padding-top: 1rem;
            }
            .mock-auth-footer a {
                color: var(--text-secondary, #64748b);
                text-decoration: none;
            }
            .mock-auth-footer a:hover {
                text-decoration: underline;
            }
            .mock-auth-spinner-container {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 2rem 0;
                gap: 1rem;
            }
            .mock-auth-spinner {
                width: 40px;
                height: 40px;
                border: 4px solid var(--border-primary, #e2e8f0);
                border-top-color: #4f46e5;
                border-radius: 50%;
                animation: mock-spin 0.8s linear infinite;
            }
            .mock-auth-spinner-facebook {
                border-top-color: #1877f2;
            }
            @keyframes mock-spin {
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }

    // ── Google Identity Services ──

    function _loadGoogleSDK() {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
            const isLocalFile = window.location.protocol === 'file:';
            const isGooglePlaceholder = GOOGLE_CLIENT_ID.startsWith('YOUR_') || 
                                        GOOGLE_CLIENT_ID === '' || 
                                        GOOGLE_CLIENT_ID === '905841306981-05899e21f20d2jap21e8ai8td1tgbo3g.apps.googleusercontent.com';
            
            if (!isLocalFile && !isGooglePlaceholder) {
                try {
                    googleTokenClient = google.accounts.oauth2.initTokenClient({
                        client_id: GOOGLE_CLIENT_ID,
                        scope: 'openid profile email',
                        callback: _handleGoogleTokenResponse,
                    });
                    googleInitialized = true;
                } catch (e) {
                    console.warn('Google SDK init failed (likely placeholder ID or local file):', e.message);
                }
            } else {
                console.info('Google SDK: Client ID is placeholder or running locally on file://. Fallback mock enabled.');
            }
        };
        script.onerror = () => {
            console.warn('Could not load Google SDK');
        };
        document.head.appendChild(script);
    }

    function _handleGoogleTokenResponse(response) {
        if (response && response.access_token) {
            if (typeof UIModule !== 'undefined') {
                document.getElementById('loadingOverlay')?.classList.remove('hidden');
            }
            fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: {
                    'Authorization': `Bearer ${response.access_token}`
                }
            })
            .then(res => {
                if (!res.ok) throw new Error('Failed to fetch profile information');
                return res.json();
            })
            .then(payload => {
                const user = {
                    id: 'google_' + payload.sub,
                    name: payload.name || 'Google User',
                    email: payload.email || '',
                    picture: payload.picture || '',
                    provider: 'google',
                };
                _loginSuccess(user);
            })
            .catch(err => {
                console.error('Google profile info fetch failed:', err);
                if (typeof UIModule !== 'undefined') {
                    document.getElementById('loadingOverlay')?.classList.add('hidden');
                    UIModule.showToast('Google login profile fetch failed. Try Demo Mode.', 'error');
                }
            });
        }
    }

    function _triggerMockGoogleLogin() {
        // Remove existing backdrop if any
        document.getElementById('mockGoogleBackdrop')?.remove();

        const backdrop = document.createElement('div');
        backdrop.id = 'mockGoogleBackdrop';
        backdrop.className = 'mock-auth-backdrop';
        backdrop.innerHTML = `
            <div class="mock-auth-modal">
                <div class="mock-auth-header">
                    <div class="mock-auth-logo">
                        <svg viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                    </div>
                    <h2 class="mock-auth-title">Sign in with Google</h2>
                    <p class="mock-auth-subtitle">to continue to Expense Tracker Pro</p>
                </div>

                <div id="mockGoogleContainer">
                    <div class="mock-auth-accounts-list">
                        <button class="mock-auth-account-item" data-name="Alex Johnson" data-email="alex.johnson@gmail.com">
                            <div class="mock-auth-avatar">AJ</div>
                            <div class="mock-auth-account-info">
                                <div class="mock-auth-account-name">Alex Johnson</div>
                                <div class="mock-auth-account-email">alex.johnson@gmail.com</div>
                            </div>
                        </button>
                        <button class="mock-auth-account-item" data-name="Sarah Miller" data-email="sarah.m@gmail.com">
                            <div class="mock-auth-avatar" style="background:#cbd5e1;">SM</div>
                            <div class="mock-auth-account-info">
                                <div class="mock-auth-account-name">Sarah Miller</div>
                                <div class="mock-auth-account-email">sarah.m@gmail.com</div>
                            </div>
                        </button>
                    </div>

                    <div class="mock-auth-divider">or</div>

                    <div class="mock-auth-form">
                        <div class="mock-auth-input-group">
                            <label class="mock-auth-label" for="mockGoogleName">Full Name</label>
                            <input class="mock-auth-input" type="text" id="mockGoogleName" placeholder="John Doe" required />
                        </div>
                        <div class="mock-auth-input-group">
                            <label class="mock-auth-label" for="mockGoogleEmail">Email address</label>
                            <input class="mock-auth-input" type="email" id="mockGoogleEmail" placeholder="john.doe@gmail.com" required />
                        </div>
                        <button class="mock-auth-btn-primary" id="mockGoogleSubmit">Continue</button>
                    </div>
                </div>

                <div class="mock-auth-footer">
                    <span>English (United States)</span>
                    <div>
                        <a href="#" style="margin-right:0.5rem;">Help</a>
                        <a href="#" style="margin-right:0.5rem;">Privacy</a>
                        <a href="#">Terms</a>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        
        // Force reflow and activate transitions
        setTimeout(() => backdrop.classList.add('active'), 50);

        // Bind clicks on mock accounts
        backdrop.querySelectorAll('.mock-auth-account-item').forEach(item => {
            item.addEventListener('click', () => {
                const name = item.getAttribute('data-name');
                const email = item.getAttribute('data-email');
                _executeMockGoogleSuccess(name, email);
            });
        });

        // Bind form submit
        backdrop.querySelector('#mockGoogleSubmit').addEventListener('click', (e) => {
            const nameInput = backdrop.querySelector('#mockGoogleName');
            const emailInput = backdrop.querySelector('#mockGoogleEmail');
            if (nameInput.value.trim() && emailInput.value.trim()) {
                _executeMockGoogleSuccess(nameInput.value.trim(), emailInput.value.trim());
            } else {
                if (typeof UIModule !== 'undefined') {
                    UIModule.showToast('Please fill in all fields.', 'warning');
                }
            }
        });

        // Close when clicking outside modal
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                _closeMockGoogle();
            }
        });
    }

    function _closeMockGoogle() {
        const backdrop = document.getElementById('mockGoogleBackdrop');
        if (backdrop) {
            backdrop.classList.remove('active');
            setTimeout(() => backdrop.remove(), 300);
        }
    }

    function _executeMockGoogleSuccess(name, email) {
        const container = document.getElementById('mockGoogleContainer');
        if (container) {
            container.innerHTML = `
                <div class="mock-auth-spinner-container">
                    <div class="mock-auth-spinner"></div>
                    <p class="mock-auth-subtitle">Signing you in securely...</p>
                </div>
            `;
        }

        setTimeout(() => {
            _closeMockGoogle();
            
            const user = {
                id: 'google_mock_' + Math.random().toString(36).substr(2, 9),
                name: name,
                email: email,
                picture: '',
                provider: 'google',
            };
            
            if (typeof UIModule !== 'undefined') {
                UIModule.showToast('Simulating Google Login (Mock Mode)', 'info');
            }
            _loginSuccess(user);
        }, 1500);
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
        const isLocalFile = window.location.protocol === 'file:';
        const isFacebookPlaceholder = FACEBOOK_APP_ID === 'YOUR_FACEBOOK_APP_ID' || FACEBOOK_APP_ID === '';

        if (isLocalFile || isFacebookPlaceholder || !facebookInitialized || typeof FB === 'undefined') {
            console.info('Using Mock Facebook Login (Local environment or Placeholder ID detected)');
            _triggerMockFacebookLogin();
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
                if (typeof UIModule !== 'undefined') {
                    UIModule.showToast('Facebook login cancelled.', 'warning');
                }
            }
        }, { scope: 'public_profile,email' });
    }

    function _triggerMockFacebookLogin() {
        // Remove existing backdrop if any
        document.getElementById('mockFacebookBackdrop')?.remove();

        const backdrop = document.createElement('div');
        backdrop.id = 'mockFacebookBackdrop';
        backdrop.className = 'mock-auth-backdrop';
        backdrop.innerHTML = `
            <div class="mock-auth-modal" style="border-top: 5px solid #1877f2;">
                <div class="mock-auth-header">
                    <div class="mock-auth-logo">
                        <i class="fab fa-facebook-f" style="color: #1877f2;"></i>
                    </div>
                    <h2 class="mock-auth-title">Log in with Facebook</h2>
                    <p class="mock-auth-subtitle">Connect with Expense Tracker Pro</p>
                </div>

                <div id="mockFacebookContainer">
                    <p style="font-size:0.875rem;color:var(--text-secondary,#475569);margin-bottom:1.5rem;text-align:center;">
                        Expense Tracker Pro is requesting access to your name, profile picture, and email address.
                    </p>

                    <div style="display:flex;justify-content:center;align-items:center;gap:1.5rem;margin-bottom:1.5rem;background:var(--bg-hover,#f8fafc);padding:1rem;border-radius:12px;border:1px solid var(--border-primary,#e2e8f0);">
                        <div style="width:50px;height:50px;border-radius:12px;background:var(--gradient-primary,#4f46e5);display:flex;align-items:center;justify-content:center;color:white;font-size:1.5rem;">
                            <i class="fas fa-wallet"></i>
                        </div>
                        <i class="fas fa-arrow-right-to-bracket" style="color:var(--text-secondary,#64748b);"></i>
                        <div class="mock-auth-avatar" style="width:50px;height:50px;font-size:1.25rem;background:#1877f2;color:white;">AJ</div>
                    </div>

                    <div class="mock-auth-accounts-list">
                        <button class="mock-auth-btn-facebook" id="mockFacebookContinue">Continue as Alex Johnson</button>
                    </div>

                    <div class="mock-auth-divider">or log in with another account</div>

                    <div class="mock-auth-form">
                        <div class="mock-auth-input-group">
                            <label class="mock-auth-label" for="mockFacebookName">Full Name</label>
                            <input class="mock-auth-input" type="text" id="mockFacebookName" placeholder="Sarah Miller" required />
                        </div>
                        <div class="mock-auth-input-group">
                            <label class="mock-auth-label" for="mockFacebookEmail">Email address</label>
                            <input class="mock-auth-input" type="email" id="mockFacebookEmail" placeholder="sarah.m@gmail.com" required />
                        </div>
                        <button class="mock-auth-btn-primary" style="background:#1877f2;" id="mockFacebookSubmit">Log In</button>
                    </div>
                </div>

                <div class="mock-auth-footer">
                    <span>Facebook © 2026</span>
                    <div>
                        <a href="#" style="margin-right:0.5rem;">About</a>
                        <a href="#" style="margin-right:0.5rem;">Privacy</a>
                        <a href="#">Terms</a>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        
        // Force reflow and activate transitions
        setTimeout(() => backdrop.classList.add('active'), 50);

        // Bind clicks on standard continue button
        backdrop.querySelector('#mockFacebookContinue').addEventListener('click', () => {
            _executeMockFacebookSuccess("Alex Johnson", "alex@demo.com");
        });

        // Bind form submit
        backdrop.querySelector('#mockFacebookSubmit').addEventListener('click', (e) => {
            const nameInput = backdrop.querySelector('#mockFacebookName');
            const emailInput = backdrop.querySelector('#mockFacebookEmail');
            if (nameInput.value.trim() && emailInput.value.trim()) {
                _executeMockFacebookSuccess(nameInput.value.trim(), emailInput.value.trim());
            } else {
                if (typeof UIModule !== 'undefined') {
                    UIModule.showToast('Please fill in all fields.', 'warning');
                }
            }
        });

        // Close when clicking outside modal
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                _closeMockFacebook();
            }
        });
    }

    function _closeMockFacebook() {
        const backdrop = document.getElementById('mockFacebookBackdrop');
        if (backdrop) {
            backdrop.classList.remove('active');
            setTimeout(() => backdrop.remove(), 300);
        }
    }

    function _executeMockFacebookSuccess(name, email) {
        const container = document.getElementById('mockFacebookContainer');
        if (container) {
            container.innerHTML = `
                <div class="mock-auth-spinner-container">
                    <div class="mock-auth-spinner mock-auth-spinner-facebook"></div>
                    <p class="mock-auth-subtitle">Connecting to Facebook...</p>
                </div>
            `;
        }

        setTimeout(() => {
            _closeMockFacebook();
            
            const user = {
                id: 'fb_mock_' + Math.random().toString(36).substr(2, 9),
                name: name,
                email: email,
                picture: '',
                provider: 'facebook',
            };
            
            if (typeof UIModule !== 'undefined') {
                UIModule.showToast('Simulating Facebook Login (Mock Mode)', 'info');
            }
            _loginSuccess(user);
        }, 1500);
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
                const isLocalFile = window.location.protocol === 'file:';
                const isGooglePlaceholder = GOOGLE_CLIENT_ID.startsWith('YOUR_') || 
                                            GOOGLE_CLIENT_ID === '' || 
                                            GOOGLE_CLIENT_ID === '905841306981-05899e21f20d2jap21e8ai8td1tgbo3g.apps.googleusercontent.com';

                if (isLocalFile || isGooglePlaceholder || !googleInitialized || !googleTokenClient) {
                    console.info('Using Mock Google Login (Local environment or Placeholder ID detected)');
                    _triggerMockGoogleLogin();
                } else {
                    try {
                        googleTokenClient.requestAccessToken();
                    } catch (e) {
                        console.error('Google login failed, falling back to mock login:', e);
                        _triggerMockGoogleLogin();
                    }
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

