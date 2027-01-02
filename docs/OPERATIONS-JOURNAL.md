# Diario de operaciones

Añade una entrada breve después de cada revisión, despliegue o cambio externo.

## Formato

```text
Fecha:
Entorno: local / preview / producción
Cambio:
Prueba ejecutada:
Resultado:
Commit:
Despliegue:
Pendiente:
Datos o secretos incluidos: ninguno
```

## 2 de enero de 2027

```text
Entorno: Google Cloud y producción
Cambio: se añadieron usuario de prueba, scopes readonly de Analytics/Search Console, Branding con soporte y dominio businessxray.es, y rutas públicas /privacidad y /terminos.
Prueba ejecutada: npm test, typecheck backend y npm run build.
Resultado: Google Analytics API, Analytics Data API, Analytics Admin API y Search Console API figuran habilitadas; 4 pruebas aprobadas y build correcto.
Pendiente: despliegue final de las rutas legales y prueba real de OAuth con el usuario administrador.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local
Cambio: se añadió memoria persistente del asistente por cuenta autenticada y informe, con carga de hasta 100 mensajes al reabrir el chat.
Prueba ejecutada: npm test, typecheck backend y npm run build.
Resultado: 4 pruebas aprobadas, backend tipado y compilación correcta.
Pendiente: desplegar y comprobar carga/persistencia con una sesión real.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local y producción
Cambio: se añadieron formulario de contacto real, enlaces de correo y WhatsApp, opiniones moderadas almacenadas en PostgreSQL y acceso Google Analytics/Search Console sin bloqueo de pago para el administrador joelvalere23@gmail.com.
Prueba ejecutada: npm test, typecheck backend, npm run build y prueba directa de Gemini.
Resultado: 4 pruebas aprobadas; compilación correcta; Gemini respondió aiPowered=true; variables de administrador y consultas configuradas en Vercel production.
Pendiente: confirmar el correo adicional de Hostinger y aprobar manualmente las opiniones antes de mostrar nuevas reseñas.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local
Cambio: se separaron 4 planes comerciales: Prueba gratuita con 2 análisis, Pro 19,99 EUR, Business 49,99 EUR y Enterprise 99,99 EUR con asistencia personalizada.
Prueba ejecutada: npm test y npm run build.
Resultado: 4 pruebas aprobadas y compilación correcta con backend, tarjetas y cuotas actualizadas.
Pendiente: crear los cuatro productos/precios en Stripe y desplegar después de validar la facturación.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local
Cambio: Ajustes completados con edición persistente de nombre y empresa, selección de idioma, reinicio de consentimiento, estado y desconexión de Google y cierre de sesión.
Prueba ejecutada: npm test y npm run build.
Resultado: 4 pruebas aprobadas y compilación de cliente/API correcta.
Pendiente: despliegue y prueba de cuenta real para editar perfil.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local
Cambio: se añadieron controles explícitos de disponibilidad de pagos, aviso de consentimiento esencial, script de copia PostgreSQL y documentación de restauración pendiente.
Prueba ejecutada: npm test, npm run build y docker compose config.
Resultado: 4 pruebas aprobadas; compilación aprobada; Docker Compose válido con PostgreSQL 16 enlazado únicamente a 127.0.0.1.
Pendiente: destino externo cifrado, restauración aislada, aprobación legal, credenciales externas y pruebas con cuentas reales.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local y producción
Cambio: se añadió historial de conversación al asistente Gemini y se corrigió la validación de fechas de GA4. La clave se configuró como secreto de producción en Vercel y el modelo confirmado fue gemini-3.5-flash-lite.
Prueba ejecutada: npm test, npm run build, despliegue con Vercel, /api/health, /robots.txt, /sitemap.xml y /api/ai/chat.
Resultado: 4 pruebas aprobadas; compilación aprobada; despliegue READY aliased a https://www.businessxray.es; salud activa; Gemini respondió aiPowered=true.
Pendiente: revocar la clave que quedó expuesta en el chat y reemplazarla por una clave nueva en Vercel; completar Google OAuth/Places y documentación/legal antes del lanzamiento comercial.
Datos o secretos incluidos: ninguno
```

