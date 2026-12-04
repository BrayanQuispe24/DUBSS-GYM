// src/features/auth/components/ForgotPasswordForm.tsx
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import {
  FaEnvelope,
  FaLock,
  FaSpinner,
  FaArrowLeft,
  FaCircleExclamation,
  FaClock,
  FaRotateRight,
  FaShieldHalved,
  FaCheck,
  FaCircleInfo,
  FaKey,
} from 'react-icons/fa6';
import {
  useForgotPassword,
  useVerifyPasswordResetCode,
  useResetPassword,
} from '../hooks/useAuth';

const emailSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
});

const passwordSchema = z
  .object({
    password: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres'),
    password_confirmation: z.string().min(6, 'Confirma tu nueva contraseña'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirmation'],
  });

type EmailFormInputs = z.infer<typeof emailSchema>;
type PasswordFormInputs = z.infer<typeof passwordSchema>;

type RecoveryStep = 'email' | 'code' | 'reset';

const RESEND_COOLDOWN_SECONDS = 60;

const formatTimer = (totalSeconds: number): string => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const extractServerError = (error: unknown, fallback: string): string | null => {
  if (!error) return null;
  const data = (
    error as {
      response?: {
        data?: {
          message?: string;
          errors?: Record<string, string[]>;
        };
      };
    }
  )?.response?.data;

  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && data.errors[firstKey]?.[0]) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
};

