import { api } from './client';

/* The logged-in user's account: password and own OpenRouter key.
   The key is sent only when it is saved; the server never sends it back
   (only its last 4 characters). */
export const accountApi = {
    changePassword: (currentPassword, newPassword) =>
        api.post('/auth/me/password', {
            current_password: currentPassword,
            new_password: newPassword,
        }),

    // Logs out every other session; this one stays (its token is renewed on
    // the next request).
    endOtherSessions: () => api.post('/auth/me/sessions/end-others', {}),

    // { configured, available, model, models, last4, paused, updatedAt }
    getAIKey: () => api.get('/account/ai-key'),
    // Asks OpenRouter about the saved key:
    // { freeRequests: {used, limit, remaining} | null, creditLimit, creditRemaining, usageToday }
    getAIKeyUsage: () => api.get('/account/ai-key/usage'),
    // The same for the GamiDoc key shared by the users without their own key
    getSharedAIKeyUsage: () => api.get('/account/ai-key/shared-usage'),
    saveAIKey: (key, model) => api.put('/account/ai-key', { key, model }),
    updateAIKey: (changes) => api.patch('/account/ai-key', changes),
    deleteAIKey: () => api.delete('/account/ai-key'),
};
