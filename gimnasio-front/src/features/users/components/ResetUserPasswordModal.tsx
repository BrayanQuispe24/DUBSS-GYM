// src/features/users/components/ResetUserPasswordModal.tsx
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FaKey, FaXmark, FaSpinner, FaFloppyDisk, FaShieldHalved } from 'react-icons/fa6';
import type { AuthUser } from '@/store/authStore';

const adminResetSchema = z
  .object({
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
    password_confirmation: z.string().min(6, 'Confirma la nueva contraseña'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirmation'],
  });

type AdminResetFormInputs = z.infer<typeof adminResetSchema>;

interface ResetUserPasswordModalProps {
  user: AuthUser | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (password: string, passwordConfirmation: string) => void;
}

const ResetUserPasswordModal: React.FC<ResetUserPasswordModalProps> = ({
  user,
  isPending,
  onClose,
  onConfirm,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminResetFormInputs>({
    resolver: zodResolver(adminResetSchema),
    defaultValues: { password: '', password_confirmation: '' },
  });

  useEffect(() => {
    if (user) {
      reset({ password: '', password_confirmation: '' });
    }
  }, [user, reset]);

  if (!user) return null;

  const onSubmit = (data: AdminResetFormInputs) => {
    onConfirm(data.password, data.password_confirmation);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-reset-password-title"
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '4px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '0.85rem 1.15rem',
            borderBottom: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-surface-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FaKey style={{ color: 'var(--color-primary-text)' }} />
            <h3
              id="admin-reset-password-title"
              style={{
                margin: 0,
                fontSize: '0.85rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--color-text-primary)',
              }}
            >
              Restablecer Contraseña
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-muted)',
              padding: '0.2rem',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FaXmark size={16} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)} style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: '4px',
              backgroundColor: 'var(--color-surface-muted)',
              border: '1px solid var(--color-border)',
              fontSize: '0.8rem',
              color: 'var(--color-text-secondary)',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>{user.name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {user.email} • Rol: <strong style={{ textTransform: 'capitalize' }}>{user.rol}</strong>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.45rem',
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              lineHeight: 1.45,
            }}
          >
            <FaShieldHalved style={{ marginTop: '2px', flexShrink: 0, color: 'var(--color-primary-text)' }} />
            <span>
              Al guardar, las sesiones activas de este usuario se cerrarán automáticamente y el
              cambio quedará registrado en la bitácora de auditoría.
            </span>
          </div>

          <div>
            <label
              htmlFor="admin-new-password"
              style={{
                display: 'block',
                fontSize: '0.6875rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-text-muted)',
                marginBottom: '0.3rem',
              }}
            >
              Nueva Contraseña <span style={{ color: 'var(--color-danger-text)' }}>*</span>
            </label>
            <input
              id="admin-new-password"
              type="password"
              placeholder="Mínimo 6 caracteres"
              {...register('password')}
              style={{
                width: '100%',
                padding: '0.5rem 0.65rem',
                borderRadius: '4px',
                border: errors.password
                  ? '1px solid #DC2626'
                  : '1px solid var(--color-border-strong)',
                fontSize: '0.82rem',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text-primary)',
                boxSizing: 'border-box',
              }}
            />
            {errors.password && (
              <span style={{ color: 'var(--color-danger-text)', fontSize: '0.72rem' }}>
                {errors.password.message}
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-confirm-password"
              style={{
                display: 'block',
                fontSize: '0.6875rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-text-muted)',
                marginBottom: '0.3rem',
              }}
            >
              Confirmar Contraseña <span style={{ color: 'var(--color-danger-text)' }}>*</span>
            </label>
            <input
              id="admin-confirm-password"
              type="password"
              placeholder="Repite la nueva contraseña"
              {...register('password_confirmation')}
              style={{
                width: '100%',
                padding: '0.5rem 0.65rem',
                borderRadius: '4px',
                border: errors.password_confirmation
                  ? '1px solid #DC2626'
                  : '1px solid var(--color-border-strong)',
                fontSize: '0.82rem',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text-primary)',
                boxSizing: 'border-box',
              }}
            />
            {errors.password_confirmation && (
              <span style={{ color: 'var(--color-danger-text)', fontSize: '0.72rem' }}>
                {errors.password_confirmation.message}
              </span>
            )}
          </div>

          {/* Actions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '4px',
                border: '1px solid var(--color-border-strong)',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '4px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: isPending ? 'not-allowed' : 'pointer',
                opacity: isPending ? 0.65 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              {isPending ? (
                <>
                  <FaSpinner className="animate-spin" size={12} /> Guardando...
                </>
              ) : (
                <>
                  <FaFloppyDisk size={12} /> Guardar Contraseña
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResetUserPasswordModal;

