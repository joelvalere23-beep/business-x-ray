# Puesta en marcha

## Análisis web básico

1. Requiere Node.js 20.19+ o 22.12+ y npm.
2. Desde la raíz ejecuta `npm ci` y `npm run dev`.
3. Abre `http://localhost:5173` y analiza una URL HTTPS pública.

El análisis funciona sin cuenta y conserva informes solo en el navegador.

## Activar cuentas, historial y límites

1. Copia `.env.example` a `.env` y configura un PostgreSQL accesible por TLS en `DATABASE_URL`.
2. Genera secretos independientes para sesión, rate limit y cifrado. `TOKEN_ENCRYPTION_KEY` debe ser exactamente 32 bytes codificados en Base64.
3. Ejecuta `npm run db:init` para crear/migrar tablas.
4. Arranca `npm run dev` y comprueba `/api/health`.
5. Registra una cuenta: en desarrollo sin correo, el diálogo devuelve un enlace local para verificarla. En producción, verifica el dominio y configura Resend.

Los informes de cuentas se sincronizan con la nube y se aíslan por propietario. La cuota mensual se reserva de forma concurrente, y las consultas completadas se cuentan en el plan. Los intentos fallidos no consumen cuota; las reservas interrumpidas vencen en dos minutos.

## Activar búsqueda y fuentes privadas

- Google Places: habilita Places API (New), facturación y límites en un proyecto Google Cloud, crea una clave restringida y establece `GOOGLE_PLACES_API_KEY`.
- Google Analytics/Search Console: crea credencial OAuth web, configura `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, la URI exacta `GOOGLE_REDIRECT_URI` y una clave de cifrado. Autoriza los scopes de solo lectura y prueba la conexión con una cuenta de prueba.
- Los datos devueltos por Google no se mezclan en la puntuación web; se consultan y se presentan como una fuente separada.

## Activar suscripciones

En Stripe crea planes recurrentes mensuales en EUR con IDs `STRIPE_PRICE_PRO` (19,99 EUR), `STRIPE_PRICE_BUSINESS` (49,99 EUR) y `STRIPE_PRICE_ENTERPRISE` (99,99 EUR). La prueba gratuita permite 2 análisis mensuales. Configura Stripe Tax, Checkout, portal y webhooks firmados para `/api/billing/webhook`; establece `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET`. Prueba alta, pago, renovación, impago, cancelación, cambio de plan y borrado antes de publicar.

## Servir versión compilada

`npm run start:standalone` compila y sirve la web y API desde Express en el puerto 3000. Para desarrollo normal usa Vite + Express con `npm run dev`.

## Producción

Revisa [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md). El proyecto aún necesita cuentas y credenciales de los proveedores, hosting y dominio definitivos, revisión de obligaciones legales, backups y monitoreo operativos, pruebas de servicio con credenciales, y revisión independiente antes de vender.
