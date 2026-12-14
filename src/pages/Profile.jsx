import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LoginRequired from '../components/LoginRequired';
import DeleteAccountDialog from '../components/DeleteAccountDialog';
import { PasswordRules } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';
import { useWizard } from '../context/WizardContext';
import { clearAIKeyReturn, readAIKeyReturn } from '../utils/aiKeyGate';
import { accountApi } from '../api/account';
import { projectApi } from '../api/project';
import { passwordIsValid } from '../utils/passwordRules';

const NETWORK_ERROR =
    'Unable to connect to the server. Please check your connection and try again.';

// Page sections, in order: they also make the side navigation.
const SECTIONS = [
    { id: 'profile-account', label: 'Account' },
    { id: 'profile-security', label: 'Security' },
    { id: 'profile-ai-key', label: 'AI key' },
    { id: 'profile-danger', label: 'Delete account' },
];

function formatDate(value) {
    if (!value) return '';
    // Same format as the rest of the app (e.g. "Nov 15, 2026")
    return new Date(value).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function errorText(err, fallback) {
    if (err?.code === 'NETWORK_ERROR') return NETWORK_ERROR;
    return err?.message || fallback;
}

/* ── Section frame ────────────────────────────────────────────────────── */
function Section({ id, title, description, danger = false, children }) {
    return (
        <section
            id={id}
            className={`profile-card${danger ? ' profile-card--danger' : ''}`}
            aria-labelledby={`${id}-title`}
        >
            <header className="profile-card-header">
                <h2 id={`${id}-title`}>{title}</h2>
                {description && <p className="profile-muted">{description}</p>}
            </header>
            {children}
        </section>
    );
}

/* ── Account ──────────────────────────────────────────────────────────── */
function AccountSection({ user, projectCount, onOpenDashboard }) {
    return (
        <Section id="profile-account" title="Account">
            <dl className="profile-facts">
                <div>
                    <dt>Email</dt>
                    <dd>{user.email}</dd>
                </div>
                {user.created_at && (
                    <div>
                        <dt>Member since</dt>
                        <dd>{formatDate(user.created_at)}</dd>
                    </div>
                )}
                <div>
                    <dt>Projects</dt>
                    <dd>
                        {projectCount === null ? '…' : projectCount}{' '}
                        <button
                            type="button"
                            className="profile-link"
                            onClick={onOpenDashboard}
                        >
                            Open dashboard
                        </button>
                    </dd>
                </div>
            </dl>
        </Section>
    );
}

/* ── Password ─────────────────────────────────────────────────────────── */
function PasswordSection() {
    // Users who sign in only with Google have no password: they can set one.
    const { user, markHasPassword } = useAuth();
    const hasPassword = user?.has_password !== false;
    const [open, setOpen] = useState(false);
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [done, setDone] = useState(false);

    function close() {
        setOpen(false);
        setCurrent('');
        setNext('');
        setError(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (hasPassword && !current)
            return setError('Enter your current password.');
        if (!passwordIsValid(next))
            return setError(
                'The new password does not follow the rules below.',
            );
        if (next === current)
            return setError(
                'The new password must be different from the current one.',
            );
        setBusy(true);
        setError(null);
        try {
            await accountApi.changePassword(hasPassword ? current : '', next);
            markHasPassword();
            close();
            setDone(true);
        } catch (err) {
            setError(
                err.code === 'WRONG_PASSWORD'
                    ? 'The current password is not correct.'
                    : errorText(err, 'The password could not be changed.'),
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="profile-part">
            <h3>Password</h3>
            {!open ? (
                <>
                    {done && (
                        <p className="profile-success" role="status">
                            Password saved. Every other device where you were
                            logged in has been logged out.
                        </p>
                    )}
                    {!hasPassword && !done && (
                        <p className="profile-hint">
                            You sign in with Google. Set a password to log in
                            with your email too.
                        </p>
                    )}
                    <div className="profile-actions">
                        <button
                            type="button"
                            className="btn btn-outline-dark"
                            onClick={() => {
                                setDone(false);
                                setOpen(true);
                            }}
                        >
                            {hasPassword ? 'Change password' : 'Set a password'}
                        </button>
                    </div>
                </>
            ) : (
                <form
                    className="profile-form"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    {hasPassword && (
                        <label className="profile-label">
                            Current password
                            <input
                                type="password"
                                className="project-type-input"
                                value={current}
                                autoComplete="current-password"
                                autoFocus
                                onChange={(e) => {
                                    setCurrent(e.target.value);
                                    setError(null);
                                }}
                                disabled={busy}
                            />
                        </label>
                    )}
                    <label className="profile-label">
                        New password
                        <input
                            type="password"
                            className="project-type-input"
                            value={next}
                            autoComplete="new-password"
                            autoFocus={!hasPassword}
                            aria-describedby="profile-password-rules"
                            onChange={(e) => {
                                setNext(e.target.value);
                                setError(null);
                            }}
                            disabled={busy}
                        />
                        <PasswordRules
                            password={next}
                            id="profile-password-rules"
                        />
                    </label>
                    {error && (
                        <p className="profile-error" role="alert">
                            {error}
                        </p>
                    )}
                    <div className="profile-actions">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={busy}
                        >
                            {busy ? 'Saving…' : 'Save new password'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline-dark"
                            onClick={close}
                            disabled={busy}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}

/* ── Other sessions ───────────────────────────────────────────────────── */
function SessionsPart() {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [done, setDone] = useState(false);

    async function endOthers() {
        setBusy(true);
        setError(null);
        try {
            await accountApi.endOtherSessions();
            setConfirming(false);
            setDone(true);
        } catch (err) {
            setError(
                errorText(err, 'The other devices could not be logged out.'),
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="profile-part">
            <h3>Other devices</h3>
            <p className="profile-muted">
                Log out of GamiDoc on every other browser and device. You stay
                logged in here. Do it if you used a shared computer or think
                someone else knows your password.
            </p>
            {done && (
                <p className="profile-success" role="status">
                    All other devices have been logged out.
                </p>
            )}
            {error && (
                <p className="profile-error" role="alert">
                    {error}
                </p>
            )}
            <div className="profile-actions">
                {confirming ? (
                    <span className="profile-confirm">
                        <span>Log out everywhere else?</span>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={endOthers}
                            disabled={busy}
                        >
                            {busy ? 'Logging out…' : 'Yes, log them out'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline-dark"
                            onClick={() => setConfirming(false)}
                            disabled={busy}
                        >
                            Cancel
                        </button>
                    </span>
                ) : (
                    <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={() => {
                            setDone(false);
                            setConfirming(true);
                        }}
                    >
                        Log out other devices
                    </button>
                )}
            </div>
        </div>
    );
}

function SecuritySection() {
    return (
        <Section id="profile-security" title="Security">
            <PasswordSection />
            <SessionsPart />
        </Section>
    );
}

/* ── Own OpenRouter key: usage reported by OpenRouter ─────────────────── */
function usageError(err) {
    return err.code === 'INVALID_KEY'
        ? 'OpenRouter refuses this key now: replace it or remove it.'
        : errorText(err, 'The usage could not be loaded.');
}

// fetchUsage: the user's own key (default) or the GamiDoc key shared by everyone.
function KeyUsage({
    fetchUsage = accountApi.getAIKeyUsage,
    title = 'Today on OpenRouter',
    showCredit = true,
}) {
    const [usage, setUsage] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(() => {
        setLoading(true);
        setError(null);
        return fetchUsage()
            .then(setUsage)
            .catch((err) => setError(usageError(err)))
            .finally(() => setLoading(false));
    }, [fetchUsage]);

    useEffect(() => {
        let cancelled = false;
        fetchUsage()
            .then((u) => !cancelled && setUsage(u))
            .catch((err) => !cancelled && setError(usageError(err)))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [fetchUsage]);

    const free = usage?.freeRequests;
    const percent =
        free && free.limit > 0
            ? Math.min(100, Math.round((free.used / free.limit) * 100))
            : 0;

    return (
        <div className="profile-usage" aria-live="polite">
            <div className="profile-usage-head">
                <span className="profile-usage-title">{title}</span>
                <button
                    type="button"
                    className="profile-link"
                    onClick={load}
                    disabled={loading}
                >
                    {loading ? 'Checking…' : 'Refresh'}
                </button>
            </div>
            {error ? (
                <p className="profile-error">{error}</p>
            ) : loading && !usage ? (
                <p className="profile-muted profile-small">Checking the key…</p>
            ) : free ? (
                <>
                    <div
                        className="profile-meter"
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={free.limit}
                        aria-valuenow={free.used}
                        aria-label="Free-model requests used today"
                    >
                        <span
                            className={
                                percent >= 90
                                    ? 'profile-meter-fill profile-meter-fill--high'
                                    : 'profile-meter-fill'
                            }
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                    <p className="profile-small">
                        <strong>{free.used}</strong> of {free.limit} free-model
                        requests used · {free.remaining} left · resets at
                        midnight UTC
                    </p>
                    {showCredit &&
                        usage.creditLimit !== null &&
                        usage.creditRemaining !== null && (
                            <p className="profile-small">
                                Credit limit of this key: $
                                {usage.creditRemaining.toFixed(2)} left of $
                                {usage.creditLimit.toFixed(2)}
                            </p>
                        )}
                </>
            ) : (
                <p className="profile-muted profile-small">
                    The key works. OpenRouter did not report its daily requests.
                </p>
            )}
        </div>
    );
}

/* ── Own OpenRouter key ───────────────────────────────────────────────── */
function KeyHelp() {
    return (
        <details className="profile-details">
            <summary>How your key is used</summary>
            <ul>
                <li>
                    Without a key, GamiDoc uses its own OpenRouter key, shared
                    by everyone and limited to a number of AI requests a day.
                </li>
                <li>
                    With your key, the AI of your projects (Spark drafts,
                    rewrites and chat, documents, evaluation) counts on your own
                    daily limit: 50 free-model requests a day, 1000 once you
                    have bought at least 10 credits on OpenRouter.
                </li>
                <li>
                    The key is checked with OpenRouter, then stored encrypted.
                    It is never shown again: only its last 4 characters.
                </li>
                <li>
                    Pause it to go back to the GamiDoc key for a while; remove
                    it to delete it from GamiDoc. Free models may keep the texts
                    they receive.
                </li>
            </ul>
        </details>
    );
}

/* Came here from the "use your own AI key" popup: a way back to that page. */
function AIKeyReturn({ ready, paused, returnPage, onReturn }) {
    return (
        <div
            className={`profile-return${ready ? ' profile-return--ready' : ''}`}
        >
            <p>
                {ready
                    ? 'Your key is ready: the AI will use it from now on.'
                    : paused
                      ? 'Resume your key here, then go back to where you were.'
                      : 'Add your key here, then go back to where you were.'}
            </p>
            <button
                type="button"
                className={ready ? 'btn btn-primary' : 'btn btn-outline-dark'}
                onClick={() => onReturn(returnPage)}
            >
                {ready ? 'Back to where you were' : 'Go back without it'}
            </button>
        </div>
    );
}

function AIKeySection() {
    const { setPage } = useWizard();
    const [returnPage] = useState(readAIKeyReturn);
    const [status, setStatus] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [editing, setEditing] = useState(false);
    const [key, setKey] = useState('');
    const [model, setModel] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [confirmRemove, setConfirmRemove] = useState(false);

    useEffect(() => {
        let cancelled = false;
        accountApi
            .getAIKey()
            .then((s) => {
                if (cancelled) return;
                setStatus(s);
                setModel(s.model || s.models?.[0] || '');
            })
            .catch(() => !cancelled && setLoadError(true));
        return () => {
            cancelled = true;
        };
    }, []);

    // From the popup: show the key section, with the key form open if there is no key
    const cameFromPopup = Boolean(returnPage);
    const loaded = Boolean(status);
    useEffect(() => {
        if (!cameFromPopup || !loaded) return;
        document
            .getElementById('profile-ai-key')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [cameFromPopup, loaded]);

    function goBack(page) {
        clearAIKeyReturn();
        setPage(page);
    }

    function apply(next) {
        setStatus(next);
        setModel(next.model || next.models?.[0] || '');
        setError(null);
    }

    async function run(action, fallbackMessage) {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch (err) {
            setError(errorText(err, fallbackMessage));
        } finally {
            setBusy(false);
        }
    }

    function save(e) {
        e.preventDefault();
        if (!key.trim()) return setError('Paste your OpenRouter key.');
        run(async () => {
            apply(await accountApi.saveAIKey(key.trim(), model));
            setKey(''); // the key is not kept in the page
            setEditing(false);
        }, 'The key could not be saved.');
    }

    const setPaused = (paused) =>
        run(
            async () => apply(await accountApi.updateAIKey({ paused })),
            'The key could not be updated.',
        );

    const changeModel = (value) => {
        setModel(value);
        run(
            async () => apply(await accountApi.updateAIKey({ model: value })),
            'The model could not be changed.',
        );
    };

    const remove = () =>
        run(async () => {
            await accountApi.deleteAIKey();
            setConfirmRemove(false);
            apply({ ...status, configured: false, paused: false, last4: '' });
        }, 'The key could not be removed.');

    const description =
        'Optional: use your own OpenRouter key, so the AI of your projects counts on your daily limit instead of the one shared by everyone.';

    if (loadError || !status || !status.available) {
        return (
            <Section
                id="profile-ai-key"
                title="AI key"
                description={description}
            >
                {loadError ? (
                    <p className="profile-error">
                        The key settings could not be loaded. Reload the page to
                        try again.
                    </p>
                ) : !status ? (
                    <p className="profile-muted">Loading…</p>
                ) : (
                    <p className="profile-muted">
                        Personal keys are not enabled on this server yet.
                        GamiDoc uses its own key.
                    </p>
                )}
            </Section>
        );
    }

    const models = status.models || [];
    // One model: shown as text. More: the user chooses (the server keeps the list).
    const modelField =
        models.length > 1 ? (
            <label className="profile-label">
                Model
                <select
                    className="project-type-input"
                    value={model}
                    disabled={busy}
                    onChange={(e) =>
                        status.configured && !editing
                            ? changeModel(e.target.value)
                            : setModel(e.target.value)
                    }
                >
                    {models.map((m) => (
                        <option key={m} value={m}>
                            {m}
                        </option>
                    ))}
                </select>
            </label>
        ) : (
            <p className="profile-small profile-model">
                Model: <code>{model}</code>
            </p>
        );

    const keyForm = (
        <form className="profile-form" onSubmit={save} noValidate>
            <label className="profile-label">
                {status.configured ? 'New OpenRouter key' : 'OpenRouter key'}
                <input
                    type="password"
                    className="project-type-input"
                    value={key}
                    placeholder="sk-or-v1-…"
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus={editing}
                    onChange={(e) => {
                        setKey(e.target.value);
                        setError(null);
                    }}
                    disabled={busy}
                />
                <span className="profile-hint">
                    Create one on{' '}
                    <a
                        href="https://openrouter.ai/settings/keys"
                        target="_blank"
                        rel="noreferrer"
                    >
                        openrouter.ai/settings/keys
                    </a>{' '}
                    and paste it here.
                </span>
            </label>
            {!status.configured && modelField}
            <div className="profile-actions">
                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={busy}
                >
                    {busy ? 'Checking with OpenRouter…' : 'Save key'}
                </button>
                {editing && (
                    <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={() => {
                            setEditing(false);
                            setKey('');
                            setError(null);
                        }}
                        disabled={busy}
                    >
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );

    const state = status.unreadable
        ? {
              badge: 'Enter it again',
              tone: 'warn',
              text: 'The saved key can no longer be read, so GamiDoc is using its own key. Replace it to use yours again.',
          }
        : status.paused
          ? {
                badge: 'Paused',
                tone: 'warn',
                text: 'GamiDoc is using its own key. Resume to use yours again.',
            }
          : {
                badge: 'In use',
                tone: 'ok',
                text: 'The AI of your projects uses this key.',
            };

    return (
        <Section id="profile-ai-key" title="AI key" description={description}>
            {returnPage && (
                <AIKeyReturn
                    ready={
                        status.configured &&
                        !status.paused &&
                        !status.unreadable &&
                        !editing
                    }
                    paused={status.paused && !status.unreadable}
                    returnPage={returnPage}
                    onReturn={goBack}
                />
            )}
            {status.configured && (
                <div className="profile-key">
                    <div className="profile-key-row">
                        <span className="profile-key-mask">
                            sk-or-…{status.last4}
                        </span>
                        <span
                            className={`profile-badge profile-badge--${state.tone}`}
                        >
                            {state.badge}
                        </span>
                    </div>
                    <p className="profile-muted profile-small">
                        {state.text}
                        {status.updatedAt &&
                            ` Saved on ${formatDate(status.updatedAt)}.`}
                    </p>
                    {!editing && modelField}
                    {!status.unreadable && !editing && <KeyUsage />}
                </div>
            )}

            {!editing &&
                (!status.configured || status.paused || status.unreadable) && (
                    <div className="profile-key">
                        <KeyUsage
                            fetchUsage={accountApi.getSharedAIKeyUsage}
                            title="GamiDoc shared key (in use for you): today"
                            showCredit={false}
                        />
                    </div>
                )}

            {(!status.configured || editing) && keyForm}

            {status.configured && !editing && (
                <div className="profile-actions">
                    {!status.unreadable && (
                        <button
                            type="button"
                            className="btn btn-outline-dark"
                            onClick={() => setPaused(!status.paused)}
                            disabled={busy}
                        >
                            {status.paused ? 'Resume' : 'Pause'}
                        </button>
                    )}
                    <button
                        type="button"
                        className="btn btn-outline-dark"
                        onClick={() => {
                            setConfirmRemove(false);
                            setEditing(true);
                        }}
                        disabled={busy}
                    >
                        Replace key
                    </button>
                    {confirmRemove ? (
                        <span className="profile-confirm">
                            <span>Remove the key from GamiDoc?</span>
                            <button
                                type="button"
                                className="profile-danger-btn"
                                onClick={remove}
                                disabled={busy}
                            >
                                Yes, remove it
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline-dark"
                                onClick={() => setConfirmRemove(false)}
                                disabled={busy}
                            >
                                Keep it
                            </button>
                        </span>
                    ) : (
                        <button
                            type="button"
                            className="profile-danger-btn"
                            onClick={() => setConfirmRemove(true)}
                            disabled={busy}
                        >
                            Remove
                        </button>
                    )}
                </div>
            )}

            {error && (
                <p className="profile-error" role="alert">
                    {error}
                </p>
            )}
            <KeyHelp />
        </Section>
    );
}

/* ── Side navigation: highlights the section on screen ────────────────── */
function ProfileNav() {
    const [active, setActive] = useState(SECTIONS[0].id);

    useEffect(() => {
        const elements = SECTIONS.map((s) =>
            document.getElementById(s.id),
        ).filter(Boolean);
        if (!elements.length || !('IntersectionObserver' in window)) return;
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort(
                        (a, b) =>
                            a.boundingClientRect.top - b.boundingClientRect.top,
                    );
                if (visible[0]) setActive(visible[0].target.id);
            },
            { rootMargin: '-20% 0px -60% 0px' },
        );
        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return (
        <nav className="profile-nav" aria-label="Profile sections">
            {SECTIONS.map((s) => (
                <button
                    key={s.id}
                    type="button"
                    className={
                        active === s.id
                            ? 'profile-nav-item profile-nav-item--active'
                            : 'profile-nav-item'
                    }
                    aria-current={active === s.id ? 'true' : undefined}
                    onClick={() => {
                        setActive(s.id);
                        document.getElementById(s.id)?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                        });
                    }}
                >
                    {s.label}
                </button>
            ))}
        </nav>
    );
}

/* ── Page ─────────────────────────────────────────────────────────────── */
function Profile({ onOpenLogin, onOpenSignup }) {
    const { user, loading } = useAuth();
    const { setPage } = useWizard();
    const [deleting, setDeleting] = useState(false);
    const [projectCount, setProjectCount] = useState(null);

    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        projectApi
            .list()
            .then(
                (d) => !cancelled && setProjectCount((d.projects || []).length),
            )
            .catch(() => !cancelled && setProjectCount('—'));
        return () => {
            cancelled = true;
        };
    }, [user]);

    if (loading) return null;
    if (!user) {
        return (
            <LoginRequired
                message="Please log in to see your profile"
                onOpenLogin={onOpenLogin}
                onOpenSignup={onOpenSignup}
            />
        );
    }

    const initial = (user.email || '?').charAt(0).toUpperCase();

    return (
        <div className="login-required-page">
            <Navbar onLogin={onOpenLogin} onSignup={onOpenSignup} />
            <main className="profile-main">
                <div className="profile-layout">
                    <header className="profile-header">
                        <span className="profile-avatar" aria-hidden="true">
                            {initial}
                        </span>
                        <div className="profile-header-text">
                            <h1 className="profile-title">Your profile</h1>
                            <p className="profile-muted">{user.email}</p>
                        </div>
                    </header>

                    <ProfileNav />

                    <div className="profile-sections">
                        <AccountSection
                            user={user}
                            projectCount={projectCount}
                            onOpenDashboard={() => setPage('dashboard')}
                        />
                        <SecuritySection />
                        <AIKeySection />
                        <Section
                            id="profile-danger"
                            title="Delete account"
                            description="Deletes your account and everything in it: projects, designs, UX evaluations, PDF documents and your AI key. It cannot be undone."
                            danger
                        >
                            <div className="profile-actions">
                                <button
                                    type="button"
                                    className="profile-danger-btn"
                                    onClick={() => setDeleting(true)}
                                >
                                    Delete account…
                                </button>
                            </div>
                        </Section>
                    </div>
                </div>
            </main>
            <Footer />

            {deleting && (
                <DeleteAccountDialog
                    onCancel={() => setDeleting(false)}
                    onDeleted={() => {
                        setDeleting(false);
                        setPage('landing');
                    }}
                />
            )}
        </div>
    );
}

export default Profile;
