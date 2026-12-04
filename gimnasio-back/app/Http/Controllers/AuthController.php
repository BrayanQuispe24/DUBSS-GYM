<?php

namespace App\Http\Controllers;

use App\Actions\Auth\LoginUserAction;
use App\Actions\Auth\LogoutAction;
use App\Actions\Auth\RegisterUserAction;
use App\DTOs\Auth\LoginUserDTO;
use App\DTOs\Auth\RegisterUserDTO;
use App\Http\Requests\Auth\AuthLoginRequest;
use App\Http\Requests\Auth\AuthRegisterRequest;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResendEmailOtpRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Requests\Auth\VerifyEmailOtpRequest;
use App\Http\Requests\Auth\VerifyPasswordResetCodeRequest;
use App\Models\Usuario;
use App\Services\AuditLoggerService;
use App\Services\EmailVerificationService;
use App\Services\PasswordResetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(AuthRegisterRequest $request, RegisterUserAction $action): JsonResponse
    {
        $dto = RegisterUserDTO::fromRequest($request);
        Gate::authorize('register', [Usuario::class, $dto]);
        $result = $action->execute($dto);

        return response()->json([
            'message' => 'Usuario registrado. Ingresa el código de 6 dígitos enviado a tu correo electrónico para activar tu acceso.',
            'user' => $result['usuario'],
            'email' => $result['usuario']->email,
            'requires_email_verification' => true,
            'expires_in_minutes' => $result['expires_in_minutes'],
        ], 201);
    }

    public function verifyEmailOtp(VerifyEmailOtpRequest $request, EmailVerificationService $verificationService): JsonResponse
    {
        $usuario = Usuario::where('email', $request->validated('email'))->first();

        if (! $usuario) {
            throw ValidationException::withMessages([
                'email' => ['No se encontró una cuenta registrada con ese correo electrónico.'],
            ]);
        }

        $usuario = $verificationService->verifyOtp($usuario, $request->validated('code'));
        $token = $usuario->createToken('auth_token')->plainTextToken;
        AuditLoggerService::logLogin($usuario, $request);

        return response()->json([
            'message' => 'Correo electrónico verificado exitosamente. ¡Bienvenido!',
            'user' => $usuario,
            'access_token' => $token,
            'token_type' => 'Bearer',
        ], 200);
    }

    public function resendEmailOtp(ResendEmailOtpRequest $request, EmailVerificationService $verificationService): JsonResponse
    {
        $usuario = Usuario::where('email', $request->validated('email'))->first();

        if (! $usuario) {
            throw ValidationException::withMessages([
                'email' => ['No se encontró una cuenta registrada con ese correo electrónico.'],
            ]);
        }

        $verificationService->resendOtp($usuario);

        return response()->json([
            'message' => 'Se ha enviado un nuevo código de verificación de 6 dígitos a tu correo electrónico.',
            'expires_in_minutes' => EmailVerificationService::OTP_EXPIRATION_MINUTES,
        ], 200);
    }

    public function forgotPassword(ForgotPasswordRequest $request, PasswordResetService $passwordResetService): JsonResponse
    {
        $result = $passwordResetService->requestResetOtp($request->validated('email'));

        return response()->json([
            'message' => 'Se ha enviado un código de recuperación de 6 dígitos a tu correo electrónico.',
            'email' => $result['email'],
            'expires_in_minutes' => $result['expires_in_minutes'],
        ], 200);
    }

    public function verifyPasswordResetCode(
        VerifyPasswordResetCodeRequest $request,
        PasswordResetService $passwordResetService
    ): JsonResponse {
        $result = $passwordResetService->verifyResetOtp(
            $request->validated('email'),
            $request->validated('code')
        );

        return response()->json([
            'message' => 'Código verificado correctamente. Ahora puedes establecer tu nueva contraseña.',
            'email' => $result['email'],
            'reset_token' => $result['reset_token'],
            'expires_in_minutes' => $result['expires_in_minutes'],
        ], 200);
    }

    public function resetPassword(ResetPasswordRequest $request, PasswordResetService $passwordResetService): JsonResponse
    {
        $passwordResetService->resetPassword(
            $request->validated('email'),
            $request->validated('reset_token'),
            $request->validated('password'),
            $request
        );

        return response()->json([
            'message' => 'Tu contraseña ha sido restablecida exitosamente. Ya puedes iniciar sesión.',
        ], 200);
    }

    public function login(AuthLoginRequest $request, LoginUserAction $action): JsonResponse
    {
        $dto = LoginUserDTO::fromRequest($request);

        try {
            $result = $action->execute($dto);

            if (! empty($result['requires_email_verification'])) {
                return response()->json([
                    'message' => 'Tu correo electrónico aún no ha sido verificado. Ingresa el código de 6 dígitos enviado a tu correo.',
                    'code' => 'EMAIL_NOT_VERIFIED',
                    'email' => $result['usuario']->email,
                ], 403);
            }

            AuditLoggerService::logLogin($result['usuario'], $request);

            return response()->json([
                'message' => 'Inicio de sesión exitoso',
                'user' => $result['usuario'],
                'access_token' => $result['token'],
                'token_type' => $result['token_type'],
            ], 200);
        } catch (ValidationException $e) {
            AuditLoggerService::logFailedLogin((string) $dto->email, 'Credenciales incorrectas', $request);
            throw $e;
        } catch (\Throwable $e) {
            AuditLoggerService::logFailedLogin((string) $dto->email, $e->getMessage(), $request);
            throw $e;
        }
    }

    public function logout(Request $request, LogoutAction $logoutAction): JsonResponse
    {
        // Autorización mediante Gate Facade
        $user = $request->user();
        Gate::authorize('logout', $user);

        AuditLoggerService::logLogout($user, $request);
        $logoutAction->execute($user);

        return response()->json([
            'message' => 'Sesión cerrada exitosamente',
        ], 200);
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();
        Gate::authorize('viewProfile', [$user, $user]);
        $user->load('rol');

        return response()->json($user);
    }
}
