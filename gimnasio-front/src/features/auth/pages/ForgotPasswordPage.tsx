// src/features/auth/pages/ForgotPasswordPage.tsx
import React from 'react';
import AuthLayout from '@/layouts/AuthLayout';
import ForgotPasswordForm from '../components/ForgotPasswordForm';

const ForgotPasswordPage: React.FC = () => {
  return (
    <AuthLayout
      title="Recuperar Contraseña"
      subtitle="Valida el código enviado a tu correo electrónico para restablecer tu acceso."
      variant="split"
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
};

export default ForgotPasswordPage;

