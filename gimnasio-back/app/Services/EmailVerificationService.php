<?php

namespace App\Services;

use App\Models\Usuario;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class EmailVerificationService
{
    public const OTP_EXPIRATION_MINUTES = 15;

    public const RESEND_COOLDOWN_SECONDS = 60;

    public function __construct(
        protected MailService $mailService
    ) {}

    public function generateAndSendOtp(Usuario $usuario): string
    {
        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $usuario->forceFill([
            'email_verification_code' => Hash::make($otp),
            'email_verification_expires_at' => now()->addMinutes(self::OTP_EXPIRATION_MINUTES),
            'email_verification_sent_at' => now(),
        ])->save();

        $this->mailService->sendVerificationOtp($usuario, $otp, self::OTP_EXPIRATION_MINUTES);

        return $otp;
    }

    public function resendOtp(Usuario $usuario): void
    {
        if ($usuario->hasVerifiedEmail()) {
            throw ValidationException::withMessages([
                'email' => ['Este correo electrónico ya fue verificado.'],
            ]);
        }

        if ($usuario->email_verification_sent_at !== null) {
            $secondsSinceLastSend = (int) $usuario->email_verification_sent_at->diffInSeconds(now(), false);
            $remaining = self::RESEND_COOLDOWN_SECONDS - $secondsSinceLastSend;

            if ($remaining > 0) {
                throw ValidationException::withMessages([
                    'email' => ["Debes esperar {$remaining} segundos antes de solicitar un nuevo código."],
                ]);
            }
        }

        $this->generateAndSendOtp($usuario);
    }

    public function verifyOtp(Usuario $usuario, string $code): Usuario
    {
        if ($usuario->hasVerifiedEmail()) {
            return $usuario;
        }

        if (empty($usuario->email_verification_code) || $usuario->email_verification_expires_at === null) {
            throw ValidationException::withMessages([
                'code' => ['No existe un código de verificación activo. Solicita uno nuevo.'],
            ]);
        }

        if (now()->greaterThan($usuario->email_verification_expires_at)) {
            throw ValidationException::withMessages([
                'code' => ['El código de verificación ha expirado. Solicita un nuevo código.'],
            ]);
        }

        if (! Hash::check($code, $usuario->email_verification_code)) {
            throw ValidationException::withMessages([
                'code' => ['El código de verificación ingresado es incorrecto.'],
            ]);
        }

        $usuario->markEmailAsVerified();
        $usuario->refresh();
        $usuario->load('rol');

        // Enviar correo de bienvenida y Términos & Condiciones una vez verificado el buzón
        $this->mailService->sendTerminosYCondiciones($usuario);

        return $usuario;
    }
}

