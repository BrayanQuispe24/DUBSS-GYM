// src/features/auth/types/auth.types.ts
import type { AuthUser } from '@/store/authStore';

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface RegisterClienteData {
  name?: string;
  nombre?: string;
  apellido?: string;
  email: string;
  password: string;
  password_confirmation: string;
  ci: string;
  registro_universitario: string;
  tipo_usuario: 'estudiante' | 'docente' | 'administrativo' | 'particular';
  telefono?: string;
  acepta_terminos?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  access_token: string;
  token_type?: string;
  message?: string;
}

export interface RegisterResponse {
  message: string;
  user: AuthUser;
  email: string;
  requires_email_verification: boolean;
  expires_in_minutes: number;
  access_token?: string;
  token_type?: string;
}

export interface VerifyEmailOtpPayload {
  email: string;
  code: string;
}

export interface ResendEmailOtpResponse {
  message: string;
  expires_in_minutes: number;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  email: string;
  expires_in_minutes: number;
}

export interface VerifyResetCodePayload {
  email: string;
  code: string;
}

export interface VerifyResetCodeResponse {
  message: string;
  email: string;
  reset_token: string;
  expires_in_minutes: number;
}

export interface ResetPasswordPayload {
  email: string;
  reset_token: string;
  password: string;
  password_confirmation: string;
}

export interface ResetPasswordResponse {
  message: string;
}
