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

## 16 de diciembre de 2026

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
