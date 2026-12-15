# Aviso de privacidad — borrador para revisión

> **No publicar este borrador como aviso legal definitivo.** Antes del lanzamiento, reemplaza cada campo entre corchetes, confirma los proveedores realmente contratados, establece las bases legales aplicables y solicita revisión de un abogado de privacidad para cada país atendido.

**Responsable:** pendiente de razón social y datos registrales definitivos. **Sitio:** businessxray.es. **Correo de privacidad:** pendiente de crear una dirección dedicada. **Última actualización:** 15 de diciembre de 2026.

**Borrador operativo:** no publicar hasta completar razón social, domicilio, NIF/registro, correo de privacidad, jurisdicción y revisión legal.

## Qué datos se procesan

- **Análisis público sin cuenta:** la URL indicada y la respuesta HTML pública se procesan en memoria en el backend para extraer señales. El servidor de análisis no guarda la URL ni el HTML en su base de datos. El proveedor de alojamiento puede procesar registros técnicos de red según su configuración.
- **Cuenta:** nombre, correo, hash de contraseña, verificación, sesiones y preferencias necesarias para proporcionar el servicio. Las contraseñas se guardan como hashes bcrypt, no en texto legible.
- **Informes con cuenta:** la URL, evidencias extraídas, puntuación de completitud, fecha y límites se guardan en la base de datos asociados al usuario. Los informes de usuarios sin cuenta permanecen en almacenamiento local del navegador hasta que se borren.
- **Google:** si el usuario conecta su cuenta, se solicitan permisos de solo lectura de Google Search Console y Google Analytics. El token de actualización se almacena cifrado en la base de datos; los resultados solicitados se devuelven al usuario y no se guardan automáticamente como informes.
- **Búsqueda de negocios:** el nombre y la ubicación se envían a Google Places API (New). La aplicación muestra resultados de ficha y no los persiste en la base de datos.
- **Facturación:** el pago se procesa mediante Stripe Checkout. Business X-Ray no recibe el número completo de tarjeta. Conserva el identificador de Stripe, el plan, el estado de suscripción y el periodo de vigencia.
- **Correo:** Resend envía verificación de cuenta y recuperación de contraseña.

## Para qué se usan

Proporcionar análisis, guardar y exportar informes de la cuenta, administrar acceso y planes, consultar fuentes autorizadas por el usuario, evitar abuso, dar soporte y cumplir obligaciones legales. El informe de una página pública no representa una evaluación integral ni una decisión automatizada sobre una persona o empresa.

## Bases legales propuestas

El responsable debe confirmar con asesoría la base jurídica aplicable. Pueden ser necesarias la ejecución del contrato para operar la cuenta y suscripción, el consentimiento para conexiones opcionales de Google, el cumplimiento de obligaciones fiscales y una evaluación documentada de interés legítimo para seguridad. No reutilices estos datos para publicidad o entrenamiento de IA sin una evaluación y aviso específicos.

## Retención y controles

- Los informes se conservan hasta que el usuario los borre o cierre la cuenta; los informes locales pueden borrarse desde el navegador.
- Las sesiones duran hasta siete días y se revocan al cerrar sesión o restablecer la contraseña.
- Los enlaces de verificación y recuperación vencen en una hora y se almacenan mediante hashes.
- Las reservas de análisis vencidas se limpian al procesar nuevas solicitudes; los límites técnicos eliminan buckets con más de 24 horas.
- Los eventos procesados de Stripe y los documentos fiscales pueden necesitar retenciones mayores por obligación legal; configurar y documentar su purga antes del lanzamiento.
- Las conexiones de Google permanecen hasta desconectar o eliminar la cuenta. Desconectar solicita revocar el token a Google y borra el token cifrado local.

## Destinatarios y transferencias

Proveedores actuales identificados: Vercel (hosting/API), Neon Postgres (base de datos), Resend (correo transaccional), Stripe (pagos y suscripciones), Google OAuth/Analytics/Search Console/Places (integraciones opcionales) y Hostinger (registro/DNS). Debe confirmarse la región de ejecución y contratos de encargado, transferencia internacional y retención de registros antes del lanzamiento comercial.

## Derechos, contacto y reclamaciones

El usuario puede exportar informes y datos de cuenta desde ajustes, desconectar Google y solicitar eliminación de cuenta. Para ejercer otros derechos o contactar al responsable, usa [correo de privacidad]. Indica el procedimiento y autoridad supervisora competente después de confirmar el país del responsable y el mercado.

## Seguridad y cambios

Se aplican hash de contraseñas, sesiones HttpOnly/SameSite, cifrado AES-256-GCM de tokens de Google, controles de acceso por propietario y límites de abuso. Ninguna medida elimina todos los riesgos. Describir incidentes y notificaciones según requisitos legales aplicables. Este aviso debe actualizarse cuando cambien proveedores, finalidades o tiempos de retención.
