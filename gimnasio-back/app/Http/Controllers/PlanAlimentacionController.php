<?php

namespace App\Http\Controllers;

use App\Actions\Nutricion\CreatePlanAlimentacionAction;
use App\Actions\Nutricion\ListarPlanesAlimentacionAction;
use App\DTOs\Nutricion\CreatePlanAlimentacionDTO;
use App\Http\Requests\Nutricion\CreatePlanAlimentacionRequest;
use App\Models\PlanAlimentacion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PlanAlimentacionController extends Controller
{
    public function index(Request $request, ListarPlanesAlimentacionAction $action): JsonResponse
    {
        Gate::authorize('viewAny', PlanAlimentacion::class);
        $planes = $action->execute($request->user());

        return response()->json([
            'message' => 'Planes de alimentación listados exitosamente',
            'data' => $planes,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $plan = PlanAlimentacion::with(['usuario', 'detalles'])->findOrFail($id);
        Gate::authorize('view', $plan);

        return response()->json([
            'message' => 'Detalle del plan de alimentación obtenido exitosamente',
            'data' => $plan,
        ]);
    }

    public function store(CreatePlanAlimentacionRequest $request, CreatePlanAlimentacionAction $action): JsonResponse
    {
        Gate::authorize('create', PlanAlimentacion::class);

        $authUser = $request->user();
        if (! $authUser->puedeGestionarEntrenamiento() && (int) $request->validated('id_usuario') !== (int) $authUser->id) {
            return response()->json([
                'message' => 'Solo puedes crear planes de alimentación para tu propia cuenta.',
            ], 403);
        }

        $dto = CreatePlanAlimentacionDTO::fromRequest($request);
        $plan = $action->execute($dto);

        return response()->json([
            'message' => 'Plan de alimentación creado exitosamente',
            'data' => $plan,
        ], 201);
    }

    public function destroy(int $id): JsonResponse
    {
        Gate::authorize('delete', PlanAlimentacion::class);
        $plan = PlanAlimentacion::findOrFail($id);
        $plan->delete();

        return response()->json([
            'message' => 'Plan de alimentación eliminado exitosamente',
        ]);
    }
}
