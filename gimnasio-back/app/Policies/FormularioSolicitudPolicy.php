<?php

namespace App\Policies;

use App\Models\FormularioSolicitud;
use App\Models\Usuario;

class FormularioSolicitudPolicy
{
    private function canView(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? 'cliente'));

        return $rol !== 'instructor';
    }

    private function isStaff(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? 'cliente'));

        return in_array($rol, ['administrador', 'recepcionista'], true);
    }

    public function viewAny(Usuario $user): bool
    {
        return $this->canView($user);
    }

    public function view(Usuario $user, FormularioSolicitud $formulario): bool
    {
        if ($this->isStaff($user)) {
            return true;
        }

        return $this->canView($user) && (int) $formulario->id_usuario === (int) $user->id;
    }

    public function create(Usuario $user): bool
    {
        $user->loadMissing('rol');
        $rol = mb_strtolower($user->rol ? $user->rol->nombre : ($user->tipo_usuario ?? 'cliente'));

        return $rol === 'cliente';
    }

    public function update(Usuario $user): bool
    {
        return $this->isStaff($user);
    }

    public function delete(Usuario $user): bool
    {
        return $this->isStaff($user);
    }
}
