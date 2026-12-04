<?php

namespace Tests\Feature;

use App\Models\BoletaInscripcion;
use App\Models\BoletaPago;
use App\Models\Disciplina;
use App\Models\Documento;
use App\Models\FormularioSolicitud;
use App\Models\Historial;
use App\Models\Rol;
use App\Models\TipoDocumento;
use App\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AislamientoClienteModulosTest extends TestCase
{
    use RefreshDatabase;

    protected Usuario $admin;
    protected Usuario $recepcionista;
    protected Usuario $clienteA;
    protected Usuario $clienteB;

    protected function setUp(): void
    {
        parent::setUp();

        $rolAdmin = Rol::create(['nombre' => 'Administrador', 'estado' => true]);
        $rolRecepcion = Rol::create(['nombre' => 'Recepcionista', 'estado' => true]);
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

        $this->recepcionista = Usuario::create([
            'nombre' => 'Laura',
            'apellido' => 'Recepcion',
            'email' => 'recepcion@dubssgym.com',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolRecepcion->id,
            'estado' => true,
        ]);

        $this->clienteA = Usuario::create([
            'nombre' => 'Cliente',
            'apellido' => 'A',
            'email' => 'clientea@uagrm.edu.bo',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolCliente->id,
            'estado' => true,
        ]);

        $this->clienteB = Usuario::create([
            'nombre' => 'Cliente',
            'apellido' => 'B',
            'email' => 'clienteb@uagrm.edu.bo',
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'id_rol' => $rolCliente->id,
            'estado' => true,
        ]);
    }

    public function test_aislamiento_en_tramites_pagos_inscripciones_y_qr(): void
    {
        $disciplina = Disciplina::create([
            'nombre' => 'Musculación',
            'descripcion' => 'Sala de pesas',
            'estado' => true,
        ]);

        $formA = FormularioSolicitud::create([
            'numero_formulario' => 'SOL-2026-0001',
            'id_disciplina' => $disciplina->id,
            'id_usuario' => $this->clienteA->id,
            'estado' => 'pendiente',
        ]);

        $formB = FormularioSolicitud::create([
            'numero_formulario' => 'SOL-2026-0002',
            'id_disciplina' => $disciplina->id,
            'id_usuario' => $this->clienteB->id,
            'estado' => 'pendiente',
        ]);

        $pagoA = BoletaPago::create([
            'numero_boleta' => 'PAG-2026-0001',
            'monto' => 50,
            'metodo_pago' => 'Caja Campus',
            'estado' => 'pendiente',
            'id_formulario' => $formA->id,
        ]);

        $pagoB = BoletaPago::create([
            'numero_boleta' => 'PAG-2026-0002',
            'monto' => 50,
            'metodo_pago' => 'Caja Campus',
            'estado' => 'pendiente',
            'id_formulario' => $formB->id,
        ]);

        $insA = BoletaInscripcion::create([
            'numero_boleta' => 'INS-2026-0001',
            'fecha_inscripcion' => now()->toDateString(),
            'fecha_inicio' => now()->toDateString(),
            'fecha_fin' => now()->addDays(30)->toDateString(),
            'monto' => 50,
            'estado' => 'activo',
            'disciplina' => 'Musculación',
            'id_usuario' => $this->clienteA->id,
            'id_disciplina' => $disciplina->id,
        ]);

        $insB = BoletaInscripcion::create([
            'numero_boleta' => 'INS-2026-0002',
            'fecha_inscripcion' => now()->toDateString(),
            'fecha_inicio' => now()->toDateString(),
            'fecha_fin' => now()->addDays(30)->toDateString(),
            'monto' => 50,
            'estado' => 'activo',
            'disciplina' => 'Musculación',
            'id_usuario' => $this->clienteB->id,
            'id_disciplina' => $disciplina->id,
        ]);

        Sanctum::actingAs($this->clienteA);

        // Listados aislados
        $this->assertEquals([$formA->id], collect($this->getJson('/api/formulario-solicitudes')->assertOk()->json('data'))->pluck('id')->all());
        $this->assertEquals([$pagoA->id], collect($this->getJson('/api/boletas-pago')->assertOk()->json('data'))->pluck('id')->all());
        $this->assertEquals([$insA->id], collect($this->getJson('/api/boletas-inscripcion')->assertOk()->json('data'))->pluck('id')->all());

        // Detalle propio OK, detalle ajeno 403
        $this->getJson("/api/formulario-solicitudes/{$formA->id}")->assertOk();
        $this->getJson("/api/formulario-solicitudes/{$formB->id}")->assertStatus(403);

        $this->getJson("/api/boletas-pago/{$pagoA->id}")->assertOk();
        $this->getJson("/api/boletas-pago/{$pagoB->id}")->assertStatus(403);

        $this->getJson("/api/boletas-inscripcion/{$insA->id}")->assertOk();
        $this->getJson("/api/boletas-inscripcion/{$insB->id}")->assertStatus(403);

        // QR propio OK, QR ajeno 403
        $this->getJson("/api/boletas-inscripcion/{$insA->id}/qr")->assertOk();
        $this->getJson("/api/boletas-inscripcion/{$insB->id}/qr")->assertStatus(403);

        // No puede crear solicitud para cliente B ni boleta de pago sobre solicitud de cliente B
        $this->postJson('/api/formulario-solicitudes', [
            'numero_formulario' => 'SOL-2026-9999',
            'id_disciplina' => $disciplina->id,
            'id_usuario' => $this->clienteB->id,
        ])->assertStatus(403);

        $this->postJson('/api/boletas-pago', [
            'numero_boleta' => 'PAG-2026-9999',
            'monto' => 50,
            'metodo_pago' => 'Caja Campus',
            'id_formulario' => $formB->id,
        ])->assertStatus(403);

        // Staff (recepcionista y administrador) puede ver y generar QR de cualquier cliente
        Sanctum::actingAs($this->recepcionista);
        $this->getJson("/api/formulario-solicitudes/{$formB->id}")->assertOk();
        $this->getJson("/api/boletas-pago/{$pagoB->id}")->assertOk();
        $this->getJson("/api/boletas-inscripcion/{$insB->id}")->assertOk();
        $this->getJson("/api/boletas-inscripcion/{$insB->id}/qr")->assertOk();
    }

    public function test_aislamiento_en_historial_clinico_detalles_y_antecedentes(): void
    {
        $histA = Historial::create([
            'id_usuario' => $this->clienteA->id,
            'fecha_apertura' => now()->toDateString(),
            'observaciones_generales' => 'Historial A',
        ]);

        $histB = Historial::create([
            'id_usuario' => $this->clienteB->id,
            'fecha_apertura' => now()->toDateString(),
            'observaciones_generales' => 'Historial B',
        ]);

        Sanctum::actingAs($this->clienteA);

        // Solo lista su propio historial
        $this->assertEquals([$histA->id], collect($this->getJson('/api/historiales')->assertOk()->json('data'))->pluck('id')->all());

        // No puede insertar detalle ni antecedente en el historial de cliente B
        $this->postJson('/api/detalle-historial', [
            'id_historial' => $histB->id,
            'peso' => 75.5,
            'altura' => 1.78,
        ])->assertStatus(403);

        $this->postJson('/api/antecedentes', [
            'id_historial' => $histB->id,
            'fuma' => false,
            'enfermedades_cronicas' => 'Ninguna',
        ])->assertStatus(403);

        // Sí puede insertar detalle y antecedente en su propio historial
        $this->postJson('/api/detalle-historial', [
            'id_historial' => $histA->id,
            'peso' => 70.0,
            'altura' => 1.75,
        ])->assertStatus(201);

        $this->postJson('/api/antecedentes', [
            'id_historial' => $histA->id,
            'fuma' => false,
            'enfermedades_cronicas' => 'Ninguna',
        ])->assertStatus(201);
    }

    public function test_aislamiento_en_documentacion_digital(): void
    {
        $tipo = TipoDocumento::create([
            'nombre' => 'Carnet de Identidad',
            'obligatorio' => true,
            'estado' => true,
        ]);

        $docA = Documento::create([
            'id_usuario' => $this->clienteA->id,
            'id_tipo_documento' => $tipo->id,
            'archivo_url' => '/storage/documentos/a.pdf',
        ]);

        $docB = Documento::create([
            'id_usuario' => $this->clienteB->id,
            'id_tipo_documento' => $tipo->id,
            'archivo_url' => '/storage/documentos/b.pdf',
        ]);

        Sanctum::actingAs($this->clienteA);

        $this->assertEquals([$docA->id], collect($this->getJson('/api/documentos')->assertOk()->json('data'))->pluck('id')->all());
        $this->deleteJson("/api/documentos/{$docB->id}")->assertStatus(403);
        $this->deleteJson("/api/documentos/{$docA->id}")->assertOk();
    }
}