```text
Entorno: local (sandbox sin red)
Cambio: endurecimiento SSRF IPv4/IPv6, validación financiera estricta, esquema PostgreSQL para consultation_requests y webhook_events.payload, limpieza de textos/copys conservadores, variables ADMIN_EMAILS y CONSULTATION_TO_EMAIL documentadas en .env.example.
Prueba ejecutada: npm run build, tsc --noEmit (web y backend), pruebas unitarias offline de analyze-site.test.mjs.
Resultado: compilación y typecheck sin errores; 3 pruebas offline de SSRF/URL aprobadas; la prueba en vivo contra example.com falló por falta de acceso DNS/red en el entorno local aislado.
Pendiente: ejecutar npm test completo con red, aplicar database/schema.sql en PostgreSQL y desplegar/verificar en producción cuando corresponda.
Datos o secretos incluidos: ninguno
```

## 17 de diciembre de 2026

```text
Cambio: comprobación final de cuenta y análisis interactivo en producción.
Prueba ejecutada: sesión /api/auth/me, 12 módulos, Website Scanner sobre businessxray.es.
Resultado: Joel Valera aparece como usuario; 12 módulos cargan; Website Scanner produjo informe con 10 señales y prioridades.
Bundle publicado: index-DJrMOl9w.js.
Dominio: https://www.businessxray.es.
Datos o secretos incluidos: ninguno.
```

## 16 de diciembre de 2026

```text
Cambio: actualización en vivo de cuenta y aislamiento de informes por módulo.
Prueba ejecutada: /api/auth/me, 12 tarjetas, Website Scanner y cambio a Digital X-Ray.
Resultado: sesión 200 con Joel Valera; Website Scanner produjo informe; Digital X-Ray abrió una vista limpia sin el informe anterior.
Bundle publicado: index-DJrMOl9w.js.
Dominio: https://www.businessxray.es.
Commit: f3225cc.
Datos o secretos incluidos: ninguno.
```


```text
Cambio: módulos diferenciados, navegador Chromium real y datos privados conectados.
Prueba ejecutada: npm test, npm run build y POST /api/analyze/module con example.com.
Resultado: módulo 01 devolvió 10 señales relacionadas y categorías propias.
Chromium: Playwright y Chromium instalados para páginas que requieren JavaScript, con reglas SSRF públicas.
Privado: endpoints GSC/GA4 existentes; interfaz de propiedades y datos; reseñas públicas de Google Places; datos financieros autorizados por propietario.
Pendiente real: Voice Assistant requiere proveedor telefónico, módulos financieros requieren importación verificada y GA4/GSC requieren propiedad y plan autorizados.
Datos o secretos incluidos: ninguno.
```


```text
Cambio: Google OAuth Sign-In y redirect URI de producción.
Prueba ejecutada: inicio directo en https://www.businessxray.es/api/auth/google/start.
Resultado: Google mostró el selector de cuentas y Business X-Ray completó el callback.
Cuenta verificada: Joel Valera, joelvalere23@gmail.com.
API: /api/auth/me respondió 200 con plan free y sesión PostgreSQL activa.
Callback registrado: https://www.businessxray.es/api/auth/google/callback.
Datos o secretos incluidos: ninguno.
```

```text
Cambio: panel completo de cuentas, nombre de empresa, Google Sign-In y GitHub Sign-In.
Prueba ejecutada: npm test y npm run build.
Resultado: 3 pruebas aprobadas y compilación correcta.
Git: 1fdea6f.
Despliegue: https://www.businessxray.es.
Resultado público: raíz HTTP 200, salud 200 y base de datos activa.
Google: redirección OAuth 302 confirmada.
GitHub: implementación publicada; credenciales OAuth pendientes.
Pendiente: configurar GitHub OAuth, Search Console, GA4 y copias independientes.
Datos o secretos incluidos: ninguno.
```

## 15 de diciembre de 2026

```text
Cambio: sitemap, robots, PageSpeed y diagnóstico ejecutivo.
Prueba ejecutada: npm test y npm run build.
Resultado: 3 pruebas aprobadas y despliegue listo.
Robots: HTTP 200.
Sitemap: HTTP 200.
PageSpeed: no devolvió datos en la prueba.
Pendiente: completar la interfaz autorizada de GA4/Search Console y PageSpeed.
Datos o secretos incluidos: ninguno.
```
