import { useState } from 'react';
import axios from 'axios';
import { KeyRound, X, Eye, EyeOff } from 'lucide-react';
import API_ENDPOINT from './config/config';
import OtpVerificationModal from './OtpVerificationModal';
import './OtpVerificationModal.css';

export default function ForgotPasswordModal({ open, onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [otpOpen, setOtpOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  if (!open) return null;

  const passwordRules = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    number: /\d/.test(newPassword),
    special: /[^A-Za-z0-9]/.test(newPassword),
  };

  const allPasswordRulesMet =
    passwordRules.length &&
    passwordRules.upper &&
    passwordRules.number &&
    passwordRules.special;

  const resetForm = () => {
    setEmail('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setError('');
    setOtpOpen(false);
    setUnlocked(false);
  };

  const handleClose = () => {
    if (checking) return;
    resetForm();
    onClose?.();
  };

  const handleInitiateReset = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid registered email address.');
      return;
    }

    if (!allPasswordRulesMet) {
      setError('Password must have 8+ chars, 1 uppercase, 1 number, and 1 special char.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setChecking(true);
    try {
      await axios.post(`${API_ENDPOINT}/users/check-email`, { email: cleanEmail });
      setOtpOpen(true);
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Unable to verify email address.'
      );
    } finally {
      setChecking(false);
    }
  };

  const handleOtpVerified = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const response = await axios.post(`${API_ENDPOINT}/users/reset-password`, {
      email: cleanEmail,
      newPassword,
    });

    resetForm();
    onSuccess?.(
      response?.data?.message || 'Password reset successful. Please sign in.'
    );
  };

  return (
    <>
      {!otpOpen && (
        <div className="otp-backdrop" role="dialog" aria-modal="true">
          <div className="otp-modal">
            <div className="otp-modal-top">
              <div className="otp-title-wrap">
                <KeyRound size={18} />
                <div>
                  <span className="otp-eyebrow">PARADOX / ACCOUNT RECOVERY</span>
                  <h3>RESET PASSWORD</h3>
                </div>
              </div>
              <button
                type="button"
                className="otp-close-btn"
                onClick={handleClose}
                disabled={checking}
                aria-label="Close reset password modal"
              >
                <X size={16} />
              </button>
            </div>

            <p className="otp-description">
              Enter your registered email and new password. We will send a 6-digit OTP to confirm your identity.
            </p>

            {error && <p className="otp-error-msg">{error}</p>}

            <form onSubmit={handleInitiateReset} className="otp-form" autoComplete="off">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '12px' }}>
                <input
                  type="email"
                  name="recovery_target_contact"
                  autoComplete="one-time-code"
                  readOnly={!unlocked}
                  onFocus={() => setUnlocked(true)}
                  placeholder="REGISTERED EMAIL ADDRESS"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={checking}
                  required
                  className="otp-recovery-input"
                />

                <div style={{ position: 'relative' }}>
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    name="recovery_new_secret"
                    autoComplete="new-password"
                    readOnly={!unlocked}
                    onFocus={() => setUnlocked(true)}
                    placeholder="NEW PASSWORD"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={checking}
                    required
                    className="otp-recovery-input"
                    style={{ paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label="Toggle new password visibility"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#a3a3a3',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showNewPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>

                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="recovery_confirm_secret"
                    autoComplete="new-password"
                    readOnly={!unlocked}
                    onFocus={() => setUnlocked(true)}
                    placeholder="CONFIRM NEW PASSWORD"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={checking}
                    required
                    className="otp-recovery-input"
                    style={{ paddingRight: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label="Toggle confirm password visibility"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#a3a3a3',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showConfirmPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '6px 12px',
                  padding: '10px 12px',
                  marginBottom: '18px',
                  border: '1px solid #262626',
                  background: '#121212',
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: '#666666',
                }}
              >
                <span style={{ color: passwordRules.length ? '#ffffff' : '#666666' }}>
                  {passwordRules.length ? '✓' : '•'} 8+ CHARACTERS
                </span>
                <span style={{ color: passwordRules.upper ? '#ffffff' : '#666666' }}>
                  {passwordRules.upper ? '✓' : '•'} 1 UPPERCASE
                </span>
                <span style={{ color: passwordRules.number ? '#ffffff' : '#666666' }}>
                  {passwordRules.number ? '✓' : '•'} 1 NUMBER
                </span>
                <span style={{ color: passwordRules.special ? '#ffffff' : '#666666' }}>
                  {passwordRules.special ? '✓' : '•'} 1 SPECIAL CHAR
                </span>
              </div>

              <div className="otp-actions">
                <button
                  type="button"
                  className="otp-cancel-btn"
                  onClick={handleClose}
                  disabled={checking}
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="otp-confirm-btn"
                  disabled={checking}
                >
                  {checking ? 'CHECKING...' : 'SEND OTP CODE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <OtpVerificationModal
        open={otpOpen}
        title="VERIFY PASSWORD RESET"
        actionLabel="resetting your PARADOX password"
        purpose="reset-password"
        registeredEmail={email.trim().toLowerCase()}
        onVerified={handleOtpVerified}
        onCancel={() => setOtpOpen(false)}
      />
    </>
  );
}