import { randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import net from 'node:net';
import https from 'node:https';
import { gunzipSync, inflateSync, brotliDecompressSync } from 'node:zlib';

const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 4;
const hits = new Map();
const block = (message, status = 400) => Object.assign(new Error(message), { status });

function ipv4Private(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = p;
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113);
}
function publicAddress(ip) {
  const normalized = String(ip).toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  if (net.isIPv4(normalized)) return !ipv4Private(normalized);
  if (!net.isIPv6(normalized)) return false;
  const value = normalized;
  if (value.startsWith('::ffff:')) return publicAddress(value.slice(7));
  if (value === '::' || value === '::1' || value.startsWith('fc') || value.startsWith('fd') || value.startsWith('fe8') || value.startsWith('fe9') || value.startsWith('fea') || value.startsWith('feb')) return false;
  // Only global-unicast IPv6. Exclude documentation, benchmarking and special-purpose prefixes.
  if (!/^[23]/.test(value) || value.startsWith('2001:db8:') || value.startsWith('2001:2:') || value.startsWith('2001:10:') || value.startsWith('2002:') || value.startsWith('3fff:')) return false;
  return true;
}
export function isPublicAddress(ip) { return publicAddress(ip); }
function rateLimit(req) {
  const key = String(req.ip || req.socket?.remoteAddress || 'local');
  const now = Date.now(); const prior = hits.get(key) || [];
  const fresh = prior.filter((time) => now - time < 60_000);
  if (fresh.length >= 8) throw block('Has alcanzado el límite temporal de análisis. Inténtalo en un minuto.', 429);
  fresh.push(now); hits.set(key, fresh);
  if (hits.size > 2_000) for (const [ip, times] of hits) if (!times.some((time) => now - time < 60_000)) hits.delete(ip);
}
function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity) => {
    const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    if (entity[0] !== '#') return named[entity.toLowerCase()] ?? whole;
    const number = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return Number.isInteger(number) && number > 0 && number <= 0x10ffff && !(number >= 0xd800 && number <= 0xdfff) ? String.fromCodePoint(number) : whole;
  });
}
function cleanHtml(html) { return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' '); }
function text(value = '') { return decode(value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()); }
function attr(tag, name) { const found = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return decode(found?.[1] ?? found?.[2] ?? found?.[3] ?? ''); }
function getTag(html, name, key, value) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const found = tags.find((tag) => attr(tag, key).toLowerCase() === value);
  return found ? attr(found, 'content') : '';
}
function extract(html, source) {
  const visible = cleanHtml(html);
  const title = text((visible.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const description = getTag(visible, 'meta', 'name', 'description') || getTag(visible, 'meta', 'property', 'og:description');
  const headings = [...visible.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]\s*>/gi)].map((m) => text(m[1])).filter(Boolean).slice(0, 30);
  const links = [...visible.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => ({ href: attr(tag, 'href'), label: attr(tag, 'aria-label') || attr(tag, 'title') }));
  const bodyText = text(visible).slice(0, 120_000);
  const email = bodyText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const tel = links.find((link) => /^tel:/i.test(link.href))?.href || '';
  const contact = links.find((link) => /contact|contacto|kontakt/i.test(`${link.href} ${link.label}`));
  const cta = links.find((link) => /contact|contacto|book|booking|reserv|quote|cotiz|shop|buy|compr|agenda|call|llamar/i.test(`${link.label} ${link.href}`));
  const viewport = /<meta\b[^>]*name=["']viewport["']/i.test(visible);
  const jsonLdRaw = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].slice(0, 5).map((m) => text(m[1]));
  const jsonLd = jsonLdRaw.some((raw) => /Organization|LocalBusiness|Product|Service|WebSite/i.test(raw));
  const canonical = /<link\b[^>]*rel=["'][^"']*canonical/i.test(visible);
  const openGraph = /<meta\b[^>]*property=["']og:(title|description|image)["']/i.test(visible);
  const robotsIndex = !/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(visible);
  const h1Count = [...visible.matchAll(/<h1\b/gi)].length;
  const images = [...visible.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => tag);
  const imagesMissingAlt = images.filter((tag) => !/\balt\s*=\s*["'][^"']+/i.test(tag)).length;
  const socialLinks = links.filter((link) => /instagram\.com|facebook\.com|tiktok\.com|linkedin\.com|youtube\.com/i.test(link.href));
  const hasAddress = /\b(calle|calle\s|avenida|av\.|street|road|straße|strasse|postal|c\.p\.|\d{5})\b/i.test(bodyText);
  const hasHours = /\b(horario|horarios|opening hours|openinghours|lunes|martes|miércoles|miercoles|monday|tuesday)\b/i.test(bodyText);
  const forms = visible.match(/<form\b/gi)?.length || 0;
  let internalHostname = '';
  try { internalHostname = new URL(source).hostname.toLowerCase(); } catch { internalHostname = ''; }
  const internalLinks = links.filter((link) => {
    if (!link.href) return false;
    if (!/^https?:/i.test(link.href)) return true;
    try { return new URL(link.href, source).hostname.toLowerCase() === internalHostname; } catch { return false; }
  }).length;
  const whatsapp = links.some((link) => /wa\.me|whatsapp/i.test(link.href));
  const language = (html.match(/<html\b[^>]*lang=["']([^"']+)/i) || [])[1] || '';
  const analyticsTags = /googletagmanager|gtag\(|google-analytics|clarity\.ms|analytics\.js|hotjar/i.test(html);
  const scriptCount = (html.match(/<script\b/gi) || []).length;
  const styleCount = (html.match(/<style\b|<link\b[^>]*stylesheet/gi) || []).length;
  const lazyImages = (html.match(/<img\b[^>]*loading=["']lazy["']/gi) || []).length;
  const favicon = /<link\b[^>]*rel=["'][^"']*(icon|shortcut)[^"']*["']/i.test(html);
  const structuredAction = /LoginAction|ReserveAction|BuyAction|ScheduleAction|SearchAction/i.test(html);

  const checks = [
    ['SEO', 'Título de página', Boolean(title), title, 'Añade un título único que describa el negocio, el servicio y la localidad.'],
    ['SEO', 'Descripción para buscadores', Boolean(description), description, 'Escribe una descripción específica con servicio, zona y una razón para elegirte.'],
    ['Contenido', 'Encabezados de contenido', headings.length > 0, headings.slice(0, 5).join(' · '), 'Organiza la página con encabezados claros: servicio principal, beneficios y siguiente paso.'],
    ['Contenido', 'Un encabezado principal (H1)', h1Count === 1, `${h1Count} encabezados H1 detectados`, 'Usa un único H1 que explique claramente qué ofrece el negocio.'],
    ['Móvil', 'Diseño adaptable (meta viewport)', viewport, viewport ? 'Etiqueta viewport presente' : '', 'Añade la etiqueta viewport y revisa el contenido en móvil.'],
    ['Conversión', 'Canal de contacto visible', Boolean(contact || email || tel), [contact?.href, email, tel].filter(Boolean).join(' · '), 'Pon un canal de contacto fácil de encontrar y comprueba que funcione.'],
    ['Conversión', 'Llamada a la acción', Boolean(cta), cta ? `${cta.label || 'Enlace'} → ${cta.href}` : '', 'Añade un botón directo para reservar, pedir presupuesto, llamar o comprar.'],
    ['Confianza local', 'Dirección o zona de servicio', hasAddress, hasAddress ? 'Se detectó texto que podría ser dirección o código postal' : '', 'Muestra la localidad o zona atendida; confirma que coincide con la ficha pública del negocio.'],
    ['Confianza local', 'Horarios publicados', hasHours, hasHours ? 'Se detectó texto relacionado con horarios' : '', 'Publica horarios vigentes y mantenlos iguales en la web y en las fichas del negocio.'],
    ['Confianza', 'Enlaces a perfiles sociales', socialLinks.length > 0, socialLinks.slice(0, 4).map((item) => item.href).join(' · '), 'Enlaza perfiles oficiales activos para que el cliente pueda verificar la marca.'],
    ['SEO técnico', 'URL canónica', canonical, canonical ? 'Etiqueta canonical presente' : '', 'Define una URL canónica para evitar versiones duplicadas de la página.'],
    ['Compartir', 'Metadatos Open Graph', openGraph, openGraph ? 'Metadatos Open Graph detectados' : '', 'Añade título, descripción e imagen Open Graph para que el enlace se comparta bien.'],
    ['SEO técnico', 'Indexación permitida', robotsIndex, robotsIndex ? 'No se detectó una directiva noindex en esta página' : 'Se detectó noindex', 'Revisa la directiva noindex y confirma que quieras permitir la indexación de esta página.'],
    ['Accesibilidad', 'Texto alternativo en imágenes', images.length === 0 || imagesMissingAlt === 0, images.length ? `${imagesMissingAlt} de ${images.length} imágenes sin texto alternativo detectable` : 'No se encontraron imágenes HTML', 'Añade texto alternativo útil a las imágenes informativas.'],
    ['Datos estructurados', 'Datos estructurados del negocio', jsonLd, jsonLd ? 'JSON-LD con tipo de negocio detectado' : '', 'Añade datos estructurados LocalBusiness adecuados y valida nombre, dirección y horarios.'],
    ['Conversión', 'Formularios de contacto o reserva', forms > 0, `${forms} formulario(s) detectado(s)`, 'Conecta formularios a un CRM o a una bandeja revisada y confirma medición de envíos.'],
    ['Conversión', 'WhatsApp o mensajería directa', whatsapp, whatsapp ? 'Se detectó un enlace de WhatsApp o mensajería directa' : '', 'Añade una vía de mensajería directa si encaja con el proceso comercial.'],
    ['Contenido', 'Idioma declarado', Boolean(language), language ? `Idioma declarado: ${language}` : '', 'Declara lang en el HTML y usa la configuración de idioma correcta.'],
    ['Contenido', 'Navegación interna útil', internalLinks >= 3, `${internalLinks} enlace(s) interno(s) detectado(s)`, 'Mejora la navegación hacia servicio, casos, contacto y páginas principales.'],
    ['Analítica', 'Analítica o Tag Manager visible', analyticsTags, analyticsTags ? 'Google Analytics, Tag Manager u otro script analítico visible' : '', 'Verifica si la medición está activa y si las conversiones están configuradas.'],
    ['Rendimiento', 'Carga de scripts bajo control', scriptCount <= 20, `${scriptCount} scripts detectados`, 'Reduce scripts bloqueantes y elimina etiquetas no utilizadas.'],
    ['Rendimiento', 'Estilos bajo control', styleCount <= 12, `${styleCount} hojas o bloques de estilo detectados`, 'Revisa duplicados y archivos CSS no utilizados.'],
    ['Rendimiento', 'Imágenes diferidas', lazyImages > 0 || images.length === 0, images.length ? `${lazyImages}/${images.length} imágenes usan carga diferida` : 'No se encontraron imágenes HTML', 'Aplica carga diferida a imágenes no críticas y formatos modernos.'],
    ['Marca', 'Favicon definido', favicon, favicon ? 'Favicon detectado' : '', 'Define favicon y iconos para mejorar reconocimiento de marca.'],
    ['Acciones', 'Acción estructurada detectable', structuredAction, structuredAction ? 'Se detectó una acción estructurada posible' : '', 'Añade acciones estructuradas verificadas solo si representan funciones reales.'],
  ];
  const findings = checks.map(([category, titleText, present, evidence, recommendation], index) => ({ id: `signal-${index}`, category, title: titleText, status: present ? 'found' : 'missing', detail: present ? `Se detectó esta señal en el HTML recibido. Comprueba que el dato siga siendo correcto.` : `No se detectó esta señal en el HTML recibido. Esto no demuestra que falte en otras páginas o canales.`, recommendation, evidence: evidence || 'No se encontró evidencia textual.', url: source }));
  const company = title?.split(/[|–—-]/)[0]?.trim() || new URL(source).hostname;
  return { company, score: Math.round(findings.filter((item) => item.status === 'found').length / findings.length * 100), findings };
}
function safeUrl(input) {
  if (typeof input !== 'string' || input.length > 2_048) throw block('Escribe una dirección HTTPS válida.');
  let url; try { url = new URL(input); } catch { throw block('Escribe una dirección HTTPS válida.'); }
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || (url.port && url.port !== '443')) throw block('Solo se permiten páginas públicas HTTPS en el puerto estándar.');
  if (net.isIP(url.hostname)) throw block('Usa el nombre de dominio del sitio, no una dirección IP.');
  url.hash = '';
  return url;
}
async function requestHtml(url, redirectCount = 0, deadline = Date.now() + 24_000, contentKind = 'html') {
  if (Date.now() >= deadline) throw block('Se agotó el tiempo disponible para analizar el sitio. Prueba con su página principal.', 504);
  const resolved = await lookup(url.hostname, { all: true, verbatim: true }).catch(() => []);
  if (!resolved.length) throw block('No se pudo resolver el dominio. Comprueba la dirección o inténtalo de nuevo más tarde.', 422);
  // Pin the request to verified public addresses. If DNS returns a mixed public/private
  // set, only public addresses are eligible, so the request cannot reach local services.
  const addresses = resolved.filter(({ address }) => publicAddress(address));
  if (!addresses.length) throw block('El dominio no apunta a una dirección pública que podamos consultar.', 422);
  return await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, value) => { if (settled) return; settled = true; error ? reject(error) : resolve(value); };
    const pinnedLookup = (_host, options, callback) => {
      if (options?.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    };
    const accept = contentKind === 'robots' ? 'text/plain' : contentKind === 'sitemap' ? 'application/xml,text/xml' : 'text/html,application/xhtml+xml;q=0.9';
    const req = https.request({ protocol: 'https:', hostname: url.hostname, port: 443, path: `${url.pathname}${url.search}`, method: 'GET', headers: { 'user-agent': 'BusinessXRay/0.1 (+public-page-audit)', accept, 'accept-encoding': 'identity' }, lookup: pinnedLookup }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400) {
        const location = res.headers.location;
        res.resume();
        if (!location) { finish(block(`El sitio respondió con HTTP ${res.statusCode} sin indicar la nueva dirección.`, 422)); return; }
        if (redirectCount >= MAX_REDIRECTS) { finish(block('El sitio redirigió demasiadas veces. Prueba con la dirección final.', 422)); return; }
        let next;
        try { next = safeUrl(new URL(location, url).toString()); }
        catch { finish(block('El sitio redirigió a una dirección HTTPS no admitida. Prueba con la dirección final.', 422)); return; }
        req.setTimeout(0);
        void requestHtml(next, redirectCount + 1, deadline, contentKind).then((html) => finish(null, html), (error) => finish(error));
        return;
      }
      if (res.statusCode < 200 || res.statusCode >= 300) { res.resume(); finish(block(`El sitio respondió con HTTP ${res.statusCode}. Comprueba que la página sea pública.`, 422)); return; }
      const type = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const validTypes = contentKind === 'robots' ? ['text/plain'] : contentKind === 'sitemap' ? ['application/xml', 'text/xml'] : ['text/html', 'application/xhtml+xml'];
      if (!validTypes.includes(type)) { res.resume(); finish(block('La dirección devolvió un tipo de contenido no admitido.', 422)); return; }
      const chunks = []; let length = 0;
      res.on('data', (chunk) => { length += chunk.length; if (length > MAX_BYTES) { res.destroy(); finish(block('La página supera el tamaño máximo permitido (1 MB).', 413)); } else chunks.push(chunk); });
      res.on('end', () => {
        try {
          let buffer = Buffer.concat(chunks); const encoding = String(res.headers['content-encoding'] || 'identity').toLowerCase();
          if (encoding === 'gzip') buffer = gunzipSync(buffer); else if (encoding === 'deflate') buffer = inflateSync(buffer); else if (encoding === 'br') buffer = brotliDecompressSync(buffer); else if (encoding !== 'identity') throw block('El sitio usa una compresión no admitida.', 422);
          if (buffer.length > MAX_BYTES) throw block('La página descomprimida supera el tamaño máximo permitido (1 MB).', 413);
          finish(null, buffer.toString('utf8'));
        } catch (error) { finish(error); }
      });
      res.on('error', (error) => finish(error));
    });
    req.setTimeout(Math.max(1, Math.min(TIMEOUT_MS, deadline - Date.now())), () => req.destroy(block('El sitio tardó demasiado en responder.', 504)));
    req.on('error', (error) => finish(error.status ? error : block('No se pudo consultar la página por HTTPS. Comprueba que sea pública y vuelve a intentarlo.', 422)));
    req.end();
  });
}

async function renderPublicPage(url, deadline) {
  const resolved = await lookup(url.hostname, { all: true, verbatim: true }).catch(() => []);
  if (!resolved.length || !resolved.some(({ address }) => publicAddress(address))) throw block('El dominio no apunta a una dirección pública.', 422);
  try {
    let browser;
    if (process.env.VERCEL) {
      const [{ chromium: playwrightChromium }, serverlessChromium] = await Promise.all([
        import('playwright-core'),
        import('@sparticuz/chromium')
      ]);
      browser = await playwrightChromium.launch({
        args: serverlessChromium.default.args,
        executablePath: await serverlessChromium.default.executablePath(),
        headless: true
      });
    } else {
      const { chromium } = await import('playwright');
      browser = await chromium.launch({ headless: true });
    }
    try {
      const context = await browser.newContext({ userAgent: 'BusinessXRay/1.0 (+public-page-audit)' });
      const page = await context.newPage();
      await page.route('**/*', (route) => {
        try {
          const next = safeUrl(route.request().url());
          if (next.hostname !== url.hostname) { route.abort(); return; }
        } catch { route.abort(); return; }
        route.continue();
      });
      await page.goto(url.toString(), { waitUntil: 'networkidle', timeout: Math.max(1, Math.min(12_000, deadline - Date.now())) });
      await page.waitForTimeout(400);
      return await page.content();
    } finally { await browser.close(); }
  } catch (error) {
    if (error?.status) throw error;
    return null;
  }
}

async function publicTextProbe(url, deadline, contentKind) {
  try { return await requestHtml(url, 0, deadline, contentKind); } catch { return null; }
}

async function fetchPageSpeed(origin, deadline) {
  try {
    const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
    endpoint.searchParams.set('url', origin);
    endpoint.searchParams.set('strategy', 'mobile');
    endpoint.searchParams.set('category', 'performance');
    endpoint.searchParams.set('category', 'seo');
    if (process.env.GOOGLE_PAGESPEED_API_KEY) endpoint.searchParams.set('key', process.env.GOOGLE_PAGESPEED_API_KEY);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.max(1, Math.min(18_000, deadline - Date.now())));
    const response = await fetch(endpoint, { signal: controller.signal, headers: { accept: 'application/json' } });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const data = await response.json();
    const lighthouse = data.lighthouseResult?.categories || {};
    const audits = data.lighthouseResult?.audits || {};
    return {
      performance: lighthouse.performance?.score == null ? null : Math.round(lighthouse.performance.score * 100),
      seo: lighthouse.seo?.score == null ? null : Math.round(lighthouse.seo.score * 100),
      accessibility: lighthouse.accessibility?.score == null ? null : Math.round(lighthouse.accessibility.score * 100),
      bestPractices: lighthouse['best-practices']?.score == null ? null : Math.round(lighthouse['best-practices'].score * 100),
      lcp: audits['largest-contentful-paint']?.displayValue || null,
      cls: audits['cumulative-layout-shift']?.displayValue || null,
      inp: audits['interaction-to-next-paint']?.displayValue || null,
      source: 'Google PageSpeed Insights'
    };
  } catch { return null; }
}

export async function analyzeUrl(input, request = { headers: {}, socket: {} }) {
  rateLimit(request);
  const target = safeUrl(input);
  const deadline = Date.now() + 24_000;
  const pageResults = [];
  const homeHtml = await requestHtml(target, 0, deadline);
  const home = extract(homeHtml, target.toString());
  pageResults.push({ url: target.toString(), company: home.company, score: home.score, findings: home.findings });

  const candidates = [];
  const seen = new Set([target.href]);
  for (const [tag] of homeHtml.matchAll(/<a\b[^>]*>/gi)) {
    try {
      const candidate = safeUrl(new URL(attr(tag, 'href'), target).toString());
      const path = `${candidate.pathname}${candidate.search}`;
      if (candidate.hostname === target.hostname && !seen.has(candidate.href) && !/\.(pdf|jpg|jpeg|png|gif|webp|zip|doc|docx|xls|xlsx)$/i.test(path)) {
        seen.add(candidate.href);
        candidates.push(candidate);
        if (candidates.length === 4) break;
      }
    } catch { /* Ignore external, unsafe, or malformed links. */ }
  }
  const secondary = await Promise.all(candidates.map(async (candidate) => {
    try {
      const html = await requestHtml(candidate, 0, deadline);
      const result = extract(html, candidate.toString());
      return { url: candidate.toString(), company: result.company, score: result.score, findings: result.findings };
    } catch { return null; }
  }));
  pageResults.push(...secondary.filter(Boolean));
  const skippedPages = secondary.filter((page) => page === null).length;

  const findingsById = new Map();
  for (const page of pageResults) {
    for (const finding of page.findings) {
      const existing = findingsById.get(finding.id);
      if (!existing) findingsById.set(finding.id, { ...finding });
      else if (finding.status === 'found') {
        existing.status = 'found';
        existing.detail = finding.detail;
        existing.evidence = finding.evidence;
        existing.url = finding.url;
      }
    }
  }

  const findings = [...findingsById.values()];
  const company = pageResults.length ? pageResults[0].company || target.hostname : target.hostname;
  const origin = `${target.protocol}//${target.hostname}`;
  const [robotsHtml, sitemapHtml, pageSpeed] = await Promise.all([
    publicTextProbe(safeUrl(`${origin}/robots.txt`), deadline, 'robots'),
    publicTextProbe(safeUrl(`${origin}/sitemap.xml`), deadline, 'sitemap'),
    fetchPageSpeed(origin, deadline)
  ]);
  const robots = robotsHtml == null ? 'No se pudo verificar robots.txt' : robotsHtml;
  const sitemap = sitemapHtml == null ? 'No se pudo verificar sitemap.xml' : sitemapHtml;
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => decode(match[1].trim())).filter(Boolean).slice(0, 100);
  const sitemapPresent = sitemapUrls.length > 0;
  const robotsPresent = robots !== 'No se pudo verificar robots.txt';
  const sitemapFinding = { id: 'source-sitemap', title: 'Sitemap XML', category: 'Descubrimiento', status: sitemapHtml == null ? 'limited' : sitemapPresent ? 'found' : 'missing', detail: sitemapHtml == null ? 'No se pudo consultar sitemap.xml; su estado es desconocido.' : sitemapPresent ? `Se encontraron ${sitemapUrls.length} URL(s) declaradas en el sitemap público.` : 'El sitemap respondió, pero no se encontraron etiquetas <loc> en la respuesta consultada.', evidence: sitemapPresent ? sitemapUrls.slice(0, 5).join(' · ') : sitemapHtml == null ? 'Sin respuesta verificable.' : 'Respuesta XML consultada sin URL detectables.', recommendation: 'Publica un sitemap actualizado y enlázalo desde robots.txt.', url: `${origin}/sitemap.xml` };
  const robotsFinding = { id: 'source-robots', title: 'robots.txt', category: 'Descubrimiento', status: !robotsPresent ? 'limited' : 'found', detail: robotsPresent ? 'robots.txt respondió públicamente; esto no valida sus reglas ni su cobertura.' : 'No se pudo consultar robots.txt; su estado es desconocido.', evidence: robotsPresent ? robots.slice(0, 800) : 'Sin respuesta verificable.', recommendation: 'Controla indexación y rutas sensibles desde robots.txt, sin bloquear recursos necesarios.', url: `${origin}/robots.txt` };
  findings.push(sitemapFinding, robotsFinding);
  if (pageSpeed) {
    findings.push(
      { id: 'pagespeed-performance', title: 'PageSpeed performance', category: 'Rendimiento', status: pageSpeed.performance == null ? 'limited' : 'found', detail: pageSpeed.performance == null ? 'PageSpeed no devolvió puntuación de rendimiento.' : `Puntuación Lighthouse: ${pageSpeed.performance}/100`, evidence: pageSpeed.performance == null ? 'Métrica no disponible en la respuesta.' : `${pageSpeed.performance}/100`, recommendation: 'Optimiza LCP, CLS e INP según los datos Lighthouse.', url: origin },
      { id: 'pagespeed-seo', title: 'PageSpeed SEO', category: 'SEO técnico', status: pageSpeed.seo == null ? 'limited' : 'found', detail: pageSpeed.seo == null ? 'PageSpeed no devolvió puntuación SEO.' : `Puntuación Lighthouse SEO: ${pageSpeed.seo}/100`, evidence: pageSpeed.seo == null ? 'Métrica no disponible en la respuesta.' : `${pageSpeed.seo}/100`, recommendation: 'Corrige diagnósticos SEO Lighthouse aplicables.', url: origin },
      { id: 'pagespeed-core-web-vitals', title: 'Core Web Vitals', category: 'Rendimiento', status: pageSpeed.lcp || pageSpeed.cls || pageSpeed.inp ? 'found' : 'limited', detail: 'Métricas Lighthouse de laboratorio; no equivalen necesariamente a datos de campo.', evidence: [pageSpeed.lcp ? `LCP ${pageSpeed.lcp}` : null, pageSpeed.cls ? `CLS ${pageSpeed.cls}` : null, pageSpeed.inp ? `INP ${pageSpeed.inp}` : null].filter(Boolean).join(' · ') || 'Sin métricas disponibles', recommendation: 'Reduce carga visual, desplazamientos y latencia de interacción.', url: origin }
    );
  } else {
    findings.push({ id: 'pagespeed-unavailable', title: 'PageSpeed Insights', category: 'Rendimiento', status: 'limited', detail: 'No se obtuvo respuesta de PageSpeed; el rendimiento no está evaluado.', evidence: 'Proveedor externo no disponible en esta consulta.', recommendation: 'Vuelve a intentar PageSpeed o mide el rendimiento en un entorno autorizado.', url: origin });
  }
  const categoryScores = {};
  for (const finding of findings) {
    if (finding.status === 'limited') continue;
    const category = finding.category || 'General';
    categoryScores[category] ||= { found: 0, total: 0 };
    categoryScores[category].total += 1;
    if (finding.status === 'found') categoryScores[category].found += 1;
  }
  const executiveCategories = Object.entries(categoryScores).map(([name, value]) => ({ name, score: value.total ? Math.round(value.found / value.total * 100) : 0, found: value.found, total: value.total })).sort((a, b) => a.score - b.score);
  const confirmedFindings = findings.filter((finding) => finding.status !== 'limited');
  const score = confirmedFindings.length ? Math.round(confirmedFindings.filter((finding) => finding.status === 'found').length / confirmedFindings.length * 100) : 0;
  const priorities = [...findings].filter((finding) => finding.status === 'missing').slice(0, 6).map((finding, index) => ({ rank: index + 1, title: finding.title, recommendation: finding.recommendation, category: finding.category }));
  const opportunities = executiveCategories.filter((category) => category.score < 80).slice(0, 5).map((category) => ({ category: category.name, score: category.score, message: `Fortalecer ${category.name.toLowerCase()} puede mejorar la calidad y conversión del diagnóstico.` }));
  const executive = { headline: score >= 80 ? 'La presencia pública tiene una base sólida con mejoras puntuales.' : score >= 55 ? 'La presencia pública es funcional, pero existen brechas comerciales y técnicas claras.' : 'La presencia pública presenta oportunidades prioritarias de mejora.' , categories: executiveCategories, priorities, opportunities, evidenceLevel: 'Public HTML / verified signals only' };

  const limitations = ['La puntuación es la proporción de señales verificables detectadas en la muestra; no es una medida de salud o rendimiento empresarial.', 'No es un diagnóstico financiero ni una auditoría completa del negocio.', 'No se midieron ventas ni conversiones privadas; el rastreo no reemplaza Analytics.', 'No se consultaron reseñas privadas ni datos internos de competidores. Conecta fuentes autorizadas para ampliarlo.', 'El análisis usa HTML público; contenido cargado por JavaScript, autenticación o consentimiento puede no estar incluido.'];
  if (skippedPages) limitations.unshift(`${skippedPages} página(s) interna(s) no respondieron y no se incluyeron.`);
  return { id: randomUUID(), company, score, executive, findings, sources: { sitemap: sitemapPresent ? sitemapUrls : [], robots: robotsPresent, pageSpeed }, url: target.toString(), createdAt: new Date().toISOString(), coverage: `Auditoría de ${pageResults.length} página(s) HTML pública(s) del mismo dominio (máximo 5), robots, sitemap y PageSpeed cuando estén disponibles.`, limitations, pages: pageResults.map((page) => page.url) };
}
export async function analyzeRequest(req, res) {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.statusCode = 405; res.end(JSON.stringify({ error: 'Método no permitido.' })); return; }
    let input = req.body?.url;
    if (!input && req.body && typeof req.body === 'string') { try { input = JSON.parse(req.body).url; } catch { throw block('El cuerpo debe ser JSON válido.'); } }
    const report = await analyzeUrl(input, req);
    res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.statusCode = 200; res.end(JSON.stringify(report));
  } catch (error) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.statusCode = error.status || 502; res.end(JSON.stringify({ error: error.status ? error.message : 'No se pudo completar el análisis. Vuelve a intentarlo.' }));
  }
}
