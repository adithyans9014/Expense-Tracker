/* ============================================
   AUTH MODULE
   Supports Supabase Authentication and fallback Demo Mode
   ============================================ */

const AuthModule = (() => {
    'use strict';

    // ── Supabase Configuration Placeholders ──
    const SUPABASE_URL = 'https://tfbmtejtrsayadeltzzy.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmYm10ZWp0cnNheWFkZWx0enp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyMjE5MjUsImV4cCI6MjA5ODc5NzkyNX0.b1bkCokobAZ4as97Kuwtg5OZK71401QMmOcRvV0VXbY';

    let supabaseClient = null;

    // Initialize Supabase Client if credentials are provided
    if (
        typeof supabase !== 'undefined' &&
        SUPABASE_URL !== 'YOUR_SUPABASE_PROJECT_URL' &&
        SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY'
    ) {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }

    /**
     * Get the active Supabase Client
     */
    function getClient() {
        return supabaseClient;
    }

    /**
     * Helper to check if Cloud (Supabase) mode is active
     */
    function isCloudActive() {
        return supabaseClient !== null;
    }

    /**
     * Initialize authentication module
     */
    function init() {
        // Pure cloud mode - no initialization steps needed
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

    // ── Real Supabase Auth Methods ──

    async function signIn(email, password) {
        if (!isCloudActive()) {
            throw new Error('Supabase is not configured.');
        }

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            throw error;
        }

        const user = data.user;
        const mappedUser = {
            id: user.id,
            name: user.user_metadata.full_name || user.email.split('@')[0],
            email: user.email,
            picture: user.user_metadata.avatar_url || '',
            provider: 'email'
        };

        sessionStorage.setItem('etpro_just_logged_in', 'true');
        _loginSuccess(mappedUser);
        return mappedUser;
    }

    async function signUp(email, password, fullName) {
        if (!isCloudActive()) {
            throw new Error('Supabase is not configured.');
        }

        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: fullName
                }
            }
        });

        if (error) {
            throw error;
        }

        // If email confirmation is disabled, user is logged in automatically
        if (data.session && data.user) {
            const mappedUser = {
                id: data.user.id,
                name: data.user.user_metadata.full_name || data.user.email.split('@')[0],
                email: data.user.email,
                picture: data.user.user_metadata.avatar_url || '',
                provider: 'email'
            };
            sessionStorage.setItem('etpro_just_registered', 'true');
            _loginSuccess(mappedUser);
        }

        return data.user;
    }

    async function signInWithOAuth(provider) {
        if (!isCloudActive()) {
            throw new Error('Supabase is not configured.');
        }

        const { data, error } = await supabaseClient.auth.signInWithOAuth({
            provider: provider,
            options: {
                redirectTo: window.location.origin + window.location.pathname.replace('index.html', '') + 'dashboard.html'
            }
        });

        if (error) {
            throw error;
        }

        return data;
    }

    // ── Logout ──

    async function logout() {
        if (isCloudActive()) {
            try {
                await supabaseClient.auth.signOut();
            } catch (err) {
                console.error('Error signing out from Supabase:', err);
            }
        }

        StorageModule.clearUser();
        sessionStorage.removeItem('etpro_shown_welcome');

        if (typeof UIModule !== 'undefined') {
            UIModule.showToast('Logged out successfully.', 'info');
        }

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 600);
    }

    // ── Auth Guard ──

    async function checkAuth(isLoginPage = false) {
        if (isCloudActive()) {
            try {
                const { data: { session }, error } = await supabaseClient.auth.getSession();
                if (error) throw error;

                if (session && session.user) {
                    const user = session.user;
                    const mappedUser = {
                        id: user.id,
                        name: user.user_metadata.full_name || user.email.split('@')[0],
                        email: user.email,
                        picture: user.user_metadata.avatar_url || '',
                        provider: user.app_metadata.provider || 'email'
                    };
                    
                    StorageModule.saveUser(mappedUser);

                    // Set sessionStorage flag if they are just arriving to the dashboard
                    if (!isLoginPage && !sessionStorage.getItem('etpro_shown_welcome')) {
                        sessionStorage.setItem('etpro_shown_welcome', 'true');
                        if (!sessionStorage.getItem('etpro_just_registered')) {
                            sessionStorage.setItem('etpro_just_logged_in', 'true');
                        }
                    }

                    return mappedUser;
                }
            } catch (err) {
                console.error('Error checking Supabase session:', err);
            }
        }

        // If no active session, clear user session and redirect if not on login page
        StorageModule.clearUser();
        if (!isLoginPage) {
            window.location.href = 'index.html';
        }
        return null;
    }

    return { init, getClient, isCloudActive, signIn, signUp, signInWithOAuth, logout, checkAuth };
})();
