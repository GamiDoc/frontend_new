import { api, refreshAccessToken } from './client';

export const authApi = {
    // Returns { verification_required, email } when the account must be confirmed
    // by email before logging in, else { access_token, user }.
    register: (email, password) =>
        api.post('/auth/register', { email, password }),
    login: (email, password) => api.post('/auth/login', { email, password }),
    me: () => api.get('/auth/me'),

    // Shares the client's deduplicated refresh: the refresh token rotates on every
    // call, so concurrent requests would revoke each other's cookie
    refresh: () => refreshAccessToken(),

    logout: () => api.post('/auth/logout'),

    // Sign in with Google: client id ('' when off), then the ID token Google gives
    googleConfig: () => api.get('/auth/google/config'),
    googleLogin: (credential) => api.post('/auth/google', { credential }),

    // Deletes the logged-in user's account and all its projects: confirmed with the
    // password, or with the email address for a user without one (Google only)
    deleteAccount: ({ password, email }) =>
        api.delete('/auth/me', password ? { password } : { email }),

    // Email verification and password reset (links sent by email: /?verify=… and /?reset=…)
    verifyEmail: (token) => api.post('/auth/verify-email', { token }),
    resendVerification: (email) =>
        api.post('/auth/resend-verification', { email }),
    forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
    checkResetToken: (token) =>
        api.post('/auth/reset-password/check', { token }),
    resetPassword: (token, password) =>
        api.post('/auth/reset-password', { token, password }),
};
