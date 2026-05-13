import React, { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import './Auth.css';

/** Maps Firebase Auth error codes to clear fix steps (see Firebase Console). */
function formatFirebaseAuthError(err) {
  const code = err?.code;
  if (code === 'auth/configuration-not-found') {
    const pid = process.env.REACT_APP_FIREBASE_PROJECT_ID;
    const pidHint = pid
      ? `Your app reads project ID "${pid}" from .env — in Firebase/Google Cloud pick this exact project at the top.`
      : 'Set REACT_APP_FIREBASE_PROJECT_ID in client/.env to match your Firebase web app.';
    return (
      'Firebase Authentication is not initialized for this project (or Identity Toolkit API is off). '
      + 'Steps: (1) Firebase Console → Build → Authentication → Get started once. '
      + '(2) Sign-in method → enable Google → enable Phone → Save each. '
      + '(3) Google Cloud Console (same project) → APIs → enable "Identity Toolkit API". '
      + 'Wait 2–5 minutes, hard refresh, try again. '
      + pidHint
    );
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method is disabled. In Firebase → Authentication → Sign-in method, enable Google and Phone.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This site domain is not allowed. Firebase → Authentication → Settings → Authorized domains → add localhost (and 127.0.0.1 if you use it).';
  }
  if (code === 'auth/popup-blocked-by-browser' || code === 'auth/popup-closed-by-user') {
    return 'Pop-up was blocked or closed. Allow pop-ups for this site and try Google again.';
  }
  if (code === 'auth/invalid-app-credential' || code === 'auth/missing-app-credential') {
    return 'Phone sign-in setup issue: enable Phone provider in Firebase, check authorized domains, and use a real device number in E.164 format (+country…).';
  }
  return err?.message || 'Sign-in failed';
}

const loginModes = {
  patient: {
    title: 'Welcome back',
    subtitle: 'Sign in to continue your care journey.',
    demo: 'Register a patient account, then sign in here.',
    next: '/dashboard',
  },
  doctor: {
    title: 'Doctor workspace',
    subtitle: 'View your schedule, slots, and patient appointments.',
    demo: 'Demo Doctor: priya@medibook.com / doctor123',
    next: '/doctor',
  },
  admin: {
    title: 'Clinic command center',
    subtitle: 'Manage doctors, patients, and live appointment activity.',
    demo: 'Demo Admin: admin@clinic.com / admin123',
    next: '/admin',
  },
};

export default function Login() {
  const { login, loginWithGoogle, sendPhoneOtp, loginWithPhoneOtp, hasValidFirebaseConfig } = useAuth();
  const navigate = useNavigate();
  const { role = 'patient' } = useParams();
  const mode = useMemo(() => loginModes[role], [role]);
  const [form, setForm] = useState({ email: '', password: '' });
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (!mode) return <Navigate to="/login/patient" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password, role);
      navigate(loginModes[user.role]?.next || '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const user = await loginWithGoogle(role);
      navigate(loginModes[user.role]?.next || '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const result = await sendPhoneOtp(phone);
      setConfirmationResult(result);
      setSuccess('OTP sent successfully');
    } catch (err) {
      setError(err.response?.data?.message || formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const user = await loginWithPhoneOtp(confirmationResult, otp, role, phoneName);
      navigate(loginModes[user.role]?.next || '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-hero">
          <div className="hero-icon"><Icon name="heart" size={32} /></div>
          <h1>MediBook</h1>
          <p>Premium appointment software for clinics that want every patient touchpoint to feel clear, fast, and reassuring.</p>
          <div className="hero-features">
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Patient appointment booking</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Doctor schedule access</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Admin management tools</div>
          </div>
          <div className="auth-preview">
            <div className="auth-preview-line">
              <span>Next appointment</span>
              <strong>10:30 AM</strong>
            </div>
            <div className="auth-preview-line">
              <span>Care team</span>
              <strong>Online</strong>
            </div>
          </div>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <Link to="/" className="auth-back-link">
            <span className="auth-back-icon">&larr;</span>
            <span>Back to Home</span>
          </Link>
          <div key={role} className="auth-role-content">
            <div className="auth-card-header">
              <h2>{mode.title}</h2>
              <p>{mode.subtitle}</p>
            </div>

            <div className="role-tabs" aria-label="Choose login type">
              {Object.keys(loginModes).map(loginRole => (
                <Link
                  key={loginRole}
                  to={`/login/${loginRole}`}
                  className={`role-tab ${role === loginRole ? 'active' : ''}`}
                >
                  {loginRole}
                </Link>
              ))}
            </div>

            <div className="demo-creds">
              {mode.demo}
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Email address</label>
                <input className="form-control" type="email" placeholder="you@example.com"
                  value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input className="form-control" type="password" placeholder="Password"
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
              </div>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Signing in...' : `Sign in as ${role}`}
              </button>
            </form>

            <div style={{ margin: '12px 0', textAlign: 'center', color: '#64748b' }}>or</div>

            {role !== 'patient' && (
              <div className="alert alert-success" style={{ marginBottom: '12px', textAlign: 'left' }}>
                Doctor and Admin accounts sign in with <strong>email and password</strong> only.
                Switch to the <strong>patient</strong> tab for Google or phone OTP (patients).
              </div>
            )}

            {role === 'patient' && !hasValidFirebaseConfig && (
              <div className="alert alert-error">
                Firebase login is disabled. Add REACT_APP_FIREBASE_* variables to <code>client/.env</code> using your
                Firebase web app config, save the file, then stop and restart <code>npm start</code>.
              </div>
            )}

            {role === 'patient' && hasValidFirebaseConfig && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  style={{ width: '100%', marginBottom: '14px' }}
                  onClick={handleGoogleLogin}
                  disabled={loading}
                >
                  Continue with Google
                </button>

                <div id="recaptcha-container" />

                <div className="form-group">
                  <label>Phone number (international)</label>
                  <input
                    className="form-control"
                    type="tel"
                    placeholder="+918123456789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Name (optional, first OTP sign-in)</label>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="Your name"
                    value={phoneName}
                    onChange={(e) => setPhoneName(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-lg"
                  style={{ width: '100%', marginBottom: '10px' }}
                  onClick={handleSendOtp}
                  disabled={loading || !phone}
                >
                  Send OTP
                </button>

                {confirmationResult && (
                  <>
                    <div className="form-group">
                      <label>Enter OTP</label>
                      <input
                        className="form-control"
                        type="text"
                        placeholder="123456"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      style={{ width: '100%' }}
                      onClick={handleVerifyOtp}
                      disabled={loading || !otp}
                    >
                      Verify OTP and Login
                    </button>
                  </>
                )}
              </>
            )}

            <p className={`auth-footer ${role !== 'patient' ? 'auth-footer-empty' : ''}`}>
              {role === 'patient' && <>Don't have an account? <Link to="/register">Create one</Link></>}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