const ForgotPasswordForm: React.FC = () => {
  const [step, setStep] = useState<RecoveryStep>('email');
  const [targetEmail, setTargetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpCode, setOtpCode] = useState('');
  const [otpCodeError, setOtpCodeError] = useState<string | null>(null);

  const {
    mutate: requestCode,
    isPending: isSendingCode,
    error: sendError,
    reset: resetSendMutation,
  } = useForgotPassword();

  const {
    mutate: verifyCode,
    isPending: isVerifyingCode,
    error: verifyError,
    reset: resetVerifyMutation,
  } = useVerifyPasswordResetCode();

  const {
    mutate: submitNewPassword,
    isPending: isResettingPassword,
    error: resetError,
    reset: resetPasswordMutation,
  } = useResetPassword();

  const emailForm = useForm<EmailFormInputs>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  const passwordForm = useForm<PasswordFormInputs>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', password_confirmation: '' },
  });

  useEffect(() => {
    if (step !== 'code') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step]);

  const handleRequestCode = (data: EmailFormInputs) => {
    const normalizedEmail = data.email.trim().toLowerCase();
    requestCode(
      { email: normalizedEmail },
      {
        onSuccess: (res) => {
          setTargetEmail(res.email || normalizedEmail);
          setSecondsLeft((res.expires_in_minutes || 15) * 60);
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
          setOtpCode('');
          setOtpCodeError(null);
          resetVerifyMutation();
          setStep('code');
        },
      },
    );
  };

  const handleResendCode = () => {
    if (resendCooldown > 0 || isSendingCode || !targetEmail) return;
    requestCode(
      { email: targetEmail },
      {
        onSuccess: (res) => {
          setSecondsLeft((res.expires_in_minutes || 15) * 60);
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
          setOtpCode('');
          setOtpCodeError(null);
          resetVerifyMutation();
        },
      },
    );
  };

  const handleOtpCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtpCode(sanitized);
    if (otpCodeError) setOtpCodeError(null);
    if (verifyError) resetVerifyMutation();
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = otpCode.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleaned)) {
      setOtpCodeError('Ingresa los 6 dígitos numéricos enviados a tu correo');
      return;
    }
    setOtpCodeError(null);
    verifyCode(
      { email: targetEmail, code: cleaned },
      {
        onSuccess: (res) => {
          setResetToken(res.reset_token);
          passwordForm.reset({ password: '', password_confirmation: '' });
          resetPasswordMutation();
          setStep('reset');
        },
      },
    );
  };

  const handleResetPassword = (data: PasswordFormInputs) => {
    submitNewPassword({
      email: targetEmail,
      reset_token: resetToken,
      password: data.password,
      password_confirmation: data.password_confirmation,
    });
  };

  const handleChangeEmail = () => {
    setStep('email');
    setResetToken('');
    resetSendMutation();
    resetVerifyMutation();
    resetPasswordMutation();
  };

  const isCodeExpired = secondsLeft === 0;
  const activeError =
    step === 'email'
      ? extractServerError(sendError, 'No se pudo enviar el código de recuperación.')
      : step === 'code'
        ? extractServerError(verifyError || sendError, 'El código ingresado no es válido.')
        : extractServerError(resetError, 'No se pudo actualizar la contraseña.');

  const stepIndex = step === 'email' ? 1 : step === 'code' ? 2 : 3;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Stepper */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
        {[
          { num: 1, label: 'Correo' },
          { num: 2, label: 'Código' },
          { num: 3, label: 'Nueva clave' },
        ].map((item) => {
          const isCompleted = stepIndex > item.num;
          const isActive = stepIndex === item.num;
          return (
            <div
              key={item.num}
              style={{
                padding: '0.45rem 0.5rem',
                borderRadius: '4px',
                border: isActive
                  ? '1px solid rgba(248, 113, 113, 0.65)'
                  : isCompleted
                    ? '1px solid rgba(16, 185, 129, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.1)',
                backgroundColor: isActive
                  ? 'rgba(153, 0, 0, 0.22)'
                  : isCompleted
                    ? 'rgba(16, 185, 129, 0.12)'
                    : 'rgba(255, 255, 255, 0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: isActive ? '#FCA5A5' : isCompleted ? '#6EE7B7' : '#94A3B8',
              }}
            >
              {isCompleted ? <FaCheck size={11} /> : <span>{item.num}.</span>}
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* Policy Notice */}
      <div
        style={{
          padding: '0.65rem 0.85rem',
          borderRadius: '4px',
          backgroundColor: 'rgba(59, 130, 246, 0.12)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          color: '#BFDBFE',
          fontSize: '0.78rem',
          lineHeight: 1.45,
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.5rem',
        }}
      >
        <FaCircleInfo style={{ marginTop: '2px', flexShrink: 0, color: '#60A5FA' }} />
        <span>
          Disponible exclusivamente para cuentas de <strong>Cliente</strong>. Si eres personal
          administrativo (Administrador, Recepcionista o Instructor), solicita el restablecimiento a
          un <strong>Administrador</strong> desde la plataforma.
        </span>
      </div>

      {activeError && (
        <div
          style={{
            padding: '0.75rem 0.9rem',
            borderRadius: '4px',
            backgroundColor: 'rgba(153, 0, 0, 0.18)',
            border: '1px solid rgba(239, 68, 68, 0.45)',
            color: '#FCA5A5',
            fontSize: '0.82rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            lineHeight: 1.45,
          }}
        >
          <FaCircleExclamation style={{ marginTop: '2px', flexShrink: 0 }} />
          <span>{activeError}</span>
        </div>
      )}

      {/* PASO 1: Correo electrónico */}
      {step === 'email' && (
        <form
          onSubmit={emailForm.handleSubmit(handleRequestCode)}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label
              htmlFor="recovery-email"
              style={{
                display: 'block',
                fontWeight: 600,
                fontSize: '0.82rem',
                color: '#E2E8F0',
                marginBottom: '0.35rem',
              }}
            >
              Correo electrónico registrado
            </label>
            <div style={{ position: 'relative' }}>
              <FaEnvelope
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  fontSize: '0.9rem',
                }}
              />
              <input
                id="recovery-email"
                type="email"
                placeholder="ejemplo@uagrm.edu.bo"
                className="auth-dark-input"
                {...emailForm.register('email')}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem 0.65rem 2.25rem',
                  borderRadius: '6px',
                  border: emailForm.formState.errors.email
                    ? '1px solid #EF4444'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            {emailForm.formState.errors.email && (
              <span style={{ color: '#F87171', fontSize: '0.76rem', marginTop: '0.25rem', display: 'block' }}>
                {emailForm.formState.errors.email.message}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSendingCode}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #990000 0%, #7A0000 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: isSendingCode ? 'not-allowed' : 'pointer',
              opacity: isSendingCode ? 0.7 : 1,
              boxShadow: '0 6px 18px rgba(153, 0, 0, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {isSendingCode ? (
              <>
                <FaSpinner className="animate-spin" /> Enviando código...
              </>
            ) : (
              <>
                <FaEnvelope /> Enviar código al correo
              </>
            )}
          </button>
        </form>
      )}

      {/* PASO 2: Código OTP de 6 dígitos */}
      {step === 'code' && (
        <form
          onSubmit={handleVerifyCode}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#CBD5E1', lineHeight: 1.5 }}>
            Enviamos un código de recuperación de <strong>6 dígitos</strong> a{' '}
            <strong style={{ color: '#FCA5A5' }}>{targetEmail}</strong>. Ingrésalo para habilitar el
            cambio de contraseña.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.55rem 0.8rem',
              borderRadius: '4px',
              backgroundColor: isCodeExpired
                ? 'rgba(239, 68, 68, 0.16)'
                : 'rgba(59, 130, 246, 0.12)',
              border: isCodeExpired
                ? '1px solid rgba(239, 68, 68, 0.45)'
                : '1px solid rgba(59, 130, 246, 0.35)',
              fontSize: '0.8rem',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: isCodeExpired ? '#FCA5A5' : '#93C5FD',
                fontWeight: 600,
              }}
            >
              <FaClock />
              {isCodeExpired ? 'El código ha expirado' : 'Tiempo de validez restante'}
            </span>
            <strong
              style={{
                fontFamily: 'monospace',
                fontSize: '0.95rem',
                color: isCodeExpired ? '#F87171' : '#FFFFFF',
              }}
            >
              {formatTimer(secondsLeft)}
            </strong>
          </div>

          <div>
            <label
              htmlFor="recovery-otp-code"
              style={{
                display: 'block',
                fontWeight: 700,
                fontSize: '0.76rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#94A3B8',
                marginBottom: '0.35rem',
              }}
            >
              Código de recuperación (6 dígitos)
            </label>
            <input
              id="recovery-otp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className="auth-dark-input"
              value={otpCode}
              onChange={handleOtpCodeChange}
              style={{
                width: '100%',
                padding: '0.7rem 1rem',
                borderRadius: '6px',
                border: otpCodeError
                  ? '1px solid #EF4444'
                  : '1px solid rgba(255, 255, 255, 0.18)',
                fontSize: '1.45rem',
                fontWeight: 800,
                letterSpacing: '0.55rem',
                textAlign: 'center',
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {otpCodeError && (
              <span style={{ color: '#F87171', fontSize: '0.76rem', marginTop: '0.25rem', display: 'block' }}>
                {otpCodeError}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isVerifyingCode || isCodeExpired}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #990000 0%, #7A0000 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: isVerifyingCode || isCodeExpired ? 'not-allowed' : 'pointer',
              opacity: isVerifyingCode || isCodeExpired ? 0.65 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {isVerifyingCode ? (
              <>
                <FaSpinner className="animate-spin" /> Validando código...
              </>
            ) : (
              <>
                <FaShieldHalved /> Verificar código y continuar
              </>
            )}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '0.45rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.78rem',
              color: '#94A3B8',
            }}
          >
            <button
              type="button"
              onClick={handleChangeEmail}
              style={{
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                padding: 0,
                fontSize: '0.78rem',
              }}
            >
              Cambiar correo
            </button>
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resendCooldown > 0 || isSendingCode}
              style={{
                background: 'none',
                border: 'none',
                color: resendCooldown > 0 ? '#64748B' : '#F87171',
                fontWeight: 700,
                cursor: resendCooldown > 0 || isSendingCode ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: 0,
              }}
            >
              <FaRotateRight className={isSendingCode ? 'animate-spin' : ''} />
              {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar código'}
            </button>
          </div>
        </form>
      )}

      {/* PASO 3: Nueva contraseña (habilitado únicamente tras verificar el código) */}
      {step === 'reset' && (
        <form
          onSubmit={passwordForm.handleSubmit(handleResetPassword)}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div
            style={{
              padding: '0.6rem 0.8rem',
              borderRadius: '4px',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#A7F3D0',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <FaCheck />
            <span>
              Código verificado para <strong>{targetEmail}</strong>. Ingresa tu nueva contraseña.
            </span>
          </div>

          <div>
            <label
              htmlFor="new-password"
              style={{
                display: 'block',
                fontWeight: 600,
                fontSize: '0.82rem',
                color: '#E2E8F0',
                marginBottom: '0.35rem',
              }}
            >
              Nueva contraseña
            </label>
            <div style={{ position: 'relative' }}>
              <FaLock
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  fontSize: '0.9rem',
                }}
              />
              <input
                id="new-password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                className="auth-dark-input"
                {...passwordForm.register('password')}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem 0.65rem 2.25rem',
                  borderRadius: '6px',
                  border: passwordForm.formState.errors.password
                    ? '1px solid #EF4444'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            {passwordForm.formState.errors.password && (
              <span style={{ color: '#F87171', fontSize: '0.76rem', marginTop: '0.25rem', display: 'block' }}>
                {passwordForm.formState.errors.password.message}
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="confirm-new-password"
              style={{
                display: 'block',
                fontWeight: 600,
                fontSize: '0.82rem',
                color: '#E2E8F0',
                marginBottom: '0.35rem',
              }}
            >
              Confirmar nueva contraseña
            </label>
            <div style={{ position: 'relative' }}>
              <FaKey
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94A3B8',
                  fontSize: '0.9rem',
                }}
              />
              <input
                id="confirm-new-password"
                type="password"
                placeholder="Repite tu nueva contraseña"
                className="auth-dark-input"
                {...passwordForm.register('password_confirmation')}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.75rem 0.65rem 2.25rem',
                  borderRadius: '6px',
                  border: passwordForm.formState.errors.password_confirmation
                    ? '1px solid #EF4444'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                  fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            {passwordForm.formState.errors.password_confirmation && (
              <span style={{ color: '#F87171', fontSize: '0.76rem', marginTop: '0.25rem', display: 'block' }}>
                {passwordForm.formState.errors.password_confirmation.message}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isResettingPassword}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #990000 0%, #7A0000 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: isResettingPassword ? 'not-allowed' : 'pointer',
              opacity: isResettingPassword ? 0.7 : 1,
              boxShadow: '0 6px 18px rgba(153, 0, 0, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {isResettingPassword ? (
              <>
                <FaSpinner className="animate-spin" /> Actualizando contraseña...
              </>
            ) : (
              <>
                <FaLock /> Guardar nueva contraseña
              </>
            )}
          </button>
        </form>
      )}

      {/* Volver al Login */}
      <div style={{ textAlign: 'center', paddingTop: '0.25rem' }}>
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: '#94A3B8',
            fontSize: '0.84rem',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <FaArrowLeft size={12} /> Volver al inicio de sesión
        </Link>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;

