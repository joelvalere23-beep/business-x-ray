# Requisitos del producto — BUSINESS X-RAY

## Visión
Ayudar a explorar un negocio o mejorar el propio mediante un diagnóstico comprensible, interactivo y basado en evidencia.

## Usuarios
- Personas que evalúan o investigan una empresa.
- Propietarios, emprendedores y equipos que desean detectar y priorizar mejoras.

## Mercados y sectores
- Alcance deseado: multisectorial e internacional, incluyendo Europa y América Latina y del Norte.
- Estrategia inicial: limitar el piloto a un sector y uno o dos mercados para poder validar datos, idioma y calidad.
- Idiomas: producto multilingüe; confirmar idiomas y orden de lanzamiento. Español e inglés son candidatos iniciales.

## Formas de iniciar
1. **Empresa pública:** URL o búsqueda por nombre, sector y ubicación, con confirmación de identidad.
2. **Negocio propio:** cuestionario y, en fases posteriores, importaciones o conexiones consentidas.

## Resultado de análisis
El informe debe incluir:
- Resumen ejecutivo y cobertura del análisis.
- Hallazgos priorizados, con explicación, evidencia y fuente.
- Fecha de consulta y distinción entre hechos, cálculos, inferencias y recomendaciones.
- Confianza o calidad de evidencia y una indicación explícita cuando no hay datos suficientes.
- Acciones concretas con impacto esperado y esfuerzo estimado, marcados como estimaciones.
- Vista interactiva, adaptable a móvil y escritorio.

## Requisitos funcionales iniciales
- El usuario puede introducir URL o buscar un negocio.
- El sistema solicita ubicación/contexto cuando hay empresas homónimas.
- El usuario puede aportar información propia y corregirla antes del análisis.
- Cada señal conserva procedencia y fecha.
- El informe permite revisar el detalle de evidencia y las limitaciones.
- El usuario puede guardar y retomar informes según el modelo de cuenta que se decida.
- Interfaz preparada para traducciones, formatos regionales, monedas y zonas horarias.
- Monetización prevista mediante suscripción; precios y límites pendientes.

## Funcionalidad habilitada en la base comercial

- Análisis real de una URL HTTPS, búsqueda opcional de ficha por Google Places (New) y datos privados de Google con OAuth de solo lectura y solo para suscripción Pro/Business activa.
- Registro con verificación de correo, recuperación, sesiones revocables, informes en nube aislados por propietario, cuotas, exportación y borrado.
- Suscripciones con Stripe Checkout/portal, actualización de estado por webhook y Stripe Tax.
- Mercado piloto propuesto: España, microempresas de servicios, EUR. Prueba gratuita: 2 análisis; Pro: 30 por 19,99 EUR/mes; Business: 300 por 49,99 EUR/mes; Enterprise: sin límite práctico y asistencia personalizada por 99,99 EUR/mes.

La implementación no sustituye la validación del mercado ni la configuración de credenciales de proveedores. Ver [COMMERCIAL-PILOT.md](COMMERCIAL-PILOT.md) y [GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md).

## No funcionales
- Privacidad por diseño, control de acceso y minimización de datos.
- Accesibilidad y diseño responsive.
- Límites de uso y medición de coste por análisis.
- Registro operativo sin exponer secretos ni datos empresariales sensibles.
- Robustez ante fuentes no disponibles, bloqueadas o ambiguas.

## Fuera del MVP
- Diagnóstico exhaustivo de cualquier sector basado únicamente en una URL.
- Consultar datos privados sin autorización.
- Decisiones automáticas de alto impacto.
- Integraciones masivas antes de validar el flujo principal.

## Criterios de aceptación para el prototipo
- Una persona puede completar un análisis de demostración sin ayuda externa.
- Puede identificar qué datos son hechos y cuáles son inferencias.
- Puede abrir la fuente y entender por qué aparece cada hallazgo.
- Puede distinguir cobertura baja y falta de evidencia de una evaluación positiva.
- El flujo se entiende en móvil y escritorio y permite cambiar idioma en la demo.

## Decisiones pendientes
Razón social y contacto de soporte/privacidad, validación de precios y segmento, presupuesto de APIs, documentos legales por jurisdicción, regiones de alojamiento/backup y autorizaciones de Google/Stripe.
