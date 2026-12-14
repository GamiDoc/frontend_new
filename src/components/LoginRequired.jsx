import Navbar from './Navbar';
import Footer from './Footer';

// Shown in place of a page that needs an account. The message fills the space
// between navbar and footer, so the footer always sits at the bottom.
function LoginRequired({ message, onOpenLogin, onOpenSignup }) {
    return (
        <div className="login-required-page">
            <Navbar onLogin={onOpenLogin} onSignup={onOpenSignup} />
            <div className="dashboard-unauthenticated">
                <h2>{message}</h2>
                <button className="btn btn-primary" onClick={onOpenLogin}>
                    Log In
                </button>
            </div>
            <Footer />
        </div>
    );
}

export default LoginRequired;
