<?php

namespace App\Policies;

use App\Models\PlanAlimentacion;
use App\Models\Usuario;

class PlanAlimentacionPolicy
{
    private function canManage(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? 'cliente'));

        return in_array($rol, ['administrador', 'instructor'], true);
    }

    public function viewAny(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? ''));

        return $rol !== 'recepcionista';
    }

    public function view(Usuario $user, PlanAlimentacion $plan): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? ''));

        if ($rol === 'recepcionista') {
            return false;
        }

        return $this->canManage($user) || (int) $plan->id_usuario === (int) $user->id;
    }

    public function create(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? ''));

        return in_array($rol, ['administrador', 'instructor', 'cliente']);
    }

    public function update(Usuario $user): bool
    {
        return $this->canManage($user);
    }

    public function delete(Usuario $user): bool
    {
        return $this->canManage($user);
    }
}
