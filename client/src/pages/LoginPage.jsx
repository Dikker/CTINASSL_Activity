import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Mail, Lock, Eye, EyeOff, User, Phone, CheckCircle2 } from 'lucide-react';
import API_ENDPOINT from '../components/config/config';
import OtpVerificationModal from '../components/OtpVerificationModal';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import './LoginPage.css';

function ParadoxWordmark({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 600 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="PARADOX"
    >
      <path
        d="M14 112V8H66L78 20V56L66 68H27V112H14ZM27 56H60L65 51V25L60 20H27V56Z"
        fill="currentColor"
      />
      <path
        d="M96 96L134 18L172 96H157L134 47L111 96H96Z"
        fill="currentColor"
      />
      <path
        d="M192 96V18H242L254 30V54L242 66H226L255 96H238L211 66H205V96H192ZM205 55H236L241 50V34L236 29H205V55Z"
        fill="currentColor"
      />
      <path
        d="M274 96L312 18L350 96H335L312 47L289 96H274Z"
        fill="currentColor"
      />
      <path
        d="M372 96V18H418L436 36V78L418 96H372ZM385 84H413L423 74V40L413 30H385V84Z"
        fill="currentColor"
      />
      <path
        d="M475 38H495L509 52V82L495 96H475L461 82V52L475 38ZM480 49L473 56V78L480 85H490L497 78V56L490 49H480Z"
        fill="currentColor"
      />
      <path
        d="M528 18L555 55L527 96H543L563 66L583 96H599L571 55L598 18H582L563 45L544 18H528Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ParadoxBarcode({ className }) {
  const bars = [
    { x: 0, w: 6 },
    { x: 10, w: 3 },
    { x: 17, w: 8 },
    { x: 29, w: 3 },
    { x: 36, w: 5 },
    { x: 46, w: 2 },
    { x: 52, w: 7 },
    { x: 63, w: 3 },
    { x: 70, w: 10 },
    { x: 84, w: 3 },
    { x: 91, w: 5 },
    { x: 100, w: 2 },
    { x: 107, w: 6 },
    { x: 117, w: 3 },
    { x: 125, w: 9 },
    { x: 138, w: 3 },
    { x: 145, w: 7 },
    { x: 156, w: 2 },
    { x: 162, w: 5 },
  ];

  return (
    <div className={`barcode-lockup ${className || ''}`}>
      <svg
        viewBox="0 0 167 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="barcode-svg"
        aria-hidden="true"
      >
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y="0"
            width={bar.w}
            height="44"
            fill="currentColor"
          />
        ))}
      </svg>
      <div className="barcode-letters" aria-hidden="true">
        <span>P</span>
        <span>a</span>
        <span>r</span>
        <span>a</span>
        <span>d</span>
        <span>o</span>
        <span>x</span>
      </div>
    </div>
  );
}

function GmailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M20 18h-2V9.25L12 13 6 9.25V18H4V6h1.2l6.8 4.25L18.8 6H20v12z"
      />
      <path fill="#4285F4" d="M4 6h2v12H4z" />
      <path fill="#34A853" d="M18 6h2v12h-2z" />
      <path
        fill="#FBBC05"
        d="M6 9.25 4 6h1.2L12 10.25 18.8 6H20l-2 3.25-6 3.75z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"
      />
    </svg>
  );
}

