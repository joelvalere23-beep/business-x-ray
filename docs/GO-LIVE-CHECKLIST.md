# Preparación para publicar y cobrar

## Funciones implementadas en el repositorio

- [x] Análisis HTTPS de una página pública, evidencia y límites.
- [x] Alta, verificación, inicio de sesión, cierre de sesión y recuperación con tokens de un solo uso.
- [x] Sesiones revocables guardadas en PostgreSQL; password hashing con bcrypt.
- [x] Informes asociados al propietario, borrado individual/total, exportación JSON y borrado de cuenta.
- [x] Cuotas mensuales con reserva concurrente y expiración para análisis interrumpidos.
- [x] Límite distribuido por PostgreSQL con claves seudonimizadas cuando la base de datos está configurada.
- [x] Búsqueda Google Places (New) y conectores autenticados de lectura a Search Console y Analytics.
- [x] Tokens de Google cifrados con AES-256-GCM; comprobación `state` y desconexión/revocación.
- [x] Stripe Checkout, portal, impuestos automáticos y webhook HMAC con idempotencia.
- [x] Precios piloto visibles como EUR: Gratis 3, Pro 19/mes, Equipo 49/mes.
- [x] Salud del servidor informa si base de datos, correo, facturación, OAuth y Places están configurados.
- [x] Borradores comerciales, de privacidad y de condiciones identifican explícitamente los campos por validar.

## Bloqueadores que requieren acceso del propietario a cuentas externas

- [ ] Proveedor PostgreSQL de producción, TLS, backups probados, región, credenciales y ejecución de `npm run db:init`.
- [ ] Variables secretas seguras: `JWT_SECRET`, `RATE_LIMIT_SECRET`, `TOKEN_ENCRYPTION_KEY`; guardarlas únicamente en el gestor de secretos del hosting.
- [ ] Dominio de correo verificado en Resend; `RESEND_API_KEY`, `EMAIL_FROM` y pruebas de entrega y rebote.
- [ ] Stripe activo: productos y precios recurrentes exactos en EUR, cuenta y datos fiscales del vendedor, Stripe Tax, webhook `POST /api/billing/webhook`, clave de firma, prueba de pagos, impagos, cancelación, portal y reembolso.
- [ ] Proyecto Google Cloud: Places API (New) y facturación/cuotas; API key restringida por IP/servicio y `GOOGLE_PLACES_API_KEY`.
- [ ] OAuth Google: consentimiento y verificación según scopes, orígenes HTTPS de producción, URI exacta de retorno, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y política de revocación.
- [ ] Definir URL pública definitiva en `APP_URL` y `API_URL`, HTTPS, DNS, correo y soporte.
- [ ] Elegir entidad responsable y completar con abogado los borradores `PRIVACY-NOTICE-DRAFT.md` y `TERMS-DRAFT.md`, política de cancelación, impuestos y reembolsos.
- [ ] Confirmar proveedores, regiones, DPA, transferencias, periodos de logs y obligaciones de conservación/borrado.
- [ ] Verificar atribución, almacenamiento permitido, cuotas y facturación de Google Places; el código no guarda contenido de Places.
- [ ] Revisión independiente de seguridad y abuso (SSRF, CSRF, XSS, webhooks, autorización entre cuentas), accesibilidad, respaldo/restauración y carga.
- [ ] Definir `ADMIN_EMAILS` con cuentas autorizadas y `CONSULTATION_TO_EMAIL` verificado en Resend; ejecutar pruebas de entrega, rebote y acceso admin.
- [ ] Preparar canal humano de soporte, tiempos de respuesta, respuesta a incidentes, alertas, monitoreo y página de estado.
- [ ] Probar un piloto con clientes objetivo; validar si €19/€49 y los límites propuestos sostienen costes reales.

## Despliegue

1. Copia `.env.example` a `.env` solo en desarrollo local, o define cada clave directamente en el hosting. No subas secretos.
2. Ejecuta `npm ci`, luego `npm run db:init` con `DATABASE_URL` de producción, y `npm run build`.
3. Configura primero Stripe y Google en modo de prueba; usa cuentas de prueba y una URL temporal HTTPS para webhooks y callbacks.
4. Verifica `/api/health`, registro y entrega de correo, límite de análisis, aislamiento de dos cuentas, exportación, borrado, OAuth y ciclos del webhook.
5. Configura `ADMIN_EMAILS` y `CONSULTATION_TO_EMAIL`; activa cobros y el registro público únicamente después de completar los bloqueadores y revisar que `services.*` informa los servicios necesarios.

Una respuesta saludable de `/api/health` solo indica presencia y conexión técnica básica de servicios. No reemplaza una prueba de pago, correo, acceso autorizado a datos ni revisión de producción.
