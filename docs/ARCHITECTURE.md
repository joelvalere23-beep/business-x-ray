# Arquitectura

## Estructura
- `apps/web`: interfaz web y rutas de la aplicación.
- `packages/shared`: tipos, validaciones y lógica reutilizable.
- `ai-engine`: orquestación de análisis asistidos por IA.
- `database`: esquema, migraciones y datos de desarrollo.
- `integrations`: conectores externos y sus adaptadores.
- `docs`: especificaciones y guías del producto.
- `public`: recursos estáticos públicos.

## Límites
La interfaz no debe contener secretos ni lógica de acceso directo a proveedores. Las integraciones deben validar entradas y minimizar los datos transferidos. El motor de análisis debe devolver resultados trazables a sus fuentes.
