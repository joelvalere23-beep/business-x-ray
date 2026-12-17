# Historial de cambios

Todos los cambios publicados y verificables se registran aquí.

## 17 de diciembre de 2026

- Se creó el handoff completo para Antigravity, con repositorio, arquitectura, estado real, limitaciones y criterios de aceptación.


- Se verificó la sesión pública de Joel Valera y el listado completo de 12 módulos.
- Website Scanner ejecutó un informe real sobre `https://www.businessxray.es` y mostró 10 señales con prioridades y limitaciones.

## 16 de diciembre de 2026

- Se corrigió la recarga de identidad de cuenta y el estado se limpia al cambiar de módulo.
- Se verificó en producción que Joel Valera aparece como usuario, Website Scanner ejecuta un informe y Digital X-Ray abre una vista sin resultados anteriores.


- Se incorporó el panel completo de cuentas: registro, verificación de correo, inicio de sesión, recuperación y restablecimiento.
- Se añadió el nombre personal y el nombre de empresa opcional al perfil.
- Se implementaron rutas reales de Google Sign-In y GitHub Sign-In.
- Se añadieron callbacks OAuth, sesiones PostgreSQL y respuestas claras de proveedor externo.
- Se dejó Stripe únicamente en modo de prueba.
- Se publicó la aplicación en `https://www.businessxray.es`.
- Se documentaron Google, GitHub, la base de datos, PageSpeed y los límites conocidos.
- Se verificaron 3 pruebas y la compilación web.

## 15 de diciembre de 2026

- Se añadió el flujo “Nuevo análisis” conectado al analizador real.
- Se publicaron `robots.txt` y `sitemap.xml`.
- Se incorporaron sitemap, robots y PageSpeed al análisis público.
- Se creó el resumen ejecutivo y las categorías prioritarias.
- Se confirmó que el despliegue público responde HTTP 200.
- Se identificaron los riesgos de recuperación y falta de copias independientes en Neon.

## Cambios previos

- Integración de Stitch y workspace de 12 módulos.
- PostgreSQL Neon, Resend, Google OAuth/Places y Stripe test.
- Dominio público, redirección raíz y API Express.
- Análisis HTTPS con controles SSRF y límites de tamaño, tiempo y frecuencia.
