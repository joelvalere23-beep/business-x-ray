# Guía de inicio

## Estado actual
La carpeta contiene la estructura y el plan inicial de BUSINESS X-RAY. La aplicación todavía no está implementada; primero se definirá el piloto y se construirá un prototipo navegable.

## Antes de desarrollar
1. Lee `README.md`, `MASTER-PLAN.md` y los documentos de `docs/`.
2. Decide el sector y los países piloto, los problemas prioritarios y las fuentes de datos.
3. Confirma idiomas, presupuesto y si el piloto requiere cuenta e historial.
4. Define el stack técnico a partir del flujo validado.

## Cuando exista configuración local
- Usa Node.js LTS y npm si se confirma el stack web previsto.
- Copia `.env.example` a `.env` y añade solo credenciales de desarrollo necesarias.
- Nunca incluyas secretos ni datos reales de empresas en el repositorio.

## Estructura
- `apps/web`: interfaz y rutas.
- `packages/shared`: contratos, validaciones y lógica común.
- `ai-engine`: análisis asistido y explicable.
- `database`: esquema y migraciones.
- `integrations`: conectores externos.
- `docs`: especificaciones y guías.
- `public`: recursos estáticos.
