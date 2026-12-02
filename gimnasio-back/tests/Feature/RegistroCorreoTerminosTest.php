<?php

namespace Tests\Feature;

use App\Mail\RegistroTerminosYCondicionesMail;
use App\Models\Rol;
use Illuminate\Foundation\Testing\RefreshDatabase;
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

    public function test_encola_correo_de_terminos_al_registrar_con_correo_valido(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/register', [
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'email' => 'carlos.mendoza@gmail.com',
            'password' => 'Password123*',
            'password_confirmation' => 'Password123*',
            'acepta_terminos' => true,
            'rol' => 'Cliente',
        ]);

        $response->assertStatus(201);

        Mail::assertQueued(RegistroTerminosYCondicionesMail::class, function ($mail) {
            return $mail->hasTo('carlos.mendoza@gmail.com');
        });
    }
}

