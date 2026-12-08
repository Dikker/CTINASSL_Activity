import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ShieldCheck, Mail, RefreshCw, X } from 'lucide-react';
import API_ENDPOINT from './config/config';
import './OtpVerificationModal.css';

function maskEmail(email) {
  if (!email || !email.includes('@')) return '';
  const [user, domain] = email.split('@');
  const visible = user.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(user.length - 2, 2))}@${domain}`;
}

function OtpVerificationDialog({
  title,
  actionLabel,
  purpose,
  registeredEmail,
  onVerified,
  onCancel,
}) {
  const cleanEmail = registeredEmail?.trim() || '';

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [sending, setSending] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const inputRefs = useRef([]);
  const inFlightRef = useRef(false);

  const sendOtpRequest = useCallback(() => {
    return axios.post(
      `${API_ENDPOINT}/otp/send`,
      {
        email: cleanEmail,
        purpose,
      },
      { timeout: 15000 }
    );
  }, [cleanEmail, purpose]);

  const dispatchCode = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setSending(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const response = await sendOtpRequest();

      setStatusMessage(
        response?.data?.message || `OTP sent to ${maskEmail(cleanEmail)}`
      );
      setCooldown(60);
      setDigits(['', '', '', '', '', '']);
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          (err?.code === 'ECONNABORTED'
            ? 'Request timed out. Check your server or SMTP settings.'
            : err?.message) ||
          'Failed to send verification code.'
      );
    } finally {
      inFlightRef.current = false;
      setSending(false);
    }
  }, [cleanEmail, sendOtpRequest]);

  useEffect(() => {
    let active = true;
    inFlightRef.current = true;

    sendOtpRequest()
      .then((response) => {
        if (!active) return;
        setStatusMessage(
          response?.data?.message || `OTP sent to ${maskEmail(cleanEmail)}`
        );
        setCooldown(60);
        setDigits(['', '', '', '', '', '']);
        setTimeout(() => {
          inputRefs.current[0]?.focus();
        }, 50);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          err?.response?.data?.message ||
            (err?.code === 'ECONNABORTED'
              ? 'Request timed out. Check your server or SMTP settings.'
              : err?.message) ||
            'Failed to send verification code.'
        );
      })
      .finally(() => {
        inFlightRef.current = false;
        if (active) {
          setSending(false);
        }
      });

    return () => {
      active = false;
    };
  }, [cleanEmail, sendOtpRequest]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index, value) => {
    const clean = value.replace(/\D/g, '');
    setErrorMessage('');

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const updated = ['', '', '', '', '', ''];
      pasted.forEach((char, idx) => {
        updated[idx] = char;
      });
      setDigits(updated);
      const nextFocus = Math.min(pasted.length, 5);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = clean;
    setDigits(updated);

    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    const code = digits.join('');

    if (code.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit code.');
      return;
    }

    setVerifying(true);
    setErrorMessage('');

    try {
      await axios.post(
        `${API_ENDPOINT}/otp/verify`,
        {
          email: cleanEmail,
          purpose,
          code,
        },
        { timeout: 15000 }
      );

      await onVerified?.();
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.message ||
          'Invalid or expired verification code.'
      );
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="otp-backdrop" role="dialog" aria-modal="true">
      <div className="otp-modal">
        <div className="otp-modal-top">
          <div className="otp-title-wrap">
            <ShieldCheck size={18} />
            <div>
              <span className="otp-eyebrow">PARADOX / 2-STEP SECURITY</span>
              <h3>{title}</h3>
            </div>
          </div>
          <button
            type="button"
            className="otp-close-btn"
            onClick={onCancel}
            disabled={verifying}
            aria-label="Close verification modal"
          >
            <X size={16} />
          </button>
        </div>

        <p className="otp-description">
          Enter the 6-digit one-time password sent to your registered email before{' '}
          <strong>{actionLabel}</strong>.
        </p>

        {cleanEmail && (
          <div className="otp-channel-switch">
            <div className="otp-channel-btn active" style={{ width: '100%', cursor: 'default' }}>
              <Mail size={14} />
              <span>EMAIL ({maskEmail(cleanEmail)})</span>
            </div>
          </div>
        )}

        {statusMessage && <p className="otp-status-msg">{statusMessage}</p>}
        {errorMessage && <p className="otp-error-msg">{errorMessage}</p>}

        <form onSubmit={handleVerifySubmit} className="otp-form">
          <div className="otp-digit-grid">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={sending || verifying}
                className="otp-digit-input"
                aria-label={`OTP digit ${index + 1}`}
              />
            ))}
          </div>

          <div className="otp-resend-row">
            <button
              type="button"
              className="otp-resend-btn"
              onClick={dispatchCode}
              disabled={sending || verifying || cooldown > 0}
            >
              <RefreshCw size={13} />
              <span>
                {sending
                  ? 'SENDING CODE...'
                  : cooldown > 0
                    ? `RESEND CODE IN ${cooldown}S`
                    : 'RESEND OTP CODE'}
              </span>
            </button>
          </div>

          <div className="otp-actions">
            <button
              type="button"
              className="otp-cancel-btn"
              onClick={onCancel}
              disabled={verifying}
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="otp-confirm-btn"
              disabled={sending || verifying || digits.join('').length !== 6}
            >
              {verifying ? 'VERIFYING...' : 'VERIFY & PROCEED'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OtpVerificationModal({
  open,
  title = 'VERIFY IDENTITY',
  actionLabel = 'completing this action',
  purpose = 'verification',
  registeredEmail = '',
  onVerified,
  onCancel,
}) {
  if (!open) return null;

  return (
    <OtpVerificationDialog
      title={title}
      actionLabel={actionLabel}
      purpose={purpose}
      registeredEmail={registeredEmail}
      onVerified={onVerified}
      onCancel={onCancel}
    />
  );
}