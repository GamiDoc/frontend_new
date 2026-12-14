import {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    useRef,
} from 'react';
import { authApi } from '../api/auth';
import { setAccessToken } from '../api/client';
import { activityApi } from '../api/activity';

const AuthContext = createContext(null);

// One bootstrap refresh per page load. StrictMode mounts effects twice; a second
// refresh would send the already-rotated cookie and get a 401, logging the user out.
let bootstrapPromise = null;
const verifyRequests = new Map();
function bootstrapSession() {
    if (!bootstrapPromise) bootstrapPromise = authApi.refresh();
    return bootstrapPromise;
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const logoutTimerRef = useRef(null);

    const clearLogoutTimer = useCallback(() => {
        if (logoutTimerRef.current) {
            clearTimeout(logoutTimerRef.current);
            logoutTimerRef.current = null;
        }
    }, []);

    const scheduleAutoLogout = useCallback(
        (accessToken) => {
            clearLogoutTimer();
            try {
                const payload = JSON.parse(atob(accessToken.split('.')[1]));
                if (payload.exp) {
                    const delay = payload.exp * 1000 - Date.now();
                    if (delay > 0) {
                        logoutTimerRef.current = setTimeout(async () => {
                            // Try silent refresh before logging out
                            const result = await authApi.refresh();
                            if (result) {
                                setAccessToken(result.access_token);
                                setUser(result.user);
                                scheduleAutoLogout(result.access_token);
                            } else {
                                setAccessToken(null);
                                setUser(null);
                            }
                        }, delay);
                    }
                }
            } catch {
                // malformed token, ignore
            }
        },
        [clearLogoutTimer],
    );

    const applyAuthResult = useCallback(
        (result) => {
            setAccessToken(result.access_token);
            setUser(result.user);
            scheduleAutoLogout(result.access_token);
        },
        [scheduleAutoLogout],
    );

    const login = useCallback(
        async (email, password) => {
            const result = await authApi.login(email, password);
            applyAuthResult(result);
            activityApi.record('frontend.auth.login', { page: 'auth' });
            return result;
        },
        [applyAuthResult],
    );

    const loginWithGoogle = useCallback(
        async (credential) => {
            const result = await authApi.googleLogin(credential);
            applyAuthResult(result);
            activityApi.record('frontend.auth.google', { page: 'auth' });
            return result;
        },
        [applyAuthResult],
    );

    // After setting a password the user is no longer "Google only"
    const markHasPassword = useCallback(() => {
        setUser((u) => (u ? { ...u, has_password: true } : u));
    }, []);

    const register = useCallback(
        async (email, password) => {
            const result = await authApi.register(email, password);
            activityApi.record('frontend.auth.register', { page: 'auth' });
            // The account must be confirmed by email before the first login
            if (!result?.verification_required) applyAuthResult(result);
            return result;
        },
        [applyAuthResult],
    );

    // The link of the verification email logs the user in. The same link can be
    // opened twice (StrictMode effects), but works once: share one request per token.
    const verifyEmail = useCallback(
        async (token) => {
            if (!verifyRequests.has(token)) {
                verifyRequests.set(token, authApi.verifyEmail(token));
            }
            const result = await verifyRequests.get(token);
            applyAuthResult(result);
            activityApi.record('frontend.auth.verify_email', { page: 'auth' });
            return result;
        },
        [applyAuthResult],
    );

    const resetPassword = useCallback(
        async (token, password) => {
            const result = await authApi.resetPassword(token, password);
            applyAuthResult(result);
            activityApi.record('frontend.auth.reset_password', {
                page: 'auth',
            });
            return result;
        },
        [applyAuthResult],
    );

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } catch {
            /* ignore */
        }
        clearLogoutTimer();
        setAccessToken(null);
        setUser(null);
        activityApi.record('frontend.auth.logout', { page: 'auth' });
    }, [clearLogoutTimer]);

    // The server closes the session too; here only the local state is cleared
    const deleteAccount = useCallback(
        async (confirmation) => {
            await authApi.deleteAccount(confirmation);
            clearLogoutTimer();
            setAccessToken(null);
            setUser(null);
        },
        [clearLogoutTimer],
    );

    // Listen for 401 events from the API client
    useEffect(() => {
        function handleUnauthorized() {
            clearLogoutTimer();
            setAccessToken(null);
            setUser(null);
        }
        window.addEventListener('auth:unauthorized', handleUnauthorized);
        return () =>
            window.removeEventListener('auth:unauthorized', handleUnauthorized);
    }, [clearLogoutTimer]);

    // Bootstrap: try silent refresh on mount (httpOnly cookie sent automatically)
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const result = await bootstrapSession();
                if (!cancelled && result) {
                    applyAuthResult(result);
                }
            } catch {
                // no valid refresh token, stay logged out
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [applyAuthResult]);

    // Clean up timer on unmount
    useEffect(() => clearLogoutTimer, [clearLogoutTimer]);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                loginWithGoogle,
                markHasPassword,
                register,
                logout,
                verifyEmail,
                resetPassword,
                deleteAccount,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
