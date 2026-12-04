<?php

namespace App\Services;

use App\Mail\RecuperarContrasenaOtpMail;
use App\Mail\RegistroTerminosYCondicionesMail;
use App\Mail\VerificarCorreoOtpMail;
use App\Models\Usuario;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class MailService
{
    /**
     * Encolar correo con los Términos y Condiciones tras el registro exitoso.
     */
    public function sendTerminosYCondiciones(Usuario $usuario): void
    {
        if (empty($usuario->email) || ! filter_var($usuario->email, FILTER_VALIDATE_EMAIL)) {
            Log::warning('No se encoló correo de Términos y Condiciones: correo inválido.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
            ]);

            return;
        }

        try {
            Mail::to($usuario->email)->queue(new RegistroTerminosYCondicionesMail($usuario));
        } catch (Throwable $e) {
            Log::error('Error al encolar el correo de Términos y Condiciones.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Encolar correo con código OTP de 6 dígitos para verificación de correo electrónico.
     */
    public function sendVerificationOtp(Usuario $usuario, string $otp, int $expiresInMinutes = 15): void
    {
        if (empty($usuario->email) || ! filter_var($usuario->email, FILTER_VALIDATE_EMAIL)) {
            Log::warning('No se encoló correo OTP: correo inválido.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
            ]);

            return;
        }

        try {
            Mail::to($usuario->email)->queue(new VerificarCorreoOtpMail($usuario, $otp, $expiresInMinutes));
        } catch (Throwable $e) {
            Log::error('Error al encolar el correo OTP de verificación.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Encolar correo con código OTP de 6 dígitos para recuperación de contraseña (solo clientes).
     */
    public function sendPasswordResetOtp(Usuario $usuario, string $otp, int $expiresInMinutes = 15): void
    {
        if (empty($usuario->email) || ! filter_var($usuario->email, FILTER_VALIDATE_EMAIL)) {
            Log::warning('No se encoló correo OTP de recuperación: correo inválido.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
            ]);

            return;
        }

        try {
            Mail::to($usuario->email)->queue(new RecuperarContrasenaOtpMail($usuario, $otp, $expiresInMinutes));
        } catch (Throwable $e) {
            Log::error('Error al encolar el correo OTP de recuperación de contraseña.', [
                'usuario_id' => $usuario->id,
                'email' => $usuario->email,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
