# Seguridad y privacidad

## Salvaguardas implementadas

- Análisis de una URL HTTPS en el servidor con resolución DNS validada y fijada, bloqueo de IP privadas/reservadas, rechazo de redirecciones, solo HTML, máximo 1 MB y timeout de 12 segundos.
- Las URL y el HTML no se guardan en la base de datos del analizador. La página de destino recibe una conexión desde la infraestructura donde corre Business X-Ray.
- JSON de entrada limitado a 1 MB; consultas SQL parametrizadas y validación de datos con Zod.
- Contraseñas con bcrypt cost 12. Email obligatorio verificado antes del login. Enlaces de verificación/recuperación aleatorios de un uso, hash SHA-256 y vigencia de una hora.
- Cookie de sesión HttpOnly, SameSite=Lax, Secure en producción, token firmado con emisor/audiencia y fila revocable de siete días en PostgreSQL. Restablecer contraseña elimina las sesiones activas.
- Rutas con datos de cuenta confirman sesión activa y filtran por ID de propietario. Exportación, eliminación de informes y borrado de cuenta se implementan.
- Google refresh token cifrado AES-256-GCM con nonce/etiqueta únicos; solo se solicita lectura a GSC/GA4. Se desconecta y solicita revocar a Google.
- Origen comprobado en las solicitudes mutantes; límite por base compartida usando hash con secreto del servidor y reservas de cuota que evitan concurrencia y caducan tras dos minutos.
- Stripe verifica firma de webhook HMAC y tolerancia de tiempo; checkout usa Stripe alojado. No se procesan números de tarjeta en la aplicación.
- CSP, frame denial, nosniff, referrer policy, HSTS y Permissions-Policy en el despliegue Vercel.
- Health endpoint muestra disponibilidad de base, correo, facturación, OAuth y Places sin revelar claves.

## Datos y retención

Los informes de cuentas contienen URL pública y fragmentos del HTML observado para habilitar el historial; se conservan hasta que el usuario los borre o elimine la cuenta. Las copias locales de usuarios autenticados se quitan de localStorage al iniciar sesión y al cerrar sesión. Los informes de invitado quedan en el navegador.

El registro por correo guarda nombre, correo, hash de contraseña, estado de verificación y sesión. La tabla de tokens de Google guarda token cifrado; al desconectar, se intenta revocar la autorización externa y se borra el token. Stripe conserva el cliente, suscripción e IDs de precios; su plataforma procesa los datos de pago. Places no persiste el contenido retornado. Los resultados de Analytics y Search Console se devuelven al usuario y no se guardan automáticamente.

Los logs internos no deben incluir URL, HTML, contraseña, token, correo ni datos del informe. Los proveedores de infraestructura pueden procesar metadatos de solicitud según su propia configuración y contrato. El responsable debe confirmar regiones, logs, subprocesadores, contratos, bases jurídicas, derechos y tiempos legales con asesoría.

## Requisitos para despliegue

- Base PostgreSQL con TLS, backups cifrados y restauración probada. Usa un usuario de aplicación limitado, nunca superusuario.
- `JWT_SECRET` y `RATE_LIMIT_SECRET`: valores aleatorios separados de al menos 32 caracteres.
- `TOKEN_ENCRYPTION_KEY`: 32 bytes aleatorios codificados en Base64, almacenados solo en el gestor de secretos. Cambiarla sin un plan de re-cifrado invalida el acceso a conexiones existentes; define rotación y recuperación antes de operación estable.
- `APP_URL` exacto con HTTPS. Google redirect y dominios verificados deben coincidir exactamente.
- Resend con dominio verificado; Stripe en modo test antes de live; claves de Places restringidas a servicio/IP, cuota y presupuesto.
- Alertas, respuesta a incidentes, limitación del proveedor, monitorización de errores y pruebas aisladas de autorización entre cuentas.

## Límites aún por revisar

La tabla de límites por IP está centralizada si PostgreSQL está configurado; el freno dentro de `analyze-site.mjs` todavía es por instancia y sirve de protección complementaria. Los límites de la app no impiden que una persona cree identidades o cambie de IP. Requiere WAF/bot management, monitorización y análisis de abuso antes de abrir tráfico público.

La implementación no sustituye una auditoría: aún se debe revisar SSRF/DNS, CSRF, XSS, webhooks, idempotencia, autorización, secretos, dependencias, abuso de API pagadas, compatibilidad con proveedores y derechos legales en la infraestructura/mercados concretos. Los documentos `PRIVACY-NOTICE-DRAFT.md` y `TERMS-DRAFT.md` son plantillas no aprobadas para publicación.
