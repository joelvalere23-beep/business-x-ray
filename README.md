# Business X-Ray

Aplicación web en español e inglés para analizar señales públicas de hasta cinco páginas HTML del mismo sitio, encontrar fichas de empresas, guardar informes y consultar datos propios autorizados de Google. La puntuación solo mide señales observables en las páginas consultadas; no mide la salud del negocio.

## Funcionalidad

- Análisis HTTPS real con evidencia, fecha, fuente y límites; controles de SSRF, tamaño, tiempo y frecuencia.
- Registro, verificación de correo, inicio/cierre de sesión, restablecimiento de contraseña y sesiones revocables.
- Historial local para invitados y almacenamiento PostgreSQL con aislamiento por usuario, exportación y borrado para cuentas.
- Planes piloto y cuotas mensuales: Gratis (3), Pro (30) y Equipo (150); precios propuestos de 0, 19 y 49 EUR/mes.
- Búsqueda de negocios en Google Places API (New).
- OAuth Google con tokens de actualización cifrados y permisos de solo lectura para Search Console y Analytics.
- Stripe Checkout, portal de cliente, impuestos automáticos y sincronización de suscripción con webhook firmado.
- Borrado de cuenta, revocación de Google, recuperación y aviso de salud de proveedores.

## Desarrollo local

Necesitas Node.js 20.19+ o 22.12+ y npm.

```powershell
npm ci
Copy-Item .env.example .env
```

Edita `.env`. El análisis básico por URL funciona sin base de datos. Para probar cuentas, informes en la nube y planes, configura PostgreSQL y después:

```powershell
npm run db:init
npm run dev
```

Abre `http://localhost:5173`. El backend corre en `http://localhost:8787`. En desarrollo, el enlace de verificación y recuperación se muestra en el propio diálogo si Resend no está configurado. No uses ese modo de enlace en producción.

Para servir la aplicación compilada junto con todas las rutas del backend:

```powershell
npm run start:standalone
```

El comando compila y sirve en `http://localhost:3000` (o en el puerto de `PORT`). `npm run build` solo compila el cliente web. `npm run db:init` aplica el esquema PostgreSQL e intenta migrar cualquier token Google legado a almacenamiento cifrado antes de quitar la columna antigua.

## Proveedores externos

Consulta `.env.example` y [GO-LIVE-CHECKLIST.md](docs/GO-LIVE-CHECKLIST.md) para configurar PostgreSQL, correo Resend, Stripe, Google OAuth y Google Places. Sin credenciales, la interfaz indica qué conexión falta; no simula pagos ni datos privados.

El estado verificado, los pasos de publicación y los trabajos pendientes se mantienen en [ESTADO-Y-OPERACIONES.md](docs/ESTADO-Y-OPERACIONES.md). PageSpeed Insights admite la variable opcional `GOOGLE_PAGESPEED_API_KEY`; sus resultados pueden no estar disponibles.

## Tutorial y documentación organizada

- [Centro de documentación](docs/README.md)
- [Tutorial paso a paso](docs/TUTORIAL.md)
- [Vídeo tutorial público](https://www.businessxray.es/assets/business-x-ray-tutorial.mp4)
- [Vídeo fuente en GitHub](docs/assets/business-x-ray-tutorial.mp4)
- [Guion del vídeo](docs/TUTORIAL-VIDEO-SCRIPT.md)
- [Historial de cambios](CHANGELOG.md)
- [Handoff completo para Antigravity](ANTIGRAVITY-HANDOFF.md)
- [Prompt de continuación para Antigravity](ANTIGRAVITY-PROMPT.md)
- [Diario de operaciones](docs/OPERATIONS-JOURNAL.md)

Para regenerar el vídeo de tarjetas:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/create-tutorial.ps1
```

## Mercado y límites

El piloto propone España y microempresas de servicios, con precios experimentales en EUR. La propuesta requiere validación con usuarios. Consulta [COMMERCIAL-PILOT.md](docs/COMMERCIAL-PILOT.md), [PRODUCT-REQUIREMENTS.md](docs/PRODUCT-REQUIREMENTS.md), [SECURITY-PRIVACY.md](docs/SECURITY-PRIVACY.md) y [GO-LIVE-CHECKLIST.md](docs/GO-LIVE-CHECKLIST.md).

Los documentos legales son borradores y no están listos para publicar: falta confirmar responsable, jurisdicciones, proveedores, contratos, impuestos, cancelación, devoluciones y revisión jurídica. La checklist enumera las dependencias externas y operativas que el código no puede resolver por sí solo.
