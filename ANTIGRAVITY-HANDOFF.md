# Antigravity handoff — Business X-Ray

## Entrega

- Proyecto público: https://www.businessxray.es/
- Repositorio: https://github.com/joelvalere23-beep/business-x-ray.git
- Rama: `main`
- Último commit conocido: `d9aea4b`
- Stack: React 18, TypeScript, Vite, Express 5, PostgreSQL/Neon, Google OAuth, Google Places, Resend, Stripe test, Vercel

## Objetivo

Completar el producto como una plataforma SaaS real con el diseño Stitch ya integrado. No mantener pantallas como demo ni generar datos ficticios. Cada módulo debe tener su propio flujo, ejecutarse con fuentes reales y mostrar evidencias, limitaciones y próximos pasos.

## Estado verificado

- Google Sign-In funcional en producción con sesión PostgreSQL.
- Registro por correo, verificación, recuperación y restablecimiento implementados.
- Joel Valera visible en la sesión de prueba.
- 12 módulos tienen vista propia y endpoint `/api/analyze/module`.
- Website Scanner ejecutó un informe real sobre `https://www.businessxray.es`.
- El informe mostró viewport, canonical, sitemap, robots, scripts, estilos e imágenes.
- Cambiar de Website Scanner a otro módulo limpia el informe anterior.
- Chromium y Playwright renderizan HTML de páginas JavaScript cuando hace falta.
- Google Places busca negocios públicos.
- GSC/GA4 tienen endpoints backend y controles en Integraciones.
- Datos financieros pueden guardarse como datos autorizados por propietario.
- `/api/health` respondió activo para base de datos, correo, Stripe test, Google OAuth y Places.
- `/robots.txt` y `/sitemap.xml` sirven correctamente.
- Vídeo tutorial disponible en `/assets/business-x-ray-tutorial.mp4`.

## Limitaciones reales conocidas

- GitHub Sign-In requiere variables OAuth externas.
- PageSpeed depende de disponibilidad y límite de la API.
- GA4/GSC requieren propiedad autorizada y plan adecuado.
- Voice Assistant no tiene proveedor de voz, teléfono ni transcripción real.
- Financial Intelligence solo acepta datos aportados por el propietario; no infiere contabilidad pública.
- Competitor Intelligence no debe comparar con datos internos o privados inexistentes.
- Stripe permanece en test.
- La restauración de Neon no está probada ni tiene copias independientes configuradas.
- Falta legal entity, aviso aprobado, términos aprobados y revisión jurídica.

## Arquitectura

- `apps/web/src/App.tsx`: shell React y 12 vistas/módulos.
- `apps/web/src/stitch.css`: tokens visuales Stitch.
- `apps/web/src/styles.css`: estilos principales.
- `apps/web/src/AuthPanel.tsx`: registro, login, recuperación y verificación.
- `apps/web/src/server/analyze-site.mjs`: análisis público, SSRF, Chromium y fuentes.
- `api/server.ts`: Express, cuentas, sesiones, integración Google, Stripe y módulos.
- `integrations/google.ts`: OAuth y cifrado de refresh tokens.
- `integrations/places.ts`: Google Places (New).
- `database/schema.sql`: PostgreSQL.
- `vercel.json`: hosting y rutas API.
- `docs/`: requisitos, seguridad, operación y tutorial.

## Comandos

```powershell
npm ci
Copy-Item .env.example .env
npm run db:init
npm run dev
npm test
npm run build
npm run start:standalone
npx vercel --prod --yes
```

## Entrar

```powershell
git clone https://github.com/joelvalere23-beep/business-x-ray.git
Set-Location business-x-ray
npm ci
```

No hagas commits con secretos. Configura variables solo en `.env` local o en el gestor de secretos de Vercel.

## Criterio de aceptación

No considerar terminado hasta verificar:

1. Registro, login, Google, recuperación y cierre de sesión.
2. Los 12 módulos con interfaz distinta y ejecución distinta.
3. Informes relacionados con la URL introducida, no informes reutilizados.
4. GA4 y Search Console con propiedades reales seleccionables.
5. Places con datos reales y reseñas públicas disponibles.
6. Datos financieros importados solo con consentimiento y fuente trazable.
7. Guardado, historial, borrado y exportación reales.
8. Stripe test completo antes de activar live.
9. Copias y restauración probadas.
10. Build, tests, despliegue y dominio público comprobados después de cada cambio.
