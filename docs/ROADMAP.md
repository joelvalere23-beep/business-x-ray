# Hoja de ruta — Business X-Ray

## Construido en este ciclo

- Análisis real de página pública, evidencia HTML y mitigaciones SSRF.
- Cuentas PostgreSQL: verificación, recuperación, sesiones revocables y hash seguro de contraseñas.
- Historial cloud/local, aislamiento por propietario, exportación JSON y borrado individual/total/de cuenta.
- Reserva y aplicación de cuotas mensual por plan, con consultas concurrentes y vencimiento de reservas.
- Búsqueda empresarial Google Places (New) sin persistir sus resultados.
- OAuth Google con tokens cifrados, desconexión y consultas de solo lectura para GSC y GA4.
- Stripe Checkout, portal, impuestos automáticos y sincronización de suscripción con webhook firmado.
- Pricing piloto en UI y documentación de privacidad, condiciones y salida a producción.

## Antes de aceptar pagos de clientes

1. Seleccionar proveedor PostgreSQL/host final, DNS y dominio; cargar variables secretas reales y hacer backups/restauración.
2. Ejecutar/verificar migraciones en un entorno nuevo y en un ensayo de actualización con datos anteriores.
3. Configurar y probar Resend, URLs de verificación y recuperación, y política de correo.
4. Configurar Stripe Test y Google Cloud de prueba; verificar eventos, cuotas, renovación, impago, cancelación, portal e impuestos con credenciales válidas.
5. Revisar política Google Places, los scopes OAuth y verificación del consent screen para los países elegidos.
6. Completar identidad legal, aviso de privacidad, condiciones, consumo, impuestos, reembolso, derechos y contratos de encargo por jurisdicción.
7. Configurar observabilidad y alertas; revisar dependencia/proceso de respuesta a incidentes, soporte humano y abuso/SSRF.
8. Realizar auditoría de seguridad independiente, revisión de accesibilidad y piloto con usuarios pagadores antes de marcar precios como definitivos.

## Después del piloto

- Rastreo permitido de más páginas, comparaciones temporales y más proveedores públicos con licencias adecuadas.
- Colaboración de equipo (roles, invitaciones y permisos), si se vende como plan de equipo.
- Asistencia de IA anclada en hallazgos con fuente, fecha, confianza y control de citas.
- Más mercados, idiomas y monedas tras comprobar costes, regulación y precisión.
