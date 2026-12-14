import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useWizard } from '../context/WizardContext';

/* Logged in: Dashboard + one account menu (Profile, Log out), so the bar keeps two
   controls. On mobile the hamburger shows every item in a list. */
function Navbar({ onLogin, onSignup }) {
    const { user, logout } = useAuth();
    const { setPage } = useWizard();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    function close() {
        setMobileOpen(false);
        setMenuOpen(false);
    }

    useEffect(() => {
        if (!menuOpen) return undefined;
        const onClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target))
                setMenuOpen(false);
        };
        const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [menuOpen]);

    function go(page) {
        setPage(page);
        close();
    }

    return (
        <header className="custom-navbar">
            <div
                className="logo"
                style={{ cursor: 'pointer' }}
                onClick={() => go('landing')}
            >
                GamiDoc
            </div>

            <button
                className="nav-hamburger"
                onClick={() => setMobileOpen((o) => !o)}
                aria-label="Toggle menu"
            >
                <span />
                <span />
                <span />
            </button>

            <div
                className={`nav-actions${mobileOpen ? ' nav-actions--open' : ''}`}
            >
                {user ? (
                    <>
                        <button
                            className="btn btn-outline"
                            onClick={() => go('dashboard')}
                        >
                            Dashboard
                        </button>
                        <div className="nav-account" ref={menuRef}>
                            <button
                                type="button"
                                className="btn btn-outline nav-account-toggle"
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                                onClick={() => setMenuOpen((o) => !o)}
                            >
                                {user.email.split('@')[0]}
                                <span aria-hidden="true" className="nav-caret">
                                    ▾
                                </span>
                            </button>
                            <div
                                className={`nav-account-menu${menuOpen ? ' nav-account-menu--open' : ''}`}
                                role="menu"
                            >
                                <p className="nav-account-email">
                                    {user.email}
                                </p>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => go('profile')}
                                >
                                    Profile
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        logout();
                                        close();
                                    }}
                                >
                                    Log Out
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <button
                            className="btn btn-outline"
                            onClick={() => {
                                onLogin();
                                close();
                            }}
                        >
                            Log In
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                onSignup();
                                close();
                            }}
                        >
                            Sign Up
                        </button>
                    </>
                )}
            </div>
        </header>
    );
}

export default Navbar;
