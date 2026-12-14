import { useEffect, useRef, useState } from 'react';
import { accountApi } from '../api/account';
import { useAuth } from '../context/AuthContext';
import { useWizard } from '../context/WizardContext';
import { saveAIKeyReturn, setAIKeyPromptHandler } from '../utils/aiKeyGate';

/* Popup shown when a logged-in user starts an AI feature while on the shared GamiDoc
   key (no key of their own, or theirs paused or unreadable): add your key (goes to the
   AI key section of the profile, with a way back here) or continue with the shared key.
   "Continue" is remembered until the browser tab is closed. Guests, and servers without
   personal keys, never see it. */

const SKIP_KEY = 'gamidoc.aiKeyPrompt.skip';

function skipped() {
    try {
        return sessionStorage.getItem(SKIP_KEY) === '1';
    } catch {
        return false;
    }
}

function usingSharedKey(status) {
    return (
        status?.available &&
        (!status.configured || status.paused || status.unreadable)
    );
}

function AIKeyPrompt() {
    const { user } = useAuth();
    const { page, setPage } = useWizard();
    const [open, setOpen] = useState(null); // { reason, resolve }
    const latest = useRef({ user, page, setPage });
    useEffect(() => {
        latest.current = { user, page, setPage };
    });

    useEffect(
        () =>
            setAIKeyPromptHandler(async (resolve) => {
                if (!latest.current.user || skipped()) return resolve(true);
                let status;
                try {
                    status = await accountApi.getAIKey();
                } catch {
                    return resolve(true); // never block the AI on this check
                }
                if (!usingSharedKey(status)) return resolve(true);
                const reason = status.unreadable
                    ? 'unreadable'
                    : status.paused
                      ? 'paused'
                      : 'missing';
                setOpen({ reason, resolve });
            }),
        [],
    );

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') continueShared();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    if (!open) return null;

    function continueShared() {
        try {
            sessionStorage.setItem(SKIP_KEY, '1');
        } catch {
            /* ignore */
        }
        open.resolve(true);
        setOpen(null);
    }

    function addKey() {
        saveAIKeyReturn(latest.current.page);
        open.resolve(false);
        setOpen(null);
        latest.current.setPage('profile');
    }

    const text = {
        missing:
            'This AI feature will use the GamiDoc key, shared by everyone with a small daily limit. With your own free OpenRouter key the AI counts on your own limit.',
        paused: 'Your OpenRouter key is paused, so this AI feature will use the GamiDoc key, shared by everyone with a small daily limit.',
        unreadable:
            'Your saved OpenRouter key can no longer be read, so this AI feature will use the GamiDoc key, shared by everyone with a small daily limit. Enter your key again to use it.',
    }[open.reason];

    return (
        <div className="confirm-overlay" onClick={continueShared}>
            <div
                className="confirm-dialog ai-key-prompt"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ai-key-prompt-title"
                aria-describedby="ai-key-prompt-text"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 id="ai-key-prompt-title">
                    {open.reason === 'paused'
                        ? 'Turn your AI key back on?'
                        : 'Use your own AI key?'}
                </h2>
                <p id="ai-key-prompt-text">{text}</p>
                <p className="ai-key-prompt-hint">
                    {open.reason === 'paused'
                        ? 'After turning it back on you can come back here.'
                        : 'After saving the key you can come back here.'}
                </p>
                <div className="confirm-dialog-actions">
                    <button
                        type="button"
                        className="confirm-dialog-cancel"
                        onClick={continueShared}
                    >
                        Continue without
                    </button>
                    <button
                        type="button"
                        className="confirm-dialog-save"
                        onClick={addKey}
                        autoFocus
                    >
                        {open.reason === 'paused'
                            ? 'Go to my AI key'
                            : 'Add my key'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AIKeyPrompt;
