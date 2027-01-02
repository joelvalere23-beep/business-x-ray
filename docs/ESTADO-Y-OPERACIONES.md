# Estado y operaciones

Actualizado: 15 de diciembre de 2026. Este documento distingue lo implementado de lo que falta verificar. No incluir contraseñas, tokens, claves ni datos personales de clientes en el repositorio.

## Servicio y arquitectura

- Dominio público: https://www.businessxray.es/; el dominio raíz redirige a www. Hosting: Vercel. Código fuente: repositorio Git del proyecto.
- Cliente React/Vite en `apps/web`; API Express en `api/server.ts`; analizador público en `apps/web/src/server/analyze-site.mjs`; esquema PostgreSQL en `database/schema.sql`.
- Neon/PostgreSQL, Resend, Google OAuth/Places y Stripe de prueba se configuraron previamente. `/api/health` indicó que los servicios estaban configurados, pero no demuestra que funcionen todos los recorridos.
- El análisis consulta hasta cinco páginas HTML, intenta obtener robots, sitemap y PageSpeed, y presenta señales observables. No proporciona un diagnóstico financiero ni garantiza cobertura completa. PageSpeed puede fallar o estar limitado por cuota. La clave opcional se configura como `GOOGLE_PAGESPEED_API_KEY` en el gestor de secretos de Vercel, sin subirla a Git.
- El sitemap de la aplicación enumera únicamente la portada; no añadir páginas legales hasta que existan y estén aprobadas. `robots.txt` apunta al sitemap público.

## Qué falta implementar o verificar

- Probar en producción robots y sitemap después de cada despliegue, incluyendo contenido, tipo de respuesta y que el analizador los detecta. Los sondeos no hacen actualmente una auditoría exhaustiva de todas las URL de un sitemap ni siguen índices de sitemap.
- Google Search Console y GA4 tienen endpoints de lectura con autorización y plan de pago, pero la interfaz aún no permite seleccionar propiedades ni incorporar sus métricas al informe. Comprobar consentimiento, verificación de Google y cuentas de prueba antes de anunciar esta capacidad como terminada.
- Verificar PageSpeed con y sin clave, cuotas, costes, límites de tiempo y datos realmente disponibles; no confundir resultados de laboratorio con métricas de campo. La ausencia de respuesta no demuestra un problema del sitio analizado.
- Completar y probar de extremo a extremo registro, entrega y verificación de correo, recuperación, inicio y cierre de sesión, análisis, historial, exportación y borrado. No asumir que una ruta API ya tiene una interfaz completa.
- Los doce módulos son una presentación de la visión del producto; varias tarjetas solo navegan a vistas existentes y no son motores independientes. Completar y validar cada módulo antes de prometer sus funciones. No inferir datos internos o financieros sin fuentes autorizadas.
- Mantener Stripe en test. Verificar checkout, webhook, suscripción, renovación, impago, cancelación, portal e impuestos con cuentas de prueba. Activar cobros reales solo tras completar requisitos legales, fiscales, de seguridad y soporte.
- Completar identidad del responsable, contacto, jurisdicción, políticas, contratos con proveedores y revisión jurídica antes de publicar los borradores legales. Preparar accesibilidad, respaldo y restauración probados, monitorización, alertas, soporte, límites de gasto y revisión de seguridad independiente.
- La interfaz y varios documentos históricos pueden contener afirmaciones o contadores desactualizados. Revisarlos contra resultados reales durante cada entrega; no presentar una disponibilidad parcial como producto terminado.

## Base de datos y recuperación

La aplicación ya usa PostgreSQL en Neon. Mantener el proveedor actual evita una migración innecesaria; PostgreSQL permite migrar a otro proveedor cuando se necesite. No existe almacenamiento ilimitado, disponible y gratuito garantizado para siempre.

Según las tarifas oficiales consultadas el 15/12/2026, Neon Free anuncia 1 GB de PostgreSQL por proyecto, 100 CU-horas de cómputo y 5 GB de transferencia pública por proyecto al mes. Agotar cómputo o transferencia suspende el cómputo hasta el siguiente periodo; superar almacenamiento bloquea escrituras. La ventana anunciada de historial es de seis horas, sujeta a límites. Las copias programadas son de pago y los snapshots pueden generar cargos; confirmar plan, precios y configuración actuales antes de activarlos. Supabase Free anuncia 500 MB y pausa proyectos tras una semana de inactividad. Son condiciones sujetas a cambios, no garantías de continuidad.

La disponibilidad de la base no es una copia independiente ni una memoria completa de lo que hace el producto. Las cuentas e informes guardados se almacenan en PostgreSQL; los resultados de GA4 y Search Console no se guardan automáticamente. Definir qué información se conserva, durante cuánto tiempo y con qué consentimiento; respetar la eliminación de datos personales, también en la política de copias.

