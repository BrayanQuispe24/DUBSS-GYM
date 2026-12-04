<?php

namespace Tests\Feature;

use App\Mail\RecuperarContrasenaOtpMail;
use App\Models\Audit;
use App\Models\PasswordResetOtp;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    private Rol $rolCliente;

    private Rol $rolAdmin;

    private Rol $rolRecepcionista;

    private Rol $rolInstructor;

    protected function setUp(): void
    {
        parent::setUp();

        $this->rolCliente = Rol::create(['nombre' => 'Cliente', 'estado' => true]);
        $this->rolAdmin = Rol::create(['nombre' => 'Administrador', 'estado' => true]);
        $this->rolRecepcionista = Rol::create(['nombre' => 'Recepcionista', 'estado' => true]);
        $this->rolInstructor = Rol::create(['nombre' => 'Instructor', 'estado' => true]);
    }

    private function createUser(Rol $rol, string $email, string $password = 'secret123'): Usuario
    {
        return Usuario::create([
            'nombre' => 'Usuario',
            'apellido' => $rol->nombre,
            'email' => $email,
            'email_verified_at' => now(),
            'estado' => true,
            'password' => Hash::make($password),
            'id_rol' => $rol->id,
        ]);
    }

    public function test_client_can_request_verify_and_reset_password_via_email_otp(): void
    {
        Mail::fake();

        $cliente = $this->createUser($this->rolCliente, 'cliente@gmail.com', 'oldpass123');
        $cliente->createToken('existing_session');
        $this->assertEquals(1, $cliente->tokens()->count());

        // Paso 1: Solicitar código OTP
        $forgotResponse = $this->postJson('/api/password/forgot', [
            'email' => '  CLIENTE@GMAIL.COM  ',
        ]);

        $forgotResponse->assertStatus(200)
            ->assertJson([
                'email' => 'cliente@gmail.com',
                'expires_in_minutes' => 15,
            ]);

        $capturedOtp = null;
        Mail::assertQueued(RecuperarContrasenaOtpMail::class, function (RecuperarContrasenaOtpMail $mail) use (&$capturedOtp) {
            $capturedOtp = $mail->otp;

            return $mail->hasTo('cliente@gmail.com') && preg_match('/^\d{6}$/', $mail->otp) === 1;
        });

        $this->assertNotNull($capturedOtp);
        $record = PasswordResetOtp::where('id_usuario', $cliente->id)->first();
        $this->assertNotNull($record);
        $this->assertNotEquals($capturedOtp, $record->code_hash);
        $this->assertTrue(Hash::check($capturedOtp, $record->code_hash));

        // Paso 2: Verificar código OTP
        $verifyResponse = $this->postJson('/api/password/verify-code', [
            'email' => 'cliente@gmail.com',
            'code' => $capturedOtp,
        ]);

        $verifyResponse->assertStatus(200)
            ->assertJsonStructure(['message', 'email', 'reset_token', 'expires_in_minutes']);

        $resetToken = $verifyResponse->json('reset_token');

        // Paso 3: Restablecer contraseña
        $resetResponse = $this->postJson('/api/password/reset', [
            'email' => 'cliente@gmail.com',
            'reset_token' => $resetToken,
            'password' => 'newpass456',
            'password_confirmation' => 'newpass456',
        ]);

        $resetResponse->assertStatus(200);

        $cliente->refresh();
        $this->assertTrue(Hash::check('newpass456', $cliente->password));
        $this->assertEquals(0, $cliente->tokens()->count());
        $this->assertDatabaseMissing('password_reset_otps', ['id_usuario' => $cliente->id]);
        $this->assertTrue(
            Audit::where('event', 'password_reset')
                ->where('auditable_id', $cliente->id)
                ->exists()
        );

        // No se puede reutilizar el reset_token
        $reuseResponse = $this->postJson('/api/password/reset', [
            'email' => 'cliente@gmail.com',
            'reset_token' => $resetToken,
            'password' => 'otherpass789',
            'password_confirmation' => 'otherpass789',
        ]);
        $reuseResponse->assertStatus(422)
            ->assertJsonValidationErrors(['reset_token']);

        // Puede iniciar sesión con la nueva contraseña
        $loginResponse = $this->postJson('/api/login', [
            'email' => 'cliente@gmail.com',
            'password' => 'newpass456',
        ]);
        $loginResponse->assertStatus(200)->assertJsonStructure(['access_token']);
    }

    public function test_administrative_users_cannot_use_public_password_recovery(): void
    {
        Mail::fake();

        $admin = $this->createUser($this->rolAdmin, 'admin@uagrm.edu.bo');
        $recep = $this->createUser($this->rolRecepcionista, 'recep@uagrm.edu.bo');
        $inst = $this->createUser($this->rolInstructor, 'inst@uagrm.edu.bo');

        foreach ([$admin, $recep, $inst] as $staff) {
            $response = $this->postJson('/api/password/forgot', [
                'email' => $staff->email,
            ]);

            $response->assertStatus(403)
                ->assertJson([
                    'code' => 'ADMIN_PASSWORD_RESET_RESTRICTED',
                ]);
        }

        Mail::assertNothingQueued();
        $this->assertDatabaseCount('password_reset_otps', 0);
    }

    public function test_resend_cooldown_is_enforced_on_forgot_password(): void
    {
        Mail::fake();

        $this->createUser($this->rolCliente, 'cliente.cooldown@gmail.com');

        $this->postJson('/api/password/forgot', ['email' => 'cliente.cooldown@gmail.com'])
            ->assertStatus(200);

        $this->postJson('/api/password/forgot', ['email' => 'cliente.cooldown@gmail.com'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_invalid_or_expired_otp_cannot_unlock_password_reset(): void
    {
        Mail::fake();

        $cliente = $this->createUser($this->rolCliente, 'cliente.invalid@gmail.com');

        $this->postJson('/api/password/forgot', ['email' => $cliente->email])
            ->assertStatus(200);

        // Código incorrecto
        $this->postJson('/api/password/verify-code', [
            'email' => $cliente->email,
            'code' => '000000',
        ])->assertStatus(422)->assertJsonValidationErrors(['code']);

        // Expirar el código
        PasswordResetOtp::where('id_usuario', $cliente->id)->update([
            'code_expires_at' => now()->subMinutes(1),
        ]);

        $this->postJson('/api/password/verify-code', [
            'email' => $cliente->email,
            'code' => '123456',
        ])->assertStatus(422)->assertJsonValidationErrors(['code']);

        // Intentar reset sin haber validado código
        $this->postJson('/api/password/reset', [
            'email' => $cliente->email,
            'reset_token' => str_repeat('a', 64),
            'password' => 'newpass123',
            'password_confirmation' => 'newpass123',
        ])->assertStatus(422)->assertJsonValidationErrors(['reset_token']);
    }

    public function test_admin_can_reset_password_of_administrative_user_from_platform(): void
    {
        $admin = $this->createUser($this->rolAdmin, 'admin.panel@uagrm.edu.bo');
        $recep = $this->createUser($this->rolRecepcionista, 'recep.panel@uagrm.edu.bo', 'oldsecret');
        $recep->createToken('recep_session');
        $this->assertEquals(1, $recep->tokens()->count());

        Sanctum::actingAs($admin);

        $response = $this->patchJson("/api/usuarios/{$recep->id}/reset-password", [
            'password' => 'newadminpass123',
            'password_confirmation' => 'newadminpass123',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'message' => 'Contraseña restablecida exitosamente por el Administrador.',
            ]);

        $recep->refresh();
        $this->assertTrue(Hash::check('newadminpass123', $recep->password));
        $this->assertEquals(0, $recep->tokens()->count());
        $this->assertTrue(
            Audit::where('event', 'admin_password_reset')
                ->where('user_id', $admin->id)
                ->where('auditable_id', $recep->id)
                ->exists()
        );
    }

    public function test_non_admin_users_cannot_reset_passwords_from_platform(): void
    {
        $recep = $this->createUser($this->rolRecepcionista, 'recep.actor@uagrm.edu.bo');
        $inst = $this->createUser($this->rolInstructor, 'inst.actor@uagrm.edu.bo');
        $cliente = $this->createUser($this->rolCliente, 'cliente.actor@gmail.com');
        $target = $this->createUser($this->rolInstructor, 'target.staff@uagrm.edu.bo');

        foreach ([$recep, $inst, $cliente] as $actor) {
            Sanctum::actingAs($actor);

            $this->patchJson("/api/usuarios/{$target->id}/reset-password", [
                'password' => 'hacked123',
                'password_confirmation' => 'hacked123',
            ])->assertStatus(403);
        }
    }
}
