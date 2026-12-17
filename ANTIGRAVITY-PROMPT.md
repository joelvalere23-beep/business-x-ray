# Prompt de continuación para Antigravity

Continúa el proyecto Business X-Ray desde este repositorio:

- Repositorio: https://github.com/joelvalere23-beep/business-x-ray.git
- Rama: main
- Producción: https://www.businessxray.es/
- Handoff: ANTIGRAVITY-HANDOFF.md

Objetivo:

1. Mantener la interfaz Stitch y hacer que cada vista y módulo sea realmente funcional.
2. No usar datos ficticios ni reportes genéricos reutilizados.
3. El usuario pega una URL, elige un módulo y recibe hallazgos distintos según la fuente consultada.
4. Conectar GSC/GA4/Places a una interfaz seleccionable y trazable.
5. Separar hechos públicos, datos privados autorizados, inferencias y recomendaciones.
6. Completar cuenta, informes, facturación test, seguridad, privacidad y restauración.
7. Probar en local y producción después de cada cambio.
8. Guardar cada cambio verificable en Git y documentarlo.

Prioridades:

1. Auditoría completa de páginas y módulos: estado vacío, carga, éxito, error y repetición.
2. 12 módulos con comportamientos reales y contenido diferente.
3. Identidad de usuario persistente y sin caché incorrecta.
4. GSC/GA4 con propiedades reales.
5. Financial Intelligence solo con datos autorizados por el propietario.
6. Voice Assistant solo con proveedor real aprobado.
7. Copias independientes y restauración probada.
8. Legal, soporte, Stripe live y monitoreo.

Reglas:

- No introducir secretos en el repositorio.
- No reemplazar datos no disponibles por valores inventados.
- No hacer afirmaciones financieras o de competencia sin fuente.
- Mantener SSRF, CSRF, cookies, cifrado y aislamiento por usuario.
- Ejecutar `npm ci`, `npm test` y `npm run build` antes de publicar.
- Verificar `health`, robots, sitemap, cuenta, módulos y Google OAuth en producción.
- Guardar el resultado y las limitaciones en el diario de operaciones.