El 15/12/2026, la pantalla de recuperación de la rama principal mostró una ventana de historial de seis horas y el estado «No snapshots, no schedule set». No se ha comprobado ninguna copia externa ni se ha probado una restauración. Se requiere un destino seguro independiente y una política de retención antes de configurar copias automáticas.

Pasos pendientes para protección real:

1. Verificar en la consola de Neon la organización, el plan, consumo, límites, región y protección efectiva de la base de producción. No cambiar el plan ni activar funciones de pago sin aprobación.
2. Elegir un destino de copias independiente, privado y cifrado, con coste y retención conocidos. Nunca guardar copias ni credenciales en Git, ni usar un repositorio público como respaldo de datos de clientes.
3. Configurar una exportación PostgreSQL coherente, protegida y programada a ese destino; añadir alertas de fallo y de capacidad. Confirmar que el destino, la clave de cifrado y su recuperación no dependen solamente de la misma cuenta del proveedor.
4. Restaurar periódicamente en una base aislada y comprobar esquema y datos sin modificar producción. Documentar la fecha y el resultado sin incluir información personal. Las copias no están verificadas hasta que se haya realizado una restauración de prueba.
5. Revisar consumo y disponibilidad regularmente, y preparar un presupuesto y procedimiento de migración o ampliación antes de llegar al límite. Los servicios gratuitos pueden cambiar sus condiciones.

Fuentes: [precios de Neon](https://neon.com/pricing), [recuperación y snapshots de Neon](https://neon.com/docs/introduction/backup-restore), [precios de Supabase](https://supabase.com/pricing).

## Publicación y comprobación

1. Revisar cambios y ejecutar `npm test` y `npm run build` desde la raíz. La prueba de análisis incluida depende de acceso a Internet.
2. Comprobar las variables necesarias en Vercel sin imprimir sus valores. Instalar dependencias con `npm ci` cuando sea necesario; no guardar secretos en archivos versionados.
3. Publicar con el proyecto Vercel correcto y comprobar `https://www.businessxray.es/`, `/api/health`, `/robots.txt` y `/sitemap.xml`. Comprobar también el contenido y no solo el código HTTP.
4. Probar los recorridos afectados con cuentas y datos de prueba, sin cargos reales. Registrar fecha, entorno, resultado y limitaciones, sin datos sensibles.
5. Revisar `git status` y guardar los cambios y la documentación en el repositorio mediante el flujo de revisión y publicación acordado. Un despliegue no equivale por sí solo a un commit o a un push.

## Copia local de base de datos

Con PostgreSQL y `pg_dump` instalados, puede crearse una copia custom sin incluir datos sensibles en Git:

```powershell
$env:DATABASE_URL = "postgresql://..."
& scripts/backup-database.ps1
```

El archivo se guarda en `.backups/`. Esta copia no sustituye un destino independiente, cifrado, ni prueba de restauración en una base aislada.

## Alta y proveedores de identidad

El registro por correo guarda nombre, correo, contraseña cifrada y nombre de empresa opcional. El correo debe verificarse antes del inicio de sesión. El usuario queda identificado por su nombre en la sesión y en la barra lateral.

Google Sign-In requiere `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_LOGIN_REDIRECT_URI`. La ruta de callback debe registrarse exactamente en Google Cloud: `https://www.businessxray.es/api/auth/google/callback` para producción.

GitHub Sign-In requiere crear una OAuth App y configurar `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `GITHUB_REDIRECT_URI`; en producción el callback es `https://www.businessxray.es/api/auth/github/callback`. GitHub debe entregar un correo verificado y principal.

Las cuentas sociales se verifican automáticamente por el proveedor. Si el correo ya existe, se actualiza el perfil y se crea una sesión PostgreSQL normal. No se usan contraseñas para cuentas sociales.

## Registro de cambios

- 15/12/2026: se publicó robots y sitemap propios, se conectó «Nuevo análisis» al analizador real y se corrigieron los tipos de contenido de los sondeos. En producción, robots y sitemap respondieron HTTP 200 y el analizador local detectó ambos. PageSpeed no devolvió datos en esa prueba. `npm test` pasó 3 pruebas y la compilación pasó. No se han verificado copias de seguridad ni restauraciones.
- 16/12/2026: el panel de acceso usa el flujo completo de registro, verificación, recuperación y restablecimiento. El registro guarda nombre personal y nombre de empresa opcional. Se añadieron callbacks reales de Google Sign-In y GitHub, sujetos a credenciales OAuth externas. `npm test` pasó 3 pruebas y el cliente web compiló.