/* Before an AI feature starts, a logged-in user who is on the shared GamiDoc key is
   advised to add their own (AIKeyPrompt shows the popup). Callers do:

       if (!(await confirmAIKey())) return;   // false: the user went to add their key

   The page to go back to after adding the key is kept in sessionStorage. */

const RETURN_KEY = 'gamidoc.aiKeyReturn';

// Set by the mounted AIKeyPrompt: (resolve) => void
let handler = null;

export function setAIKeyPromptHandler(next) {
    handler = next;
    return () => {
        if (handler === next) handler = null;
    };
}

export function confirmAIKey() {
    if (!handler) return Promise.resolve(true);
    return new Promise((resolve) => handler(resolve));
}

export function saveAIKeyReturn(page) {
    try {
        sessionStorage.setItem(RETURN_KEY, page);
    } catch {
        /* storage unavailable: no way back, the user navigates by hand */
    }
}

export function readAIKeyReturn() {
    try {
        return sessionStorage.getItem(RETURN_KEY);
    } catch {
        return null;
    }
}

export function clearAIKeyReturn() {
    try {
        sessionStorage.removeItem(RETURN_KEY);
    } catch {
        /* ignore */
    }
}
