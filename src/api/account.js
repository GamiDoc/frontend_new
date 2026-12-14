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

    // { configured, available, model, models, last4, paused, updatedAt }
    getAIKey: () => api.get('/account/ai-key'),
    // Asks OpenRouter about the saved key:
    // { freeRequests: {used, limit, remaining} | null, creditLimit, creditRemaining, usageToday }
    getAIKeyUsage: () => api.get('/account/ai-key/usage'),
    saveAIKey: (key, model) => api.put('/account/ai-key', { key, model }),
    updateAIKey: (changes) => api.patch('/account/ai-key', changes),
    deleteAIKey: () => api.delete('/account/ai-key'),
};
