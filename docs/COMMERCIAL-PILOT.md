# Decisión comercial del piloto (propuesta para validar)

## Mercado inicial

- **País inicial:** España; interfaz en español, precios en EUR.
- **Usuario inicial:** propietarios y responsables de microempresas de servicios que necesitan revisar presencia web y rendimiento de búsqueda.
- **Alcance del informe:** una página pública por análisis; la búsqueda de fichas usa Google Places API (New). Search Console y Analytics solo se consultan en propiedades a las que el titular otorgó acceso de lectura.
- **Expansión:** validar idioma, precios, soporte, reglas de privacidad y costes antes de abrir otros países.

La elección permite fijar formatos y moneda para el piloto. No demuestra ajuste de mercado; hay que entrevistar a usuarios y observar conversiones antes de adoptar estos precios como definitivos.

## Planes de prueba

| Plan | Precio orientativo | Límite mensual | Oferta |
| --- | ---: | ---: | --- |
| Prueba gratis | 0 EUR | 2 análisis | Informe público básico e exportación JSON |
| Pro | 19,99 EUR/mes | 30 análisis | 12 módulos con alcance ampliado |
| Business | 49,99 EUR/mes | 300 análisis | Todos los módulos y integraciones disponibles |
| Enterprise | 99,99 EUR/mes | Sin límite práctico | Todos los módulos y asistencia personalizada |

Los importes no incluyen impuestos hasta que Stripe Tax esté configurado y probado para cada ubicación. Los precios de Stripe deben ser recurrentes, mensuales, en EUR, y sus IDs deben corresponder a estos planes. El acceso a Google Search Console y Analytics se limita en el backend a planes Pro/Business activos. El historial cloud y exportación están disponibles para cuentas gratuitas durante el piloto.

## Métrica y límites

La puntuación actual mide completitud observable del HTML de una sola página. No es una puntuación de viabilidad, ingresos, reputación general, valor, riesgo ni salud financiera. Los datos Google se muestran como fuente separada y no se mezclan en la puntuación.

## Proveedores habilitados

- **Análisis web:** consulta HTTPS directa con controles anti SSRF.
- **Búsqueda de negocios:** Google Places API (New), limitada a cinco coincidencias y presentada como resultados de Google. No persistimos contenido de Places en la base de datos. Revisa las condiciones y atribuciones vigentes antes de publicar la búsqueda.
- **Datos propios:** OAuth de Google con permisos de solo lectura para Search Console y Analytics. Solo se guardan tokens de actualización cifrados; los resultados solicitados se devuelven al usuario y no se guardan como informes privados automáticamente.
- **Correo:** Resend para verificación y recuperación. Los correos de producción solo deben enviarse desde un dominio verificado.
- **Suscripciones:** Stripe Checkout y portal de facturación, webhooks firmados y precios creados por el negocio.

## Decisiones aún necesarias

1. Validar segmento, país y precios con clientes potenciales.
2. Elegir razón social, domicilio, contacto de privacidad y soporte.
3. Contratar proveedores y límites de coste; habilitar Stripe Tax para las jurisdicciones atendidas.
4. Completar documentos legales con asesoría y definir reembolsos, cancelaciones y soporte real.
