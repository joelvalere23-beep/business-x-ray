# Arquitectura

## Aplicación

- `apps/web`: React/Vite, análisis, historial local, cuentas, búsqueda de lugares, precios e informes de Google.
- `apps/web/src/server/analyze-site.mjs`: extracción en servidor de HTML HTTPS con resolución DNS fijada, bloqueo de destinos no públicos, sin redirecciones, límites de tamaño y tiempo.
- `api/server.ts`: Express API de cuentas, sesión, correo, informes, cuotas, pagos, búsqueda Google Places, Google OAuth y consultas autorizadas a GSC/GA4.
- `api/standalone.ts`: sirve el build estático y Express desde un solo proceso; Vite proxya la API durante el desarrollo.
- `database/schema.sql`: PostgreSQL para usuarios, sesiones, enlaces de correo de un uso, negocios, informes, cuotas, reservas, tokens cifrados, suscripciones, clientes Stripe, webhooks y límites distribuidos.
- `api/init-db.ts`: inicializa el esquema; si hay tokens Google guardados en la antigua columna sin cifrar, los cifra con la clave configurada antes de quitar la columna.
- `integrations/`: configuraciones de Google, Places, correo y Stripe implementadas en las rutas de API.

## Identidad y acceso

El usuario se valida con bcrypt (coste 12) y correo verificado. La sesión dura siete días en una cookie HttpOnly/SameSite=Lax y está respaldada por una fila revocable de PostgreSQL. Restablecer contraseña revoca las sesiones. Tokens de correo son aleatorios, guardados como SHA-256 y vencen en una hora. En producción, el registro requiere base de datos, secreto fuerte de sesión y correo transaccional.

Las rutas de informes filtran todas las lecturas, cambios y eliminaciones por el ID de propietario verificado. Tokens Google usan AES-256-GCM por fila, con nonce y etiqueta de autenticación; la clave vive solo en la configuración del servidor. El cliente no recibe tokens de Google.

## Cuotas y abusos

La tabla de reservas evita que dos consultas simultáneas sobrepasen el límite mensual. El contador solo se confirma cuando el análisis termina correctamente; las reservas vencen al cabo de dos minutos. Los límites por IP se guardan usando hashes de claves y vencen a las 24 horas cuando PostgreSQL está habilitado. El analizador mantiene además un freno en memoria por instancia.

## Fuentes

- La web consultada ve una solicitud del servidor. No se guarda HTML ni URL de análisis en la base de datos. Con una sesión válida, el informe completo sí se persiste para poder mostrar historial; el usuario puede exportarlo o borrarlo.
- Places busca hasta cinco fichas públicas bajo su API. Los resultados no se guardan como datos de Business X-Ray.
- OAuth Google solicita únicamente `analytics.readonly` y `webmasters.readonly`. Las rutas de listados y consultas aplican las credenciales de la sesión iniciada y devuelven una fecha y fuente. Las métricas se muestran separadas del puntaje técnico.
- Stripe Checkout recauda pagos y el portal gestiona suscripciones. Un webhook con firma HMAC, ventana temporal y deduplicación sincroniza estado, plan e impagos. El servidor no recibe números de tarjeta.
- Resend entrega verificación y recuperación por email.

## Mercado

La propuesta de piloto está en [COMMERCIAL-PILOT.md](COMMERCIAL-PILOT.md). Segmento y precios son supuestos por validar. El alcance del puntaje no cambió: siete señales observables de una única página, no la salud general de la empresa.

## Despliegue

Vercel sirve el front-end y redirige API a Express. El despliegue no incluye los proveedores ni secretos. La checklist de producción y requisitos externos está en [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md). Los documentos legales son borradores, no políticas definitivas.
