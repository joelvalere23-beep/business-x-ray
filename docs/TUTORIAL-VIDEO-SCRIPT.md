# Guion del vídeo tutorial

Duración objetivo: 2 minutos.

## 0:00-0:12 — Presentación

“Business X-Ray es una plataforma para convertir señales públicas de una empresa en un diagnóstico trazable, con cuentas reales y almacenamiento PostgreSQL.”

## 0:12-0:30 — Preparación

Mostrar:

- Repositorio GitHub.
- `npm ci`.
- Copiar `.env.example` a `.env`.
- Variables sin mostrar valores ni secretos.

## 0:30-0:48 — Desarrollo

Mostrar:

- `npm run db:init`
- `npm run dev`
- `http://localhost:5173`

Explicar que el analizador básico puede funcionar sin base de datos, pero las cuentas requieren PostgreSQL.

## 0:48-1:05 — Cuenta

Mostrar:

- Nombre.
- Nombre de empresa opcional.
- Verificación por correo.
- Inicio de sesión.
- Google Sign-In.
- GitHub Sign-In cuando esté configurado.

## 1:05-1:24 — Diagnóstico

Mostrar una URL HTTPS real.

Explicar:

- Hasta cinco páginas.
- Evidencia pública.
- Robots y sitemap.
- PageSpeed cuando responda.
- Limitaciones explícitas.

## 1:24-1:42 — Guardar y desplegar

Mostrar:

- Guardar informe.
- Exportar JSON.
- `npm test`.
- `npm run build`.
- `git push`.
- `npx vercel --prod --yes`.

## 1:42-2:00 — Producción y próximos pasos

Mostrar `https://www.businessxray.es` y `/api/health`.

Cerrar:

“Cada cambio debe probarse, documentarse y guardarse. Stripe puede esperar; la integridad, las copias y las cuentas reales van primero.”

## Grabación recomendada

Usar OBS Studio o el compañero de pantalla de Windows. Mostrar la terminal y el navegador en 1080p, ocultar variables y datos personales, y exportar como MP4 H.264 con subtítulos en español.

El archivo generado automáticamente por `scripts/create-tutorial.ps1` es una versión visual basada en tarjetas. Puede sustituirse por una grabación real de la pantalla sin cambiar el enlace del repositorio.
