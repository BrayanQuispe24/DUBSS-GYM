<?php

namespace App\Actions\Auth;

use App\DTOs\Auth\RegisterUserDTO;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\EmailVerificationService;
use Illuminate\Support\Facades\Hash;

class RegisterUserAction
{
    public function __construct(
        protected EmailVerificationService $emailVerificationService
    ) {}

    public function execute(RegisterUserDTO $dto): array
    {
        $rol = Rol::where('nombre', $dto->rol)->firstOrFail();

        $usuario = Usuario::create([
            'codigo' => $dto->codigo,
            'nombre' => $dto->nombre,
            'apellido' => $dto->apellido,
            'email' => $dto->email,
            'email_verified_at' => null,
            'password' => Hash::make($dto->password),
            'ci' => $dto->ci,
            'celular' => $dto->celular,
            'tipo_usuario' => $dto->tipo_usuario ?? 'estudiante',
            'acepta_terminos' => true,
            'fecha_acepta_terminos' => now(),
            'id_rol' => $rol->id,
            'fecha_registro' => now(),
        ]);

        $usuario->load('rol');

        // Generar y encolar OTP de 6 dígitos (vigencia 15 minutos). No se emite token hasta verificar.
        $this->emailVerificationService->generateAndSendOtp($usuario);

        return [
            'usuario' => $usuario,
            'requires_email_verification' => true,
            'expires_in_minutes' => EmailVerificationService::OTP_EXPIRATION_MINUTES,
        ];
    }
}
