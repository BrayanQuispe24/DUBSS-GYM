---
trigger: always_on
---

# Protocolo de Memoria Persistente (Obsidian Vault)

Tienes acceso directo a la bóveda de Obsidian del proyecto en la ruta `C:\Users\brayan\Documents\Chamba\Taller de grado\DUBSS-GYM-OB` (también vinculada dentro del workspace en `./docs-vault`). Úsala como memoria externa para ahorrar tokens y mantener continuidad entre sesiones.

## 1. Al iniciar una tarea (Lectura quirúrgica)
- **NUNCA** leas toda la bóveda ni hagas búsquedas globales innecesarias.
- Lee primero `C:\Users\brayan\Documents\Chamba\Taller de grado\DUBSS-GYM-OB\_INDEX.md` y `C:\Users\brayan\Documents\Chamba\Taller de grado\DUBSS-GYM-OB\CONTEXT_ACTUAL.md`.
- Abre únicamente las notas enlazadas mediante `[[wikilinks]]` que estén directamente relacionadas con los archivos o módulos que vas a modificar.

## 2. Al finalizar una implementación (Actualización incremental)
Cada vez que completes una funcionalidad, refactorización o decisión técnica:
1. **Crea o actualiza una nota atómica** en `modulos/` o `arquitectura/` con frontmatter YAML (`tags`, `updated`, `status`) y enlaces `[[wikilinks]]` hacia notas relacionadas para mantener el grafo conectado.
2. **Actualiza `CONTEXT_ACTUAL.md`** reemplazando el estado anterior por el progreso actual, archivos clave tocados y el siguiente paso inmediato (mantén este archivo por debajo de 80 líneas).
3. Si creaste una nota nueva, **regístrala en `_INDEX.md`** en una sola línea descriptiva.

