# Guía de inicio

## Requisitos
- Node.js LTS
- npm

## Instalar y arrancar
Desde la raíz del repositorio:

```bash
npm install
npm run dev
```

Vite muestra la dirección local, normalmente `http://localhost:5173`.

## Compilar y previsualizar

```bash
npm run build
npm run preview
```

## Estado funcional actual
- La interfaz y los menús funcionan en escritorio y móvil.
- El análisis por URL/nombre y el cuestionario del negocio propio producen informes demostrativos.
- El informe permite abrir detalles ilustrativos, marcar prioridades como hechas y descargar un JSON.
- Se puede cambiar el idioma de la interfaz entre español e inglés.
- Los datos viven solo en el estado de la sesión del navegador y no se envían a servicios externos.
- La búsqueda real, lectura de sitios, IA, cuentas, persistencia, pagos e integraciones todavía no están conectados.

## Estructura
- `apps/web`: aplicación React + TypeScript + Vite.
- `packages/shared`: contratos, validaciones y lógica común (pendiente de implementar).
- `ai-engine`: análisis asistido y explicable (pendiente de implementar).
- `database`: esquema y migraciones (pendiente de implementar).
- `integrations`: conectores externos (pendientes de implementar).
- `docs`: especificaciones, decisiones y guías.

No añadas credenciales ni datos empresariales reales al repositorio.
