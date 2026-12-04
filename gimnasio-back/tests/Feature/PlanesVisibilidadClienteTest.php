<?php

namespace Tests\Feature;

use App\Models\PlanAlimentacion;
use App\Models\PlanEntrenamiento;
use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlanesVisibilidadClienteTest extends TestCase
{
    use RefreshDatabase;

    protected Usuario $admin;
    protected Usuario $clienteA;
    protected Usuario $clienteB;

    protected function setUp(): void
    {
        parent::setUp();

        $rolAdmin = Rol::create(['nombre' => 'Administrador', 'estado' => true]);
        $rolCliente = Rol::create(['nombre' => 'Cliente', 'estado' => true]);

        $this->admin = Usuario::create([
            'nombre' => 'Admin',
            'apellido' => 'Principal',
            'email' => 'admin@dubssgym.com',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolAdmin->id,
            'estado' => true,
        ]);

        $this->clienteA = Usuario::create([
            'nombre' => 'Cliente',
            'apellido' => 'Uno',
            'email' => 'cliente1@uagrm.edu.bo',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolCliente->id,
            'estado' => true,
        ]);

        $this->clienteB = Usuario::create([
            'nombre' => 'Cliente',
            'apellido' => 'Dos',
            'email' => 'cliente2@uagrm.edu.bo',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolCliente->id,
            'estado' => true,
        ]);
    }

    public function test_cliente_solo_ve_planes_de_entrenamiento_asignados_a_el(): void
    {
        $planA = PlanEntrenamiento::create([
            'id_usuario' => $this->clienteA->id,
            'nombre' => 'Plan Hipertrofia A',
            'objetivo' => 'HIPERTROFIA',
            'estado' => true,
        ]);

        $planB = PlanEntrenamiento::create([
            'id_usuario' => $this->clienteB->id,
            'nombre' => 'Plan Fuerza B',
            'objetivo' => 'FUERZA',
            'estado' => true,
        ]);

        Sanctum::actingAs($this->clienteA);

        $listResponse = $this->getJson('/api/plan-entrenamientos')->assertOk();
        $ids = collect($listResponse->json('data'))->pluck('id')->all();
        $this->assertEquals([$planA->id], $ids);

        $this->getJson("/api/plan-entrenamientos/{$planA->id}")->assertOk();
        $this->getJson("/api/plan-entrenamientos/{$planB->id}")->assertStatus(403);

        // Administrador ve ambos
        Sanctum::actingAs($this->admin);
        $adminList = $this->getJson('/api/plan-entrenamientos')->assertOk();
        $this->assertCount(2, $adminList->json('data'));
    }

    public function test_cliente_solo_ve_sus_propios_planes_de_nutricion(): void
    {
        $nutriA = PlanAlimentacion::create([
            'id_usuario' => $this->clienteA->id,
            'nombre' => 'Dieta Definicion A',
            'objetivo' => 'Definición',
            'estado' => true,
        ]);

        $nutriB = PlanAlimentacion::create([
            'id_usuario' => $this->clienteB->id,
            'nombre' => 'Dieta Volumen B',
            'objetivo' => 'Volumen',
            'estado' => true,
        ]);

        Sanctum::actingAs($this->clienteA);

        $listResponse = $this->getJson('/api/plan-alimentacion')->assertOk();
        $ids = collect($listResponse->json('data'))->pluck('id')->all();
        $this->assertEquals([$nutriA->id], $ids);

        $this->getJson("/api/plan-alimentacion/{$nutriA->id}")->assertOk();
        $this->getJson("/api/plan-alimentacion/{$nutriB->id}")->assertStatus(403);

        // Administrador ve ambos
        Sanctum::actingAs($this->admin);
        $adminList = $this->getJson('/api/plan-alimentacion')->assertOk();
        $this->assertCount(2, $adminList->json('data'));
    }

    public function test_cliente_solo_puede_crear_planes_de_nutricion_para_si_mismo(): void
    {
        Sanctum::actingAs($this->clienteA);

        // Intentar crear para otro cliente -> 403
        $this->postJson('/api/plan-alimentacion', [
            'nombre' => 'Plan Ajeno',
            'objetivo' => 'Volumen',
            'id_usuario' => $this->clienteB->id,
            'estado' => true,
            'detalles' => [],
        ])->assertStatus(403);

        // Crear para sí mismo -> 201
        $this->postJson('/api/plan-alimentacion', [
            'nombre' => 'Mi Plan Propio',
            'objetivo' => 'Mantenimiento',
            'id_usuario' => $this->clienteA->id,
            'estado' => true,
            'detalles' => [],
        ])
            ->assertStatus(201)
            ->assertJsonPath('data.id_usuario', $this->clienteA->id);
    }
}

