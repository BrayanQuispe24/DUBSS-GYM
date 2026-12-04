<?php

namespace App\Actions\Auth;

use App\DTOs\Auth\LoginUserDTo;
use App\Models\Usuario;
use App\Services\EmailVerificationService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class LoginUserAction
{
    public function __construct(
        protected EmailVerificationService $emailVerificationService
    ) {}

    public function execute(LoginUserDTo $dto): array
    {
        $usuario = Usuario::where('email', '=', $dto->email)->first();

        if (! $usuario || ! Hash::check($dto->password, $usuario->password)) {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales proporcionadas son incorrectas.'],
            ]);
        }

        if (! $usuario->hasVerifiedEmail()) {
            $needsNewOtp = empty($usuario->email_verification_code)
                || $usuario->email_verification_expires_at === null
                || now()->greaterThan($usuario->email_verification_expires_at);

            if ($needsNewOtp) {
                $this->emailVerificationService->generateAndSendOtp($usuario);
            }

            return [
                'usuario' => $usuario,
                'requires_email_verification' => true,
            ];
        }

        $token = $usuario->createToken('auth_token')->plainTextToken;
        $usuario->load('rol');

        return [
            'usuario' => $usuario,
            'requires_email_verification' => false,
            'token' => $token,
            'token_type' => 'Bearer',
        ];
    }
}
