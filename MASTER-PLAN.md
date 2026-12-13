# Plan maestro — BUSINESS X-RAY

## 1. Visión

BUSINESS X-RAY ayuda a personas emprendedoras, profesionales y equipos a entender cómo funciona una empresa, detectar problemas y oportunidades, y convertir el diagnóstico en un plan de mejora priorizado. Debe servir a negocios de cualquier sector y poder usarse en Europa, América Latina y el resto de América.

## 2. Idea de producto

El usuario podrá iniciar un análisis de dos formas:

1. **Analizar una empresa existente:** pegar una URL o buscar una empresa por nombre, sector y ubicación. El sistema revisará únicamente información pública accesible y mostrará sus fuentes.
2. **Analizar un negocio propio:** completar un cuestionario y, más adelante, conectar o importar fuentes de datos con consentimiento explícito.

El resultado será un informe interactivo con perfil del negocio, señales observadas, posibles problemas, oportunidades, nivel de confianza, evidencias y próximos pasos. Se diferenciarán claramente los hechos públicos, la información aportada por el usuario, las inferencias y las recomendaciones.

## 3. Usuarios y mercados

- **Usuarios:** personas que exploran un negocio y propietarios/equipos que quieren mejorarlo.
- **Sectores:** visión amplia y multisectorial. El MVP debe empezar con un flujo general y escoger un sector inicial para validar profundidad y calidad.
- **Geografía:** Europa y América, con expansión internacional.
- **Idiomas:** experiencia multilingüe; español e inglés como candidatos para el primer lanzamiento. Confirmar idiomas adicionales y orden de prioridad.
- **Acceso:** modelo combinado, con una experiencia gratuita limitada y planes de suscripción por definir.

## 4. Propuesta de valor

“Entiende qué frena a un negocio, por qué importa y qué hacer después, con un diagnóstico claro y respaldado por evidencia.” El producto no debe presentar una puntuación opaca como diagnóstico suficiente: cada conclusión requiere explicación, fuente o datos de entrada y límites conocidos.

## 5. Alcance propuesto del MVP

### Incluido
- Sitio web adaptable a móvil y escritorio.
- Inicio de análisis por URL y búsqueda básica de empresa.
- Cuestionario para negocio propio, inicialmente sin integraciones bancarias ni contables.
- Informe interactivo con categorías configurables: presencia digital, claridad de oferta, experiencia del cliente, reputación pública y oportunidades visibles.
- Hallazgos priorizados por impacto, urgencia y confianza, con evidencia y acciones sugeridas.
- Español e inglés, preparado para añadir otros idiomas.
- Cuenta, historial básico y límites de uso según plan, si se valida que son necesarios para el piloto.
- Avisos claros sobre datos públicos, fecha de consulta, cobertura, incertidumbre y limitaciones.

### Fuera del primer MVP
- Prometer diagnóstico completo de cualquier empresa usando solo una URL.
- Acceso a datos privados sin autorización del titular.
- Decisiones automáticas de crédito, empleo, seguros o elegibilidad.
- Integraciones extensas con CRM, bancos, contabilidad o redes sociales antes de validar el flujo central.
- Cobertura garantizada de todos los sectores, países e idiomas desde el primer día.

## 6. Flujo principal

1. El usuario elige “analizar una empresa” o “analizar mi negocio”.
2. Introduce URL o nombre, sector y ubicación; el sistema confirma la entidad para evitar confusiones.
3. La aplicación explica qué fuentes consultará y qué cobertura puede ofrecer.
4. Se recopila información permitida o se solicitan datos adicionales al propietario.
5. El motor calcula señales y genera hallazgos con fuentes, fecha, confianza y limitaciones.
6. El usuario revisa un resumen y abre el informe detallado.
7. El usuario guarda, exporta o comparte el informe según permisos y plan.
8. El informe ofrece acciones priorizadas y permite volver a medir cambios posteriormente.

## 7. Principios de producto y confianza

- Trazabilidad de cada dato y conclusión.
- Separación visual entre hechos, inferencias, estimaciones y recomendaciones.
- Indicadores de cobertura y confianza; “sin datos suficientes” es un resultado válido.
- Consentimiento y control del titular para datos privados e integraciones.
- Minimización, retención limitada, exportación y eliminación de datos.
- Lenguaje práctico y comprensible, sin prometer resultados comerciales.
- Diseño accesible, adaptable a regiones, monedas, formatos y husos horarios.

## 8. Arquitectura prevista

- `apps/web`: aplicación web y experiencia de análisis.
- `packages/shared`: contratos, tipos, validaciones y lógica común.
- `ai-engine`: orquestación de análisis, síntesis y generación explicable; nunca fuente única de hechos.
- `database`: esquema, migraciones y políticas de acceso.
- `integrations`: búsqueda y proveedores de datos, aislados tras adaptadores.
- `docs`: decisiones, requisitos, seguridad, operaciones y guía de desarrollo.

