import { useEffect, useRef, useState } from 'react';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';

/* "Continue with Google" (Google Identity Services). Google gives an ID token, the
   server checks it and logs the user in, creating the account the first time.
   Shows nothing when the server has no Google client id or Google cannot be reached. */

let configPromise = null;
let scriptPromise = null;
// GIS has one callback per page: it calls the button mounted last.
let onCredential = null;

function googleClientId() {
    if (!configPromise) {
        configPromise = authApi
            .googleConfig()
            .then((c) => c?.client_id || '')
            .catch(() => {
                configPromise = null;
                return '';
            });
    }
    return configPromise;
}

function loadGoogleScript() {
    if (window.google?.accounts?.id) return Promise.resolve();
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client?hl=en';
            script.async = true;
            script.onload = resolve;
            script.onerror = () => {
                scriptPromise = null;
                reject(new Error('google script'));
            };
            document.head.appendChild(script);
        });
    }
    return scriptPromise;
}

function GoogleSignInButton({ onSuccess, onError, text = 'continue_with' }) {
    const { loginWithGoogle } = useAuth();
    const box = useRef(null);
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);

    // Latest props without re-rendering the Google button
    const handlers = useRef({ onSuccess, onError });
    useEffect(() => {
        handlers.current = { onSuccess, onError };
    });

    useEffect(() => {
        let cancelled = false;
        const handle = async (response) => {
            setBusy(true);
            try {
                await loginWithGoogle(response.credential);
                handlers.current.onSuccess?.();
            } catch (err) {
                setBusy(false);
                handlers.current.onError?.(err);
            }
        };
        onCredential = handle;

        (async () => {
            const clientId = await googleClientId();
            if (!clientId || cancelled) return;
            try {
                await loadGoogleScript();
            } catch {
                return;
            }
            if (cancelled || !box.current) return;
            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: (response) => onCredential?.(response),
                ux_mode: 'popup',
            });
            const width = Math.min(400, Math.max(200, box.current.offsetWidth));
            window.google.accounts.id.renderButton(box.current, {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                shape: 'pill',
                text,
                width,
                logo_alignment: 'center',
                locale: 'en',
            });
            setReady(true);
        })();

        return () => {
            cancelled = true;
            if (onCredential === handle) onCredential = null;
        };
    }, [loginWithGoogle, text]);

    return (
        <div className={`google-signin${ready ? ' is-ready' : ''}`}>
            {ready && (
                <p className="google-signin-divider">
                    <span>or</span>
                </p>
            )}
            <div ref={box} className="google-signin-button" aria-busy={busy} />
        </div>
    );
}

export default GoogleSignInButton;
