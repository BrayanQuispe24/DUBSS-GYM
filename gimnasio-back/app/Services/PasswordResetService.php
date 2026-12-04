<?php

namespace App\Services;

use App\Models\PasswordResetOtp;
use App\Models\Usuario;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PasswordResetService
{
    public const OTP_EXPIRATION_MINUTES = 15;

    public const RESET_TOKEN_EXPIRATION_MINUTES = 10;

    public const RESEND_COOLDOWN_SECONDS = 60;

    public const MAX_VERIFICATION_ATTEMPTS = 5;

    public function __construct(
        protected MailService $mailService
    ) {}

    /**
     * Paso 1: Solicitar código OTP de 6 dígitos (solo para usuarios con rol Cliente).
     */
    public function requestResetOtp(string $email): array
    {
        $usuario = $this->findEligibleClientOrFail($email);

        $existing = PasswordResetOtp::where('id_usuario', $usuario->id)->first();
        if ($existing && $existing->sent_at !== null) {
            $secondsSinceLastSend = (int) $existing->sent_at->diffInSeconds(now(), false);
            $remaining = self::RESEND_COOLDOWN_SECONDS - $secondsSinceLastSend;

            if ($remaining > 0) {
                throw ValidationException::withMessages([
                    'email' => ["Debes esperar {$remaining} segundos antes de solicitar un nuevo código."],
                ]);
            }
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        PasswordResetOtp::updateOrCreate(
            ['id_usuario' => $usuario->id],
            [
                'email' => $usuario->email,
                'code_hash' => Hash::make($otp),
                'code_expires_at' => now()->addMinutes(self::OTP_EXPIRATION_MINUTES),
                'sent_at' => now(),
                'attempts' => 0,
                'verified_at' => null,
                'reset_token_hash' => null,
                'reset_token_expires_at' => null,
            ]
        );

        $this->mailService->sendPasswordResetOtp($usuario, $otp, self::OTP_EXPIRATION_MINUTES);

        return [
            'email' => $usuario->email,
            'expires_in_minutes' => self::OTP_EXPIRATION_MINUTES,
        ];
    }

    /**
     * Paso 2: Verificar el código OTP de 6 dígitos y emitir reset_token temporal.
     */
    public function verifyResetOtp(string $email, string $code): array
    {
        $usuario = $this->findEligibleClientOrFail($email);

        $record = PasswordResetOtp::where('id_usuario', $usuario->id)->first();

        if (! $record || empty($record->code_hash) || $record->code_expires_at === null) {
            throw ValidationException::withMessages([
                'code' => ['No existe un código de recuperación activo. Solicita uno nuevo.'],
            ]);
        }

        if (now()->greaterThan($record->code_expires_at)) {
            throw ValidationException::withMessages([
                'code' => ['El código de recuperación ha expirado. Solicita un nuevo código.'],
            ]);
        }

        if ($record->attempts >= self::MAX_VERIFICATION_ATTEMPTS) {
            throw ValidationException::withMessages([
                'code' => ['Has superado el límite de intentos fallidos. Solicita un nuevo código.'],
            ]);
        }

        if (! Hash::check($code, $record->code_hash)) {
            $record->increment('attempts');

            throw ValidationException::withMessages([
                'code' => ['El código de recuperación ingresado es incorrecto.'],
            ]);
        }

        $resetToken = Str::random(64);

        $record->forceFill([
            'verified_at' => now(),
            'reset_token_hash' => Hash::make($resetToken),
            'reset_token_expires_at' => now()->addMinutes(self::RESET_TOKEN_EXPIRATION_MINUTES),
        ])->save();

        return [
            'email' => $usuario->email,
            'reset_token' => $resetToken,
            'expires_in_minutes' => self::RESET_TOKEN_EXPIRATION_MINUTES,
        ];
    }

    /**
     * Paso 3: Restablecer contraseña usando el reset_token obtenido tras validar el OTP.
     */
    public function resetPassword(
        string $email,
        string $resetToken,
        string $newPassword,
        ?Request $request = null
    ): Usuario {
        $usuario = $this->findEligibleClientOrFail($email);

        $record = PasswordResetOtp::where('id_usuario', $usuario->id)->first();

        if (
            ! $record ||
            $record->verified_at === null ||
            empty($record->reset_token_hash) ||
            $record->reset_token_expires_at === null
        ) {
            throw ValidationException::withMessages([
                'reset_token' => ['Debes validar primero el código de recuperación enviado a tu correo.'],
            ]);
        }

        if (now()->greaterThan($record->reset_token_expires_at)) {
            $record->delete();

            throw ValidationException::withMessages([
                'reset_token' => ['La sesión de recuperación ha expirado. Solicita un nuevo código.'],
            ]);
        }

        if (! Hash::check($resetToken, $record->reset_token_hash)) {
            throw ValidationException::withMessages([
                'reset_token' => ['El token de recuperación no es válido.'],
            ]);
        }

        $usuario->forceFill([
            'password' => Hash::make($newPassword),
        ])->save();

        // Invalidar código/token de recuperación y cerrar todas las sesiones activas
        $record->delete();
        $usuario->tokens()->delete();

        AuditLoggerService::logCustomEvent(
            'password_reset',
            'seguridad,auth',
            [
                'email' => $usuario->email,
                'rol' => $usuario->getRolNombre(),
                'method' => 'email_otp',
                'timestamp' => now()->toIso8601String(),
            ],
            $usuario,
            Usuario::class,
            $usuario->id,
            $request
        );

        return $usuario;
    }

    /**
     * Restablecimiento administrativo ejecutado por un Administrador desde la plataforma.
     */
    public function adminResetPassword(
        Usuario $admin,
        Usuario $targetUser,
        string $newPassword,
        ?Request $request = null
    ): Usuario {
        $targetUser->forceFill([
            'password' => Hash::make($newPassword),
        ])->save();

        // Limpiar cualquier OTP pendiente del usuario afectado
        PasswordResetOtp::where('id_usuario', $targetUser->id)->delete();

        // Revocar sesiones activas del usuario afectado (preservando la sesión actual si es el mismo admin)
        if ($admin->id === $targetUser->id) {
            $currentTokenId = $admin->currentAccessToken()?->id;
            if ($currentTokenId) {
                $targetUser->tokens()->where('id', '!=', $currentTokenId)->delete();
            }
        } else {
            $targetUser->tokens()->delete();
        }

        AuditLoggerService::logCustomEvent(
            'admin_password_reset',
            'seguridad,admin',
            [
                'admin_id' => $admin->id,
                'admin_email' => $admin->email,
                'target_user_id' => $targetUser->id,
                'target_email' => $targetUser->email,
                'target_rol' => $targetUser->getRolNombre(),
                'timestamp' => now()->toIso8601String(),
            ],
            $admin,
            Usuario::class,
            $targetUser->id,
            $request
        );

        $targetUser->load('rol');

        return $targetUser;
    }

    /**
     * Valida que el usuario exista, esté activo y tenga rol Cliente.
     */
    protected function findEligibleClientOrFail(string $email): Usuario
    {
        $usuario = Usuario::with('rol')->where('email', $email)->first();

        if (! $usuario) {
            throw ValidationException::withMessages([
                'email' => ['No se encontró una cuenta registrada con ese correo electrónico.'],
            ]);
        }

        if (! $usuario->esCliente()) {
            throw new HttpResponseException(response()->json([
                'message' => 'La recuperación de contraseña por correo está disponible únicamente para usuarios de tipo Cliente. Para personal administrativo, solicita el restablecimiento a un Administrador desde la plataforma.',
                'code' => 'ADMIN_PASSWORD_RESET_RESTRICTED',
            ], 403));
        }

        $estadoNorm = strtolower((string) $usuario->estado);
        if ($usuario->estado === false || in_array($estadoNorm, ['suspendido', 'inactivo', '0', 'false'], true)) {
            throw ValidationException::withMessages([
                'email' => ['Tu cuenta se encuentra suspendida. Contacta a la administración del gimnasio.'],
            ]);
        }

        return $usuario;
    }
}

