# Tutorial completo de Business X-Ray

Este tutorial explica cómo ejecutar, operar y publicar el proyecto. No incluye secretos ni credenciales.

## 1. Preparación

1. Instala Node.js 20.19 o superior y npm.
2. Instala Git.
3. Clona el repositorio:

```powershell
git clone https://github.com/joelvalere23-beep/business-x-ray.git
Set-Location business-x-ray
npm ci
```

4. Copia el ejemplo de entorno:

```powershell
Copy-Item .env.example .env
```

Completa PostgreSQL, correo, Google, Stripe y GitHub únicamente en el gestor de secretos o en `.env` local. Nunca publiques secretos en GitHub.

## 2. Desarrollo local

```powershell
npm run db:init
npm run dev
```

Abre `http://localhost:5173`. El API local usa `http://localhost:8787`.

Para probar la aplicación compilada:

```powershell
npm run build
npm run start:standalone
```

## 3. Crear una cuenta

1. Abre “Iniciar sesión”.
2. Selecciona “Crear cuenta”.
3. Introduce nombre, correo, contraseña y nombre de empresa opcional.
4. Verifica el correo con el enlace recibido.
5. Inicia sesión.

Google usa el callback `/api/auth/google/callback`. GitHub usa `/api/auth/github/callback`. Ambas conexiones crean una cuenta PostgreSQL o actualizan la existente.

## 4. Ejecutar un análisis

1. Introduce una URL HTTPS pública.
2. El servidor verifica DNS, bloquea redes privadas y limita tamaño y tiempo.
3. Se revisan hasta cinco páginas del mismo dominio.
4. Se obtiene evidencia de HTML, robots, sitemap y PageSpeed cuando está disponible.
5. El informe distingue hechos observados de inferencias y limita las conclusiones.

## 5. Guardar informes

Inicia sesión y pulsa “Guardar”. Los informes asociados a la cuenta se almacenan en PostgreSQL. Sin iniciar sesión, el historial local pertenece al navegador.

## 6. Configurar Google

Necesitas las variables:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_LOGIN_REDIRECT_URI`
- `GOOGLE_REDIRECT_URI`
- `TOKEN_ENCRYPTION_KEY`

Producción:

- Google Sign-In: `https://www.businessxray.es/api/auth/google/callback`
- Integración de datos: `https://www.businessxray.es/api/integrations/google/callback`

Google Cloud debe aprobar exactamente esos callbacks y el dominio público.

## 7. Configurar GitHub

Crea una OAuth App en GitHub y usa:

- Callback: `https://www.businessxray.es/api/auth/github/callback`
- Variables: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI`

GitHub debe proporcionar un correo principal verificable.

## 8. Publicar

```powershell
npm test
npm run build
git add .
git diff --cached --check
git commit -m "feat: update Business X-Ray"
git push origin main
npx vercel --prod --yes
```

Comprueba:

- `https://www.businessxray.es`
- `https://www.businessxray.es/api/health`
- `https://www.businessxray.es/robots.txt`
- `https://www.businessxray.es/sitemap.xml`

## 9. Recuperar datos

1. Revisa Neon Backup & Restore.
2. Confirma el plan y las ventanas disponibles.
3. Crea una copia independiente cifrada fuera del proveedor.
4. Restaura en una rama o base aislada.
5. Verifica tablas y registros.
6. Cambia producción solo después de comprobar el resultado.

## 10. Qué falta antes de cobros

- Completar página legal real y revisión jurídica.
- Configurar respaldos independientes probados.
- Verificar GA4 y Search Console con cuentas reales.
- Completar pruebas de Stripe, impuestos, impagos y reembolsos.
- Configurar soporte, monitoreo y respuesta a incidentes.
