// src/features/auth/components/VerifyEmailOtpModal.tsx
import React, { useEffect, useState } from 'react';
import {
  FaEnvelopeCircleCheck,
  FaClock,
  FaSpinner,
  FaRotateRight,
  FaCircleExclamation,
  FaXmark,
  FaShieldHalved,
} from 'react-icons/fa6';
import { useResendEmailOtp, useVerifyEmailOtp } from '../hooks/useAuth';

interface VerifyEmailOtpModalProps {
  isOpen: boolean;
  email: string;
  expiresInMinutes?: number;
  onClose: () => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

const formatTimer = (totalSeconds: number): string => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const VerifyEmailOtpModal: React.FC<VerifyEmailOtpModalProps> = ({
  isOpen,
  email,
  expiresInMinutes = 15,
  onClose,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(expiresInMinutes * 60);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);

  const {
    mutate: verifyOtp,
    isPending: isVerifying,
    error: verifyError,
    reset: resetVerifyMutation,
  } = useVerifyEmailOtp();

  const {
    mutate: resendOtp,
    isPending: isResending,
  } = useResendEmailOtp();

  useEffect(() => {
    if (!isOpen) return;
    setSecondsLeft(expiresInMinutes * 60);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setCode('');
    setCodeError(null);
    resetVerifyMutation();
  }, [isOpen, email, expiresInMinutes, resetVerifyMutation]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const isExpired = secondsLeft === 0;

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(sanitized);
    if (codeError) setCodeError(null);
    if (verifyError) resetVerifyMutation();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleaned)) {
      setCodeError('Ingresa los 6 dígitos numéricos enviados a tu correo');
      return;
    }
    setCodeError(null);
    verifyOtp({ email, code: cleaned });
  };

  const handleResend = () => {
    if (resendCooldown > 0 || isResending) return;
    resendOtp(email, {
      onSuccess: (res) => {
        setSecondsLeft((res.expires_in_minutes || 15) * 60);
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setCode('');
        setCodeError(null);
        resetVerifyMutation();
      },
    });
  };

  const serverError = verifyError
    ? (
        verifyError as {
          response?: {
            data?: { message?: string; errors?: { code?: string[]; email?: string[] } };
          };
        }
      )?.response?.data?.errors?.code?.[0] ||
      (
        verifyError as {
          response?: {
            data?: { message?: string; errors?: { code?: string[]; email?: string[] } };
          };
        }
      )?.response?.data?.message ||
      'No se pudo verificar el código.'
    : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(8, 12, 22, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-otp-title"
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#131620',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: '10px',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.55)',
          overflow: 'hidden',
          color: '#E2E8F0',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.15rem 1.35rem',
            background: 'linear-gradient(135deg, rgba(0, 59, 112, 0.35) 0%, rgba(153, 0, 0, 0.25) 100%)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <FaEnvelopeCircleCheck style={{ color: '#F87171', fontSize: '1.25rem' }} />
            <div>
              <h3 id="verify-otp-title" style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                Verifica tu Correo Electrónico
              </h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8' }}>
                Paso obligatorio para activar tu acceso
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            style={{
              background: 'none',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: '0.25rem',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FaXmark size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleFormSubmit} style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#CBD5E1', lineHeight: 1.5 }}>
            Enviamos un código de verificación de <strong>6 dígitos</strong> a:
            <br />
            <span style={{ color: '#FCA5A5', fontWeight: 700 }}>{email}</span>
          </p>

          {/* Timer Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.6rem 0.85rem',
              borderRadius: '6px',
              backgroundColor: isExpired ? 'rgba(239, 68, 68, 0.16)' : 'rgba(59, 130, 246, 0.12)',
              border: isExpired
                ? '1px solid rgba(239, 68, 68, 0.45)'
                : '1px solid rgba(59, 130, 246, 0.35)',
              fontSize: '0.8rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: isExpired ? '#FCA5A5' : '#93C5FD', fontWeight: 600 }}>
              <FaClock />
              {isExpired ? 'El código ha expirado' : 'Tiempo restante de validez'}
            </span>
            <strong
              style={{
                fontFamily: 'monospace',
                fontSize: '0.95rem',
                color: isExpired ? '#F87171' : '#FFFFFF',
              }}
            >
              {formatTimer(secondsLeft)}
            </strong>
          </div>

          {serverError && (
            <div
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: '6px',
                backgroundColor: 'rgba(153, 0, 0, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                color: '#FCA5A5',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <FaCircleExclamation style={{ flexShrink: 0 }} />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="otp-code-input"
              style={{
                display: 'block',
                fontWeight: 700,
                fontSize: '0.78rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#94A3B8',
                marginBottom: '0.35rem',
              }}
            >
              Código de Verificación (6 dígitos)
            </label>
            <input
              id="otp-code-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className="auth-dark-input"
              value={code}
              onChange={handleCodeChange}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '6px',
                border: codeError ? '1px solid #EF4444' : '1px solid rgba(255, 255, 255, 0.18)',
                fontSize: '1.5rem',
                fontWeight: 800,
                letterSpacing: '0.55rem',
                textAlign: 'center',
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {codeError && (
              <span style={{ color: '#F87171', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                {codeError}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isVerifying || isExpired}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #990000 0%, #7A0000 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: isVerifying || isExpired ? 'not-allowed' : 'pointer',
              opacity: isVerifying || isExpired ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {isVerifying ? (
              <>
                <FaSpinner className="animate-spin" /> Verificando código...
              </>
            ) : (
              <>
                <FaShieldHalved /> Verificar y Acceder
              </>
            )}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '0.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.78rem',
              color: '#94A3B8',
            }}
          >
            <span>¿No recibiste el correo?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isResending}
              style={{
                background: 'none',
                border: 'none',
                color: resendCooldown > 0 ? '#64748B' : '#F87171',
                fontWeight: 700,
                cursor: resendCooldown > 0 || isResending ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: 0,
              }}
            >
              <FaRotateRight className={isResending ? 'animate-spin' : ''} />
              {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar código'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VerifyEmailOtpModal;