function persistUserSession(user, token, { isNewAccount = false } = {}) {
  localStorage.removeItem('paradox-cart');
  localStorage.removeItem('paradox-cart:guest');
  if (token) {
    localStorage.setItem('paradox-token', token);
  }
  localStorage.setItem('paradox-user', JSON.stringify(user));

  if (user?.address) {
    localStorage.setItem('paradox-address', JSON.stringify(user.address));
  } else {
    localStorage.removeItem('paradox-address');
  }

  const scope = user?._id || user?.email?.toLowerCase()?.trim();
  if (isNewAccount && scope) {
    localStorage.setItem(`paradox-cart:${scope}`, JSON.stringify([]));
    localStorage.setItem(`paradox-orders:${scope}`, JSON.stringify([]));
  }

  window.dispatchEvent(new Event('paradox-storage-update'));
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState(
    () => location.state?.authMessage || ''
  );
  const [authSuccess, setAuthSuccess] = useState(
    () => location.state?.logoutMessage || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  useEffect(() => {
    if (location.state?.authMessage || location.state?.logoutMessage) {
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  useEffect(() => {
    if (!authSuccess || redirecting) return;

    const timer = setTimeout(() => {
      setAuthSuccess('');
    }, 3500);

    return () => clearTimeout(timer);
  }, [authSuccess, redirecting]);

  const passwordRules = {
    length: formData.password.length >= 8,
    upper: /[A-Z]/.test(formData.password),
    number: /\d/.test(formData.password),
    special: /[^A-Za-z0-9]/.test(formData.password),
  };

  const allPasswordRulesMet =
    passwordRules.length &&
    passwordRules.upper &&
    passwordRules.number &&
    passwordRules.special;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAuthError('');
    setAuthSuccess('');
    if (name === 'phone') {
      const numericValue = value.replace(/\D/g, '').slice(0, 11);
      setFormData((prev) => ({ ...prev, phone: numericValue }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const completeAuthRedirect = (user, token, message, options = {}) => {
    persistUserSession(user, token, options);
    setAuthError('');
    setAuthSuccess(message);
    setRedirecting(true);
    setTimeout(() => {
      navigate('/home', { replace: true });
    }, 1200);
  };

  const finalizeRegistration = async () => {
    setSubmitting(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      const response = await axios.post(`${API_ENDPOINT}/users/register`, {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone,
        password: formData.password,
      });

      const createdUser = response.data.user;
      const token = response.data.token;
      setOtpOpen(false);
      completeAuthRedirect(
        createdUser,
        token,
        `Account created! Welcome to PARADOX, ${createdUser.fullName}. Redirecting...`,
        { isNewAccount: true }
      );
    } catch (err) {
      setOtpOpen(false);
      setAuthError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to create account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!formData.email.trim() || !formData.password.trim()) {
      setAuthError('Please fill in all required fields.');
      return;
    }

    if (isSignUp) {
      if (!formData.fullName.trim()) {
        setAuthError('Full name is required.');
        return;
      }

      if (!/^09\d{9}$/.test(formData.phone)) {
        setAuthError('Phone number must be 11 digits starting with 09.');
        return;
      }

      if (!allPasswordRulesMet) {
        setAuthError('Password must meet all security requirements.');
        return;
      }

      setOtpOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API_ENDPOINT}/users/login`, {
        email: formData.email.trim(),
        password: formData.password,
      });

      const loggedInUser = response.data.user;
      const token = response.data.token;
      completeAuthRedirect(
        loggedInUser,
        token,
        `Login successful! Welcome back, ${loggedInUser.fullName}. Redirecting...`
      );
    } catch (err) {
      setAuthError(
        err?.response?.data?.message ||
          err?.message ||
          'Invalid email or password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocialAuth = (provider) => {
    setAuthError(
      `${provider} OAuth is not configured yet. Please sign in with your registered email and password.`
    );
  };

  return (
    <div className="login-page">
      <div className="login-left-panel">
        <ParadoxBarcode className="barcode-top-left" />

        <img
          src="/images/emblem-r.png"
          alt=""
          aria-hidden="true"
          className="emblem-watermark-left"
        />

        <div className="crosshairs-bottom-left" aria-hidden="true">
          <span>+</span>
          <span>+</span>
          <div className="bottom-left-line" />
        </div>
      </div>

      <img
        src="/images/shirt-front.png"
        alt="Paradox Oversized Tee"
        className="foreground-shirt"
      />

      <div className="login-right-panel">
        <svg
          className="hud-line-top"
          viewBox="0 0 360 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 158L108 68H268L348 2"
            stroke="#1A1A1A"
            strokeWidth="2"
          />
        </svg>

        <div className="crosshairs-top-right" aria-hidden="true">
          <span>+</span>
          <span>+</span>
        </div>

        <svg
          className="star-watermark star-mid"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <path d="M50 0 C52 38, 62 48, 100 50 C62 52, 52 62, 50 100 C48 62, 38 52, 0 50 C38 48, 48 38, 50 0 Z" />
        </svg>
        <svg
          className="star-watermark star-top-right"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <path d="M50 0 C52 38, 62 48, 100 50 C62 52, 52 62, 50 100 C48 62, 38 52, 0 50 C38 48, 48 38, 50 0 Z" />
        </svg>

        <svg
          className="hud-line-bottom"
          viewBox="0 0 260 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M258 4L145 118V255L52 358"
            stroke="#E1E1E1"
            strokeWidth="12"
            strokeLinecap="square"
          />
        </svg>

        <ParadoxBarcode className="barcode-bottom-right" />

        <div className={`login-form-wrapper ${isSignUp ? 'is-signup' : ''}`}>
          <ParadoxWordmark className="brand-wordmark" />

          <form className="login-form" onSubmit={handleSubmit} autoComplete="off">
            {isSignUp && (
              <div className="signup-fields-grid">
                <div className="input-group">
                  <label className="input-label">
                    <span className="label-slash" />
                    FULL NAME
                  </label>
                  <div className="input-box">
                    <User size={17} className="input-icon" />
                    <input
                      type="text"
                      name="fullName"
                      placeholder="Enter your full name"
                      value={formData.fullName}
                      onChange={handleChange}
                      autoComplete="one-time-code"
                      disabled={redirecting}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">
                    <span className="label-slash" />
                    PHONE NUMBER
                  </label>
                  <div className="input-box">
                    <Phone size={17} className="input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      inputMode="numeric"
                      pattern="[0-9]{11}"
                      maxLength={11}
                      placeholder="09XXXXXXXXX"
                      value={formData.phone}
                      onChange={handleChange}
                      autoComplete="one-time-code"
                      disabled={redirecting}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">
                <span className="label-slash" />
                EMAIL
              </label>
              <div className="input-box">
                <Mail size={17} className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="one-time-code"
                  disabled={redirecting}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">
                <span className="label-slash" />
                PASSWORD
              </label>
              <div className="input-box">
                <Lock size={17} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  disabled={redirecting}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                </button>
              </div>
              {!isSignUp && (
                <div className="forgot-password-row">
                  <button
                    type="button"
                    className="forgot-password-link"
                    disabled={submitting || redirecting}
                    onClick={() => {
                      setAuthError('');
                      setAuthSuccess('');
                      setForgotOpen(true);
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </div>

            {isSignUp && (
              <div className="signup-policy-grid">
                <span className={passwordRules.length ? 'met' : ''}>
                  {passwordRules.length ? '✓' : '•'} 8+ CHARACTERS
                </span>
                <span className={passwordRules.upper ? 'met' : ''}>
                  {passwordRules.upper ? '✓' : '•'} 1 UPPERCASE
                </span>
                <span className={passwordRules.number ? 'met' : ''}>
                  {passwordRules.number ? '✓' : '•'} 1 NUMBER
                </span>
                <span className={passwordRules.special ? 'met' : ''}>
                  {passwordRules.special ? '✓' : '•'} 1 SPECIAL CHAR
                </span>
              </div>
            )}

            {authError && <p className="login-error-msg">{authError}</p>}

            {authSuccess && (
              <div className="login-success-msg" role="status">
                <CheckCircle2 size={16} />
                <span>{authSuccess}</span>
              </div>
            )}

            <div className="button-stack">
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting || redirecting}
              >
                {redirecting
                  ? 'Redirecting...'
                  : submitting
                    ? 'Please wait...'
                    : isSignUp
                      ? 'Verify & Create Account'
                      : 'Login'}
              </button>

              {isSignUp && (
                <>
                  <div className="divider-or">
                    <span className="divider-line" />
                    <span className="divider-text">SIGN UP WITH</span>
                    <span className="divider-line" />
                  </div>

                  <div className="social-auth-row">
                    <button
                      type="button"
                      className="btn-social"
                      disabled={redirecting}
                      onClick={() => handleSocialAuth('Gmail')}
                    >
                      <GmailIcon />
                      <span>Gmail</span>
                    </button>
                    <button
                      type="button"
                      className="btn-social"
                      disabled={redirecting}
                      onClick={() => handleSocialAuth('Facebook')}
                    >
                      <FacebookIcon />
                      <span>Facebook</span>
                    </button>
                  </div>
                </>
              )}

              <div className="divider-or">
                <span className="divider-line" />
                <span className="divider-text">OR</span>
                <span className="divider-line" />
              </div>

              <button
                type="button"
                className="btn-secondary"
                disabled={redirecting}
                onClick={() => {
                  setIsSignUp((prev) => !prev);
                  setAuthError('');
                  setAuthSuccess('');
                  setFormData({ fullName: '', email: '', phone: '', password: '' });
                }}
              >
                {isSignUp ? 'Back to Login' : 'Sign Up'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <OtpVerificationModal
        open={otpOpen}
        title="VERIFY NEW ACCOUNT"
        actionLabel="completing your PARADOX member registration"
        purpose="register"
        registeredEmail={formData.email}
        onVerified={finalizeRegistration}
        onCancel={() => setOtpOpen(false)}
      />

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        onSuccess={(msg) => {
          setForgotOpen(false);
          setAuthError('');
          setAuthSuccess(msg);
        }}
      />
    </div>
  );
}