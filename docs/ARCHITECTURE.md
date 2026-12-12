# Arquitectura

## Stack del prototipo
- **Web:** React 18, TypeScript y Vite.
- **Componentes e iconos:** React y Lucide.
- **Datos del prototipo:** estado en memoria del navegador; no se envían a proveedores externos.
- **Despliegue:** pendiente de elegir.

## Estructura
- `apps/web`: interfaz, navegación y flujo de análisis.
- `packages/shared`: contratos, tipos, validaciones y lógica reutilizable (pendiente).
- `ai-engine`: orquestación de análisis asistidos por IA (pendiente; las respuestas deberán citar evidencia).
- `database`: esquema, migraciones y políticas de acceso (pendiente).
- `integrations`: adaptadores de búsqueda y proveedores de datos (pendientes).
- `docs`: especificaciones, decisiones y guías.
- `public`: recursos estáticos.

## Límites actuales
El formulario produce una vista de demostración y no consulta la URL o el nombre introducido. El informe está marcado con datos ficticios. El prototipo no contiene backend, autenticación, persistencia, búsqueda externa, extracción web, IA ni pagos.

## Próximo paso técnico
Definir la primera fuente pública aprobada y el contrato de un análisis verificable antes de conectar extracción o generación asistida. Mantener proveedores aislados tras adaptadores y hacer que cada conclusión incluya fuente, fecha, cobertura y límites.
