<?php

namespace Tests\Feature;

use App\Models\Ejercicio;
use App\Models\PerfilEntrenamiento;
use App\Models\PlanEntrenamiento;
use App\Models\Rol;
use App\Models\TipoEjercicio;
use App\Models\Usuario;
use App\Services\IAServiceClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Mockery;
use Tests\TestCase;

class RecomendacionRutinaAutorizacionTest extends TestCase
{
    use RefreshDatabase;

    protected Usuario $admin;
    protected Usuario $instructor;
    protected Usuario $recepcionista;
    protected Usuario $cliente;

    protected function setUp(): void
    {
        parent::setUp();

        $rolAdmin = Rol::create(['nombre' => 'Administrador', 'estado' => true]);
        $rolInstructor = Rol::create(['nombre' => 'Instructor', 'estado' => true]);
        $rolRecepcionista = Rol::create(['nombre' => 'Recepcionista', 'estado' => true]);
        $rolCliente = Rol::create(['nombre' => 'Cliente', 'estado' => true]);

        $this->admin = Usuario::create([
            'nombre' => 'Admin',
            'apellido' => 'Sistema',
            'email' => 'admin@dubssgym.com',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolAdmin->id,
            'estado' => true,
        ]);

        $this->instructor = Usuario::create([
            'nombre' => 'Carlos',
            'apellido' => 'Entrenador',
            'email' => 'instructor@dubssgym.com',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolInstructor->id,
            'estado' => true,
        ]);

        $this->recepcionista = Usuario::create([
            'nombre' => 'Laura',
            'apellido' => 'Recepcion',
            'email' => 'recepcion@dubssgym.com',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolRecepcionista->id,
            'estado' => true,
        ]);

        $this->cliente = Usuario::create([
            'nombre' => 'Brayan',
            'apellido' => 'Cliente',
            'email' => 'cliente@uagrm.edu.bo',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolCliente->id,
            'estado' => true,
        ]);
    }

    public function test_cliente_no_puede_generar_plan_con_sistema_experto_ia(): void
    {
        Sanctum::actingAs($this->cliente);

        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->cliente->id,
        ])->assertStatus(403);

        $this->postJson('/api/recomendaciones/rutinas')
            ->assertStatus(403);
    }

    public function test_recepcionista_no_puede_generar_plan_con_sistema_experto_ia(): void
    {
        Sanctum::actingAs($this->recepcionista);

        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->cliente->id,
        ])->assertStatus(403);
    }

    public function test_instructor_debe_indicar_un_cliente_valido_como_destinatario(): void
    {
        Sanctum::actingAs($this->instructor);

        // Sin id_usuario
        $this->postJson('/api/recomendaciones/rutinas')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['id_usuario']);

        // Destinatario que no es cliente (el propio instructor)
        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->instructor->id,
        ])->assertStatus(422);

        // Destinatario administrador
        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->admin->id,
        ])->assertStatus(422);
    }

    public function test_instructor_y_administrador_pueden_generar_plan_ia_asignado_a_cliente(): void
    {
        $tipo = TipoEjercicio::create([
            'nombre' => 'Fuerza',
            'descripcion' => 'Ejercicios de fuerza',
            'estado' => true,
        ]);

        $ejercicio = Ejercicio::create([
            'nombre' => 'Press de Banca',
            'descripcion' => 'Ejercicio compuesto de pecho',
            'id_tipo_ejercicio' => $tipo->id,
            'estado' => true,
        ]);

        PerfilEntrenamiento::create([
            'id_usuario' => $this->cliente->id,
            'edad' => 23,
            'objetivo' => 'HIPERTROFIA',
            'nivel_experiencia' => 'PRINCIPIANTE',
            'dias_disponibles' => 3,
            'duracion_sesion_min' => 60,
            'equipamiento_disponible' => ['Barra', 'Mancuerna'],
            'restricciones_declaradas' => ['Sin restricciones'],
        ]);

        $mockResponse = [
            'rutina_nombre' => 'Plan Hipertrofia IA',
            'justificacion_detallada' => 'Generado bajo reglas ACSM.',
            'reglas_aplicadas' => ['R1_HIPERTROFIA'],
            'observaciones' => [],
            'dias_semana' => [
                [
                    'dia_numero' => 1,
                    'nombre_dia' => 'Día 1',
                    'enfoque_muscular' => 'Tren Superior',
                    'ejercicios' => [
                        [
                            'id_ejercicio' => $ejercicio->id,
                            'series' => 4,
                            'repeticiones' => '8-12',
                            'descanso_segundos' => 60,
                            'orden' => 1,
                            'observaciones' => 'Controlar fase excéntrica',
                        ],
                    ],
                ],
            ],
        ];

        $iaMock = Mockery::mock(IAServiceClient::class);
        $iaMock->shouldReceive('generarRecomendacionRutina')
            ->twice()
            ->andReturn($mockResponse);
        $this->app->instance(IAServiceClient::class, $iaMock);

        // 1. Instructor genera y asigna al cliente
        Sanctum::actingAs($this->instructor);
        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->cliente->id,
        ])
            ->assertStatus(201)
            ->assertJsonPath('data.plan.id_usuario', $this->cliente->id);

        // 2. Administrador genera y asigna al cliente
        Sanctum::actingAs($this->admin);
        $this->postJson('/api/recomendaciones/rutinas', [
            'id_usuario' => $this->cliente->id,
        ])
            ->assertStatus(201)
            ->assertJsonPath('data.plan.id_usuario', $this->cliente->id);

        $this->assertEquals(
            2,
            PlanEntrenamiento::where('id_usuario', $this->cliente->id)->count()
        );
    }
}

