<?php

namespace App\Http\Controllers;

use App\Actions\Historial\CreateAntecedenteAction;
use App\DTOs\Historial\CreateAntecedenteDTO;
use App\Http\Requests\Historial\CreateAntecedenteRequest;
use App\Models\Antecedente;
use App\Models\Historial;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class AntecedenteController extends Controller
{
    public function store(CreateAntecedenteRequest $request, CreateAntecedenteAction $action): JsonResponse
    {
        Gate::authorize('create', Antecedente::class);
        $dto = CreateAntecedenteDTO::fromRequest($request);

        $historial = Historial::findOrFail($dto->id_historial);
        if ((int) $historial->id_usuario !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'Solo puedes registrar antecedentes médicos en tu propio historial clínico.',
            ], 403);
        }

        $antecedente = $action->execute($dto);
        return response()->json(['message' => 'Antecedente médico registrado exitosamente', 'data' => $antecedente], 201);
    }
}