La selección final de framework, proveedor de base de datos, autenticación, alojamiento, búsqueda y modelos de IA queda pendiente de una decisión técnica informada por el MVP y el presupuesto.

## 9. Monetización

Suscripción como dirección elegida. Propuesta para validar: plan gratuito con pocos análisis y planes de pago para mayor volumen, informes guardados, exportación y seguimiento. Deben definirse precios, límites, facturación regional, impuestos, cancelación y política de reembolsos antes de cobrar. No implementar pagos hasta cerrar el modelo comercial y los términos.

## 10. Etapas y entregables

### Etapa 0 — Definición
- Validar problema, segmento de entrada y tareas prioritarias.
- Elegir un sector y uno o dos mercados piloto.
- Definir qué análisis por URL es legal, técnicamente viable y suficientemente fiable.
- Decidir idiomas de lanzamiento, arquitectura y presupuesto.

### Etapa 1 — Prototipo
- Diseñar el flujo móvil y de escritorio.
- Crear datos ficticios claramente etiquetados.
- Construir un informe interactivo de extremo a extremo con hallazgos explicables.
- Probar comprensión y utilidad con usuarios objetivo.

### Etapa 2 — MVP funcional
- Implementar búsqueda/análisis limitado a fuentes públicas aprobadas y un cuestionario del propietario.
- Incorporar autenticación, historial y límites de uso si la validación los requiere.
- Añadir español e inglés y controles de privacidad básicos.
- Medir cobertura, exactitud percibida, tiempo hasta el primer hallazgo y acciones completadas.

### Etapa 3 — Piloto comercial
- Invitar a un grupo pequeño de usuarios en el mercado y sector elegidos.
- Ajustar calidad, onboarding, soporte y planes de suscripción.
- Añadir pagos solo tras decidir precios y requisitos legales/operativos.

### Etapa 4 — Expansión
- Incorporar más sectores, regiones, idiomas y fuentes gradualmente.
- Añadir conexiones privadas solo con autorización y controles adecuados.
- Fortalecer monitoreo, seguridad, soporte y gobierno de datos.

## 11. Riesgos y respuestas

- **Datos públicos incompletos o desactualizados:** mostrar fuente, fecha y cobertura; evitar conclusiones fuertes sin evidencia.
- **Identificación equivocada de empresa:** confirmar nombre, dominio, país y ubicación antes del análisis.
- **Generalización entre sectores y países:** validar por etapas y permitir “no hay datos suficientes”.
- **Alucinaciones o recomendaciones débiles:** restringir la generación a evidencia recuperada, validar salidas y conservar trazabilidad.
- **Privacidad y regulación:** minimizar datos, revisar obligaciones por jurisdicción y ofrecer controles claros.
- **Coste de proveedores/modelos:** límites de uso, medición de coste por informe y alternativas de menor coste.

## 12. Decisiones pendientes para cerrar el plan de ejecución

1. ¿Qué usuario y sector serán el primer piloto?
2. ¿Qué país o países se prueban primero?
3. ¿Qué tres problemas concretos debe identificar el primer informe?
4. ¿Qué fuentes públicas son aceptables y qué proveedor de búsqueda se usará?
5. ¿El MVP requiere cuenta e historial o permite empezar sin registrarse?
6. ¿Qué idiomas se lanzan además de español e inglés?
7. ¿Qué presupuesto mensual y límite de coste por análisis tenemos?
8. ¿Qué planes, precios y límites de suscripción se quieren validar?

## Estado actual y siguiente hito

El repositorio ya implementa un MVP comercial integrado: análisis real HTTPS por página, búsqueda por Google Places (New), cuenta verificada con PostgreSQL, restablecimiento de contraseña, informes de nube/local, cuotas, exportación/eliminación, Google OAuth cifrado y consultas de solo lectura de GSC/GA4, Stripe Checkout/portal/webhooks y páginas de configuración del plan.

La propuesta inicial para validar es España y microempresas de servicios, con Gratis 3 análisis/mes, Pro 30 por 19 EUR/mes y Business 150 por 49 EUR/mes. Esta decisión organiza el piloto, pero no sustituye entrevistas y validación de conversión/costes.

El siguiente hito es configuración privada de credenciales, despliegue de staging con base PostgreSQL, correo, Stripe en test y Google Cloud; luego probar flujos completos con cuentas de prueba y terminar revisión legal/seguridad. La lista completa y los bloqueos del propietario están en [docs/GO-LIVE-CHECKLIST.md](docs/GO-LIVE-CHECKLIST.md). Documentos comerciales y legales se mantienen como propuesta/borradores, pendientes de validación humana y asesoría.
