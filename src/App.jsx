import { useState, useRef } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FeatureCards from './components/FeatureCards';
import InfoSection from './components/InfoSection';
import Footer from './components/Footer';
import EvaluationSetup from './pages/EvaluationSetup';
import MethodSelection from './pages/MethodSelection';
import InstrumentSelection from './pages/InstrumentSelection';
import BrowseInstruments from './pages/BrowseInstruments';
import BrowseMethods from './pages/BrowseMethods';
import CustomConstruct from './pages/CustomConstruct';
import EvaluationReview from './pages/EvaluationReview';
import Dashboard from './pages/Dashboard';
import ProjectDetail from './pages/ProjectDetail';
import Profile from './pages/Profile';
import DesignSpark from './pages/design/DesignSpark';
import DesignSection from './pages/design/DesignSection';
import DesignDashboard from './pages/design/DesignDashboard';
import AuthModal from './components/AuthModal';
import LoginRequired from './components/LoginRequired';
import DraftResumeBanner from './components/DraftResumeBanner';
import { useWizard } from './context/WizardContext';
import { useDesign } from './context/DesignContext';
import { useAuth } from './context/AuthContext';
import AIKeyPrompt from './components/AIKeyPrompt';

function LandingPage({ onOpenLogin, onOpenSignup }) {
    const { draftAvailable, resumeDraft, discardDraft } = useWizard();
    const { designInProgress, isGuest, resumeDesign, discardDesign } =
        useDesign();

    return (
        <div className="page">
            <Navbar onLogin={onOpenLogin} onSignup={onOpenSignup} />
            <main>
                {draftAvailable && (
                    <DraftResumeBanner
                        onResume={resumeDraft}
                        onDiscard={discardDraft}
                    />
                )}
                {/* Unfinished design: guests keep it only for this browser
                    session; logged-in users also find it in the Dashboard. */}
                {designInProgress && (
                    <DraftResumeBanner
                        title="You have an unfinished design"
                        text={
                            isGuest
                                ? 'It is kept in this browser until you close it — log in to save it as a project.'
                                : 'It is saved in your projects — you can also continue it from the Dashboard.'
                        }
                        resumeLabel="Continue design"
                        onResume={resumeDesign}
                        onDiscard={discardDesign}
                    />
                )}
                <Hero />
                <FeatureCards />
                <InfoSection />
            </main>
            <Footer />
        </div>
    );
}

function ProjectDetailWrapper({ onOpenLogin, onOpenSignup }) {
    const { currentProjectId } = useWizard();
    const { user, loading } = useAuth();
    // A page left open after the session expired must not keep showing the project
    if (loading) return null;
    if (!user) {
        return (
            <LoginRequired
                message="Please log in to access this project"
                onOpenLogin={onOpenLogin}
                onOpenSignup={onOpenSignup}
            />
        );
    }
    return (
        <ProjectDetail
            projectId={currentProjectId}
            onOpenLogin={onOpenLogin}
            onOpenSignup={onOpenSignup}
        />
    );
}

// Links of the account emails: /?verify=TOKEN (confirm the address) and
// /?reset=TOKEN (choose a new password). Read once, then removed from the address bar.
function readEmailLink() {
    const params = new URLSearchParams(window.location.search);
    const verify = params.get('verify');
    const reset = params.get('reset');
    if (!verify && !reset) return null;
    params.delete('verify');
    params.delete('reset');
    const query = params.toString();
    window.history.replaceState(
        null,
        '',
        window.location.pathname +
            (query ? `?${query}` : '') +
            window.location.hash,
    );
    return verify
        ? { mode: 'verify', token: verify }
        : { mode: 'reset', token: reset };
}

let initialEmailLink;
function emailLinkOnce() {
    if (initialEmailLink === undefined) initialEmailLink = readEmailLink();
    return initialEmailLink;
}

function App() {
    const { page, setPage } = useWizard();
    const [emailLink] = useState(emailLinkOnce);
    const [authModal, setAuthModal] = useState(emailLink?.mode ?? null);
    const [currentProjectId, setCurrentProjectId] = useState(null);
    const stayOnPageRef = useRef(false);

    const openLogin = () => {
        stayOnPageRef.current = false;
        setAuthModal('login');
    };
    const openSignup = () => {
        stayOnPageRef.current = false;
        setAuthModal('register');
    };
    const openLoginStay = () => {
        stayOnPageRef.current = true;
        setAuthModal('login');
    };
    const openSignupStay = () => {
        stayOnPageRef.current = true;
        setAuthModal('register');
    };
    const closeModal = () => {
        stayOnPageRef.current = false;
        setAuthModal(null);
    };
    const loginSuccess = () => {
        const stay = stayOnPageRef.current;
        stayOnPageRef.current = false;
        setAuthModal(null);
        if (!stay) setPage('dashboard');
    };

    const navProps = { onOpenLogin: openLogin, onOpenSignup: openSignup };
    const wizardProps = {
        onOpenLogin: openLoginStay,
        onOpenSignup: openSignupStay,
    };

    return (
        <div className="page">
            <AIKeyPrompt />
            {authModal && (
                <AuthModal
                    key={authModal}
                    mode={authModal}
                    token={
                        authModal === emailLink?.mode
                            ? emailLink.token
                            : undefined
                    }
                    onClose={closeModal}
                    onSuccess={loginSuccess}
                />
            )}

            {page === 'landing' && <LandingPage {...navProps} />}
            {page === 'setup' && <EvaluationSetup {...wizardProps} />}
            {page === 'methods' && <MethodSelection {...wizardProps} />}
            {page === 'instruments' && <InstrumentSelection {...wizardProps} />}
            {page === 'browse-instruments' && (
                <BrowseInstruments {...wizardProps} />
            )}
            {page === 'browse-methods' && <BrowseMethods {...wizardProps} />}
            {page === 'custom-construct' && (
                <CustomConstruct {...wizardProps} />
            )}
            {page === 'evaluation' && <EvaluationReview {...wizardProps} />}
            {page === 'dashboard' && <Dashboard {...navProps} />}
            {page === 'profile' && <Profile {...navProps} />}
            {page === 'project-detail' && (
                <ProjectDetailWrapper {...navProps} />
            )}
            {page === 'ds-spark' && <DesignSpark {...wizardProps} />}
            {page === 'ds-section' && <DesignSection {...wizardProps} />}
            {page === 'ds-dashboard' && <DesignDashboard {...wizardProps} />}
            {/* The design pages share the footer, on every step */}
            {page?.startsWith('ds-') && <Footer />}
        </div>
    );
}

export default App;
