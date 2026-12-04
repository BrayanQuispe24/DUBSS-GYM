<?php

namespace Tests\Feature;

use App\Mail\RegistroTerminosYCondicionesMail;
use App\Mail\VerificarCorreoOtpMail;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class RegistroCorreoTerminosTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Rol::create([
            'nombre' => 'Cliente',
            'estado' => true,
        ]);
    }

    public function test_rechaza_registro_con_correo_de_dominio_inexistente(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/register', [
            'nombre' => 'Usuario',
            'apellido' => 'Invalido',
            'email' => 'falso@dominioinexistente987654321.xyz',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        Mail::assertNothingQueued();
    }

    public function test_normaliza_correo_y_previene_duplicados_por_mayusculas(): void
    {
        Mail::fake();

        $first = $this->postJson('/api/register', [
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'email' => '  Carlos.Mendoza@GMAIL.COM  ',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ]);

        $first->assertStatus(201)
            ->assertJson([
                'email' => 'carlos.mendoza@gmail.com',
                'requires_email_verification' => true,
                'expires_in_minutes' => 15,
            ])
            ->assertJsonMissing(['access_token']);

        $this->assertDatabaseHas('usuarios', [
            'email' => 'carlos.mendoza@gmail.com',
            'email_verified_at' => null,
        ]);

        $duplicate = $this->postJson('/api/register', [
            'nombre' => 'Otro',
            'apellido' => 'Usuario',
            'email' => 'carlos.mendoza@gmail.com',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ]);

        $duplicate->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_flujo_completo_otp_otorga_acceso_y_encola_correo_de_terminos(): void
    {
        Mail::fake();

        $registerResponse = $this->postJson('/api/register', [
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'email' => 'carlos.mendoza@gmail.com',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ]);

        $registerResponse->assertStatus(201)
            ->assertJson([
                'requires_email_verification' => true,
                'expires_in_minutes' => 15,
            ]);

        $capturedOtp = null;
        Mail::assertQueued(VerificarCorreoOtpMail::class, function (VerificarCorreoOtpMail $mail) use (&$capturedOtp) {
            $capturedOtp = $mail->otp;

            return $mail->hasTo('carlos.mendoza@gmail.com') && strlen($mail->otp) === 6;
        });

        // Login bloqueado antes de verificar
        $blockedLogin = $this->postJson('/api/login', [
            'email' => 'CARLOS.MENDOZA@GMAIL.COM',
            'password' => 'Password123*',
        ]);
        $blockedLogin->assertStatus(403)
            ->assertJson(['code' => 'EMAIL_NOT_VERIFIED']);

        // Código incorrecto falla con 422
        $wrongCode = $this->postJson('/api/email/verify-otp', [
            'email' => 'carlos.mendoza@gmail.com',
            'code' => $capturedOtp === '000000' ? '111111' : '000000',
        ]);
        $wrongCode->assertStatus(422)
            ->assertJsonValidationErrors(['code']);

        // Código válido verifica la cuenta, emite token y encola correo de términos
        $verifyResponse = $this->postJson('/api/email/verify-otp', [
            'email' => '  CARLOS.MENDOZA@GMAIL.COM ',
            'code' => $capturedOtp,
        ]);

        $verifyResponse->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'email', 'email_verified_at'],
                'access_token',
                'token_type',
            ]);

        Mail::assertQueued(RegistroTerminosYCondicionesMail::class, function ($mail) {
            return $mail->hasTo('carlos.mendoza@gmail.com');
        });
    }

    public function test_rechaza_otp_expirado_despues_de_15_minutos(): void
    {
        Mail::fake();

        $rol = Rol::where('nombre', 'Cliente')->firstOrFail();
        Usuario::create([
            'nombre' => 'Ana',
            'apellido' => 'López',
            'email' => 'ana.lopez@gmail.com',
            'email_verified_at' => null,
            'email_verification_code' => Hash::make('123456'),
            'email_verification_expires_at' => now()->subMinute(),
            'password' => Hash::make('Password123*'),
            'id_rol' => $rol->id,
        ]);

        $response = $this->postJson('/api/email/verify-otp', [
            'email' => 'ana.lopez@gmail.com',
            'code' => '123456',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['code']);
    }

    public function test_reenvio_otp_respeta_cooldown_de_60_segundos(): void
    {
        Mail::fake();

        $this->postJson('/api/register', [
            'nombre' => 'Luis',
            'apellido' => 'Rojas',
            'email' => 'luis.rojas@gmail.com',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ])->assertStatus(201);

        // Inmediatamente después debe bloquearse por cooldown
        $this->postJson('/api/email/resend-otp', [
            'email' => 'luis.rojas@gmail.com',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // Después de 61 segundos permite reenviar
        $this->travel(61)->seconds();

        $this->postJson('/api/email/resend-otp', [
            'email' => 'luis.rojas@gmail.com',
        ])->assertStatus(200)
            ->assertJson(['expires_in_minutes' => 15]);
    }
}
