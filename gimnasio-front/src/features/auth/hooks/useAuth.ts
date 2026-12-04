import { useMutation } from '@tanstack/react-query';
import { authService } from '../services/authService';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/queryClient';
import type {
  LoginCredentials,
  RegisterClienteData,
  VerifyEmailOtpPayload,
  ForgotPasswordPayload,
  VerifyResetCodePayload,
  ResetPasswordPayload,
} from '../types/auth.types';
import { useNavigate } from 'react-router-dom';
import showToast from '@/utils/toast';

export const useLogin = () => {
  const loginStore = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    onSuccess: (data) => {
      queryClient.clear();
      loginStore(data.user, data.access_token);
      showToast.success(`¡Bienvenido ${data.user.name}!`, 'Inicio de Sesión Exitoso');
      navigate('/dashboard');
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string; code?: string } } };
      if (err?.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        showToast.info(
          err.response.data.message || 'Verifica tu correo con el código de 6 dígitos para ingresar.',
          'Verificación Pendiente',
        );
        return;
      }
      const msg = err?.response?.data?.message || 'Credenciales incorrectas. Intente nuevamente.';
      showToast.error(msg, 'Error de Autenticación');
    },
  });
};

export const useRegisterCliente = () => {
  return useMutation({
    mutationFn: (data: RegisterClienteData) => authService.registerCliente(data),
    onSuccess: (data) => {
      showToast.info(
        data.message || 'Te enviamos un código de 6 dígitos a tu correo electrónico.',
        'Verifica tu Correo',
      );
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { message?: string } } };
      const msg = err?.response?.data?.message || 'No se pudo completar el registro.';
      showToast.error(msg, 'Error de Registro');
    },
  });
};

export const useVerifyEmailOtp = () => {
  const loginStore = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: VerifyEmailOtpPayload) => authService.verifyEmailOtp(payload),
    onSuccess: (data) => {
      queryClient.clear();
      loginStore(data.user, data.access_token);
      showToast.success('¡Correo verificado con éxito! Bienvenido a FitGo UAGRM.', 'Cuenta Activada');
      navigate('/dashboard');
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string; errors?: { code?: string[]; email?: string[] } } };
      };
      const msg =
        err?.response?.data?.errors?.code?.[0] ||
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        'Código de verificación inválido o expirado.';
      showToast.error(msg, 'Error de Verificación');
    },
  });
};

export const useResendEmailOtp = () => {
  return useMutation({
    mutationFn: (email: string) => authService.resendEmailOtp(email),
    onSuccess: (data) => {
      showToast.success(
        data.message || 'Se envió un nuevo código de 6 dígitos a tu correo.',
        'Código Reenviado',
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string; errors?: { email?: string[] } } };
      };
      const msg =
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        'No se pudo reenviar el código. Intenta nuevamente.';
      showToast.error(msg, 'No se pudo reenviar');
    },
  });
};

export const useLogout = () => {
  const logoutStore = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      queryClient.clear();
      logoutStore();
      showToast.info('Has cerrado sesión correctamente.', 'Sesión Finalizada');
      navigate('/login');
    },
  });
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authService.forgotPassword(payload),
    onSuccess: (data) => {
      showToast.success(
        data.message || 'Te enviamos un código de 6 dígitos a tu correo electrónico.',
        'Código Enviado',
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string; errors?: { email?: string[] } } };
      };
      const msg =
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        'No se pudo enviar el código de recuperación.';
      showToast.error(msg, 'Recuperación de Contraseña');
    },
  });
};

export const useVerifyPasswordResetCode = () => {
  return useMutation({
    mutationFn: (payload: VerifyResetCodePayload) => authService.verifyPasswordResetCode(payload),
    onSuccess: (data) => {
      showToast.success(
        data.message || 'Código validado. Ahora puedes crear tu nueva contraseña.',
        'Código Verificado',
      );
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: { data?: { message?: string; errors?: { code?: string[]; email?: string[] } } };
      };
      const msg =
        err?.response?.data?.errors?.code?.[0] ||
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        'El código ingresado es inválido o ha expirado.';
      showToast.error(msg, 'Código Inválido');
    },
  });
};

export const useResetPassword = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) => authService.resetPassword(payload),
    onSuccess: (data) => {
      showToast.success(
        data.message || 'Tu contraseña ha sido actualizada. Inicia sesión con tu nueva clave.',
        'Contraseña Actualizada',
      );
      navigate('/login');
    },
    onError: (error: unknown) => {
      const err = error as {
        response?: {
          data?: {
            message?: string;
            errors?: { password?: string[]; reset_token?: string[]; email?: string[] };
          };
        };
      };
      const msg =
        err?.response?.data?.errors?.password?.[0] ||
        err?.response?.data?.errors?.reset_token?.[0] ||
        err?.response?.data?.errors?.email?.[0] ||
        err?.response?.data?.message ||
        'No se pudo restablecer la contraseña.';
      showToast.error(msg, 'Error al Restablecer');
    },
  });
};
