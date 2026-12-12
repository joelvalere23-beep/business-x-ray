# BUSINESS X-RAY

Plataforma para analizar un negocio y convertir sus datos en un diagnóstico claro, prioridades y acciones concretas.

## Aplicación web

El primer prototipo interactivo está en `apps/web`. Incluye una vista de resumen, análisis guiado, informes guardados durante la sesión, prioridades accionables, exportación JSON y selector de idioma español/inglés.

Los informes actuales son demostrativos. No se consultan sitios, motores de búsqueda ni fuentes externas; el diseño identifica los datos ficticios para no presentarlos como un análisis real.

## Requisitos

- Node.js LTS
- npm

## Arranque local

Desde la carpeta del repositorio:

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` en el navegador. Para generar una versión de producción:

```bash
npm run build
npm run preview
```

Consulta [la guía de inicio](docs/GETTING-STARTED.md), [el plan maestro](MASTER-PLAN.md) y el resto de la documentación en `docs/`.
