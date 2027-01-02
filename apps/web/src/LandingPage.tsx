import { useEffect, useState } from 'react';
import './landing.css';

export type Lang = 'es' | 'de' | 'en';

export type LandingModuleItem = {
  number: string;
  icon: string;
  title: string;
  description: Record<Lang, string>;
};

export const STITCH_MODULES: LandingModuleItem[] = [
  {
    number: '01',
    icon: 'language',
    title: 'Website Scanner',
    description: {
      es: 'Revisión de señales observables de SEO, contenido, contacto y estructura HTML de páginas públicas.',
      de: 'Prüfung beobachtbarer SEO-, Inhalts-, Kontakt- und HTML-Signale öffentlicher Seiten.',
      en: 'Review of observable SEO, content, contact, and HTML signals on public pages.',
    },
  },
  {
    number: '02',
    icon: 'troubleshoot',
    title: 'Digital X-Ray',
    description: {
      es: 'Resumen de señales visibles de marca, contenido y canales enlazados en las páginas consultadas.',
      de: 'Zusammenfassung sichtbarer Marken-, Inhalts- und verknüpfter Kanalsignale der untersuchten Seiten.',
      en: 'Summary of visible brand, content, and linked-channel signals on sampled pages.',
    },
  },
  {
    number: '03',
    icon: 'query_stats',
    title: 'SEO Intelligence',
    description: {
      es: 'Análisis de indexación, metadatos, estructura semántica y brechas orgánicas.',
      de: 'Analyse von Indexierung, Metadaten, semantischer Struktur und SEO-Lücken.',
      en: 'Analysis of indexation, metadata, semantic structure, and organic search gaps.',
    },
  },
  {
    number: '04',
    icon: 'reviews',
    title: 'Reputation X-Ray',
    description: {
      es: 'Consulta opcional de ficha y valoraciones públicas de Places si la integración está configurada.',
      de: 'Optionale Abfrage öffentlicher Places-Einträge und Bewertungen bei konfigurierter Integration.',
      en: 'Optional lookup of public Places listings and ratings when the integration is configured.',
    },
  },
  {
    number: '05',
    icon: 'compare_arrows',
    title: 'Competitor Intelligence',
    description: {
      es: 'Benchmarking público frente a competidores locales y propuestas de valor.',
      de: 'Öffentliches Benchmarking gegen lokale Wettbewerber und Wertversprechen.',
      en: 'Public benchmarking against local competitors and value propositions.',
    },
  },
  {
    number: '06',
    icon: 'precision_manufacturing',
    title: 'Operations X-Ray',
    description: {
      es: 'Detección heurística de enlaces de contacto, formularios y canales presentes en HTML público.',
      de: 'Heuristische Erkennung von Kontaktlinks, Formularen und Kanälen im öffentlichen HTML.',
      en: 'Heuristic detection of contact links, forms, and channels in public HTML.',
    },
  },
  {
    number: '07',
    icon: 'account_balance',
    title: 'Financial Intelligence',
    description: {
      es: 'Análisis de márgenes, estructura de costes y salud financiera con datos autorizados.',
      de: 'Analyse von Margen, Kostenstruktur und Finanzgesundheit mit autorisierten Daten.',
      en: 'Analysis of margins, cost structure, and financial health with authorized data.',
    },
  },
  {
    number: '08',
    icon: 'auto_awesome',
    title: 'AI Opportunities',
    description: {
      es: 'Sugerencias basadas en señales HTML y recomendaciones generadas solo si Gemini está configurado.',
      de: 'Vorschläge anhand von HTML-Signalen; KI-Empfehlungen nur bei konfiguriertem Gemini.',
      en: 'Suggestions from HTML signals; AI recommendations require configured Gemini access.',
    },
  },
  {
    number: '09',
    icon: 'trending_up',
    title: 'Growth Scenarios',
    description: {
      es: 'Cálculos hipotéticos basados en visitas y ticket que introduce el usuario; no son previsiones.',
      de: 'Hypothetische Berechnungen anhand eingegebener Besuche und Auftragswerte, keine Prognosen.',
      en: 'Hypothetical calculations from user-entered visits and ticket size, not forecasts.',
    },
  },
  {
    number: '10',
    icon: 'lightbulb',
    title: 'Solution Generator',
    description: {
      es: 'Lista de acciones sugeridas a partir de señales no detectadas en las páginas consultadas.',
      de: 'Vorgeschlagene Maßnahmen anhand nicht erkannter Signale der untersuchten Seiten.',
      en: 'Suggested actions based on signals not detected on sampled pages.',
    },
  },
  {
    number: '11',
    icon: 'description',
    title: 'Executive Reports',
    description: {
      es: 'Vista ejecutiva imprimible y exportación de datos JSON del análisis.',
      de: 'Druckbare Executive-Ansicht und JSON-Export der Analyse.',
      en: 'Printable executive view and JSON export of the analysis.',
    },
  },
  {
    number: '12',
    icon: 'graphic_eq',
    title: 'Voice & AI Assistant',
    description: {
      es: 'Chat con síntesis de voz opcional en navegador; voz telefónica no incluida.',
      de: 'Chat mit optionaler Browser-Sprachausgabe; keine Telefonie enthalten.',
      en: 'Chat with optional browser speech output; telephone voice service is not included.',
    },
  },
];

const COPY: Record<Lang, {
  navPlatform: string;
  navModules: string;
  navDiagnostic: string;
  navPricing: string;
  navContact: string;
  login: string;
  register: string;
  dashboard: string;
  statusPill: string;
  heroTitle: string;
  heroSub: string;
  searchPlaceholder: string;
  countryLabel: string;
  sectorLabel: string;
  startBtn: string;
  stat1Label: string;
  stat2Label: string;
  stat3Label: string;
  modulesEyebrow: string;
  modulesTitle: string;
  modulesSub: string;
  modulesSync: string;
  pricingEyebrow: string;
  pricingTitle: string;
  pricingSub: string;
  faqEyebrow: string;
  faqTitle: string;
  fabAi: string;
}> = {
  es: {
    navPlatform: 'Plataforma',
    navModules: 'Módulos',
    navDiagnostic: 'Análisis público',
    navPricing: 'Precios',
    navContact: 'Contacto',
    login: 'Login',
    register: 'Registro',
    dashboard: 'Ir al Dashboard',
    statusPill: 'ANÁLISIS DE SEÑALES PÚBLICAS · COBERTURA SEGÚN FUENTES',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Explora señales públicas de sitios web y, cuando estén configuradas y autorizadas, fuentes externas. Cada informe indica evidencia, cobertura y limitaciones; no sustituye una auditoría empresarial.',
    searchPlaceholder: 'Introduce URL HTTPS o nombre comercial',
    countryLabel: 'País',
    sectorLabel: 'Sector',
    startBtn: 'START BUSINESS DIAGNOSTIC',
    stat1Label: 'Módulos de revisión disponibles',
    stat2Label: 'Fuentes sujetas a disponibilidad',
    stat3Label: 'Duración según la fuente',
    modulesEyebrow: 'ARQUITECTURA MODULAR',
    modulesTitle: 'Módulos de revisión pública',
    modulesSub: 'Los módulos filtran señales HTML públicas y muestran fuentes, limitaciones y servicios externos cuando están disponibles.',
    modulesSync: 'Cobertura según las fuentes consultadas',
    pricingEyebrow: 'MODELOS DE LICENCIA',
    pricingTitle: 'Planes piloto',
    pricingSub: 'Límites y funciones sujetos a servicios externos. Confirma precio y condiciones en Stripe antes de contratar.',
    faqEyebrow: 'SOPORTE EJECUTIVO',
    faqTitle: 'Preguntas Frecuentes',
    fabAi: 'HABLAR CON BUSINESS X-RAY AI',
  },
  de: {
    navPlatform: 'Plattform',
    navModules: 'Module',
    navDiagnostic: 'Öffentliche Analyse',
    navPricing: 'Preise',
    navContact: 'Kontakt',
    login: 'Anmelden',
    register: 'Registrieren',
    dashboard: 'Zum Dashboard',
    statusPill: 'PRÜFUNG ÖFFENTLICHER SIGNALE · ABDECKUNG ABHÄNGIG VON QUELLEN',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Untersuchen Sie öffentliche Website-Signale und, sofern eingerichtet und autorisiert, externe Quellen. Jeder Bericht weist Belege, Abdeckung und Einschränkungen aus und ersetzt kein vollständiges Unternehmens-Audit.',
    searchPlaceholder: 'HTTPS-URL oder Firmennamen eingeben',
    countryLabel: 'Land',
    sectorLabel: 'Branche',
    startBtn: 'DIAGNOSE STARTEN',
    stat1Label: 'Verfügbare Prüfungsmodule',
    stat2Label: 'Quellen je nach Verfügbarkeit',
    stat3Label: 'Dauer abhängig von der Quelle',
    modulesEyebrow: 'MODULARE ARCHITEKTUR',
    modulesTitle: 'Module zur Prüfung öffentlicher Signale',
    modulesSub: 'Module filtern öffentliche HTML-Signale und zeigen Belege, Einschränkungen sowie verfügbare externe Dienste.',
    modulesSync: 'Abdeckung abhängig von den Quellen',
    pricingEyebrow: 'LIZENZMODELLE',
    pricingTitle: 'Pilotpläne',
    pricingSub: 'Nutzungslimits und Funktionen hängen von externen Diensten ab. Prüfen Sie Preis und Bedingungen im Stripe-Checkout.',
    faqEyebrow: 'EXECUTIVE SUPPORT',
    faqTitle: 'Häufige Fragen',
    fabAi: 'MIT BUSINESS X-RAY AI SPRECHEN',
  },
  en: {
    navPlatform: 'Platform',
    navModules: 'Modules',
    navDiagnostic: 'Public analysis',
    navPricing: 'Pricing',
    navContact: 'Contact',
    login: 'Login',
    register: 'Sign Up',
    dashboard: 'Open Dashboard',
    statusPill: 'PUBLIC SIGNAL REVIEW · COVERAGE DEPENDS ON SOURCES',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Explore public website signals and, when configured and authorized, external sources. Each report states its evidence, coverage, and limitations; it is not a complete business audit.',
    searchPlaceholder: 'Enter HTTPS URL or business name',
    countryLabel: 'Country',
    sectorLabel: 'Sector',
    startBtn: 'START BUSINESS DIAGNOSTIC',
    stat1Label: 'Available review modules',
    stat2Label: 'Sources depend on availability',
    stat3Label: 'Duration depends on sources',
    modulesEyebrow: 'MODULAR ARCHITECTURE',
    modulesTitle: 'Public-signal review modules',
    modulesSub: 'Modules filter public HTML signals and show evidence, limitations, and external services when available.',
    modulesSync: 'Coverage depends on consulted sources',
    pricingEyebrow: 'LICENSING MODELS',
    pricingTitle: 'Pilot plans',
    pricingSub: 'Limits and functions depend on external services. Confirm the displayed price and terms in Stripe Checkout.',
    faqEyebrow: 'EXECUTIVE SUPPORT',
    faqTitle: 'Frequently Asked Questions',
    fabAi: 'TALK TO BUSINESS X-RAY AI',
  },
};

type Props = {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  user: { name: string } | null;
  analyzing: boolean;
  onOpenAuth: () => void;
  onEnterDashboard: () => void;
  onStartDiagnostic: (input: string, country: string, sector: string) => void;
  onSelectModule: (mod: LandingModuleItem) => void;
  onCheckoutPlan: (plan: 'pro' | 'business' | 'enterprise') => void;
  billingAvailable: boolean;
  onOpenAiAssistant: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
};

export default function LandingPage({
  lang,
  onLangChange,
  user,
  analyzing,
  onOpenAuth,
  onEnterDashboard,
  onStartDiagnostic,
  onSelectModule,
  onCheckoutPlan,
  billingAvailable,
  onOpenAiAssistant,
  onOpenLegal,
}: Props) {
  const [searchInput, setSearchInput] = useState('');
  const [country, setCountry] = useState('');
  const [sector, setSector] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviews, setReviews] = useState<Array<{ name: string; rating: number; comment: string; created_at: string }>>([]);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const t = COPY[lang];

  useEffect(() => {
    fetch('/api/reviews')
      .then((response) => response.ok ? response.json() : { reviews: [] })
      .then((data) => setReviews(Array.isArray(data.reviews) ? data.reviews : []))
      .catch(() => setReviews([]));
  }, []);

  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    setReviewStatus('');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: reviewName, rating: reviewRating, comment: reviewComment }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo enviar la opinión.');
      setReviewStatus(data.message);
      setReviewName('');
      setReviewComment('');
      setReviewRating(5);
    } catch (error) {
      setReviewStatus(error instanceof Error ? error.message : 'No se pudo enviar la opinión.');
    }
  };

  const submitContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setContactSending(true);
    setContactStatus('');
    try {
      const response = await fetch('/api/leads/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          company: '',
          website: '',
          score: 0,
          selectedImprovements: ['Consulta general'],
          notes: contactMessage,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo enviar el contacto.');
      setContactStatus('Solicitud enviada correctamente.');
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
    } catch (error) {
      setContactStatus(error instanceof Error ? error.message : 'No se pudo enviar el contacto.');
    } finally {
      setContactSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    onStartDiagnostic(searchInput.trim(), country, sector);
  };

  const faqs = [
    {
      q: '¿Qué fuentes puede analizar BUSINESS X-RAY durante un diagnóstico?',
      a: 'El análisis revisa señales observables de páginas HTTPS públicas. Google Places, Search Console, Analytics y Gemini dependen de que el proveedor esté configurado, disponible y, para datos privados, autorizado por el titular.'
    },
    {
      q: '¿Cuánto tarda un análisis?',
      a: 'La duración varía según el sitio consultado y los proveedores externos disponibles. El informe indica las fuentes y limitaciones que se aplicaron.'
    },
    {
      q: '¿Puedo comparar un competidor?',
      a: 'El módulo comparativo puede contrastar señales HTML públicas si proporcionas la URL HTTPS de ambos sitios. No accede a ventas, conversiones ni información interna de terceros.'
    },
    {
      q: '¿El análisis es una auditoría completa del negocio?',
      a: 'No. El resultado resume señales observables de las páginas públicas consultadas. No mide ventas, rentabilidad ni desempeño comercial y no sustituye asesoría profesional.',
    },
  ];

  return (
    <div className="bx-landing">
      <header className="bx-header">
        <div className="bx-header-inner">
          <a className="bx-logo" href="#plataforma">
            <span className="bx-logo-icon">
              <span className="material-symbols-outlined">radar</span>
            </span>
            <span>BUSINESS X-RAY</span>
          </a>

          <nav className="bx-nav" aria-label="Navegación principal">
            <a className="active" href="#plataforma">{t.navPlatform}</a>
            <a href="#modulos">{t.navModules}</a>
            <a href="#diagnostico">{t.navDiagnostic}</a>
            <a href="#precios">{t.navPricing}</a>
            <a href="#contacto">{t.navContact}</a>
          </nav>

          <div className="bx-header-actions">
            <div className="bx-lang-switch" role="group" aria-label="Idioma">
              {(['es', 'de', 'en'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`bx-lang-btn ${lang === code ? 'active' : ''}`}
                  onClick={() => onLangChange(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {user ? (
              <button type="button" className="bx-btn-primary" onClick={onEnterDashboard}>
                {t.dashboard}
              </button>
            ) : (
              <>
                <button type="button" className="bx-btn-ghost" onClick={onOpenAuth}>
                  {t.login}
                </button>
                <button type="button" className="bx-btn-primary" onClick={onOpenAuth}>
                  {t.register}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="bx-hero" id="plataforma">
        <div className="bx-hero-glow-1" />
        <div className="bx-hero-glow-2" />
        <div className="bx-container">
          <div className="bx-hero-center">
            <div className="bx-status-pill">
              <span className="bx-pulse-dot" />
              <span>{t.statusPill}</span>
            </div>
            <h1>{t.heroTitle}</h1>
            <p className="bx-hero-sub">{t.heroSub}</p>
          </div>

          <div className="bx-search-box" id="diagnostico">
            <form className="bx-search-form" onSubmit={handleSubmit}>
              <div className="bx-input-group">
                <span className="material-symbols-outlined">travel_explore</span>
                <input
                  type="text"
                  required
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t.searchPlaceholder}
                />
              </div>

              <div className="bx-input-group">
                <span className="material-symbols-outlined">public</span>
                <select aria-label={t.countryLabel} value={country} onChange={(e) => setCountry(e.target.value)}>
                  <option value="">{t.countryLabel}</option>
                  <option value="España">España</option>
                  <option value="Alemania">Alemania</option>
                  <option value="Reino Unido">Reino Unido</option>
                  <option value="Estados Unidos">Estados Unidos</option>
                  <option value="Francia">Francia</option>
                </select>
              </div>

              <div className="bx-input-group">
                <span className="material-symbols-outlined">corporate_fare</span>
                <select aria-label={t.sectorLabel} value={sector} onChange={(e) => setSector(e.target.value)}>
                  <option value="">{t.sectorLabel}</option>
                  <option value="SaaS / Tecnología">SaaS / Tecnología</option>
                  <option value="Retail / E-commerce">Retail / E-commerce</option>
                  <option value="Finanzas / Banca">Finanzas / Banca</option>
                  <option value="Industria / Manufactura">Industria / Manufactura</option>
                  <option value="Servicios B2B">Servicios B2B</option>
                </select>
              </div>

              <button type="submit" className="bx-btn-gold" disabled={analyzing}>
                <span>{analyzing ? 'ANALIZANDO...' : t.startBtn}</span>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
              </button>
            </form>
          </div>

          <div className="bx-trust-strip">
            <div>
              <strong>12 / 12</strong>
              <span>{t.stat1Label}</span>
            </div>
            <div>
              <strong>HTML</strong>
              <span>{t.stat2Label}</span>
            </div>
            <div>
              <strong>Variable</strong>
              <span>{t.stat3Label}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="bx-section" id="modulos">
        <div className="bx-container">
          <div className="bx-section-head">
            <div>
              <span className="bx-eyebrow-pill">{t.modulesEyebrow}</span>
              <h2>{t.modulesTitle}</h2>
              <p>{t.modulesSub}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#44474d', fontSize: 13, fontWeight: 500 }}>
              <span className="material-symbols-outlined" style={{ color: '#735c00', fontSize: 18 }}>verified</span>
              <span>{t.modulesSync}</span>
            </div>
          </div>

          <div className="bx-modules-grid">
            {STITCH_MODULES.map((mod) => (
              <button
                key={mod.number}
                type="button"
                className="bx-module-card"
                onClick={() => onSelectModule(mod)}
              >
                <div className="bx-module-icon">
                  <span className="material-symbols-outlined">{mod.icon}</span>
                </div>
                <h3>{mod.number} · {mod.title}</h3>
                <p>{mod.description[lang]}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bx-section bx-section-alt" id="precios">
        <div className="bx-container">
          <div className="bx-section-center">
            <span className="bx-eyebrow-pill">{t.pricingEyebrow}</span>
            <h2>{t.pricingTitle}</h2>
            <p>{t.pricingSub}</p>
          </div>

          <div className="bx-pricing-grid">
            <div className="bx-plan-card">
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#000a1f' }}>PRUEBA GRATIS</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#44474d' }}>Prueba la plataforma sin compromiso</p>
                <div className="bx-plan-price">
                  <strong>0€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>2 análisis al mes</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Informe público básico</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Exportación JSON</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-ghost" style={{ border: '1px solid #c5c6ce', width: '100%' }} onClick={user ? onEnterDashboard : onOpenAuth}>
                Empezar gratis
              </button>
            </div>

            <div className="bx-plan-card">
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#000a1f' }}>PRO</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#44474d' }}>Para consultores y analistas</p>
                <div className="bx-plan-price">
                  <strong>19,99€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>30 análisis mensuales</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>12 módulos con alcance ampliado</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Historial y exportación</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-primary" style={{ width: '100%' }} onClick={() => onCheckoutPlan('pro')} disabled={!billingAvailable}>
                {billingAvailable ? 'Seleccionar PRO' : 'Pagos no habilitados'}
              </button>
            </div>

            <div className="bx-plan-card recommended">
              <div className="bx-plan-badge">RECOMENDADO</div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#000a1f' }}>BUSINESS</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#44474d' }}>Para equipos directivos y agencias</p>
                <div className="bx-plan-price">
                  <strong>49,99€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>300 análisis mensuales</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>Todos los módulos de revisión</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>Google, Places y Gemini sujetos a configuración</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-gold" onClick={() => onCheckoutPlan('business')} disabled={!billingAvailable}>
                {billingAvailable ? 'Activar BUSINESS' : 'Pagos no habilitados'}
              </button>
            </div>

            <div className="bx-plan-card enterprise">
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#ffffff' }}>ENTERPRISE</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(215,226,255,0.8)' }}>Corporaciones, fondos y equipos</p>
                <div className="bx-plan-price">
                  <strong style={{ fontSize: 28, color: '#fed65b' }}>99,99€</strong><span style={{ color: 'rgba(215,226,255,0.8)' }}>/mes</span>
                </div>
                <ul className="bx-plan-list" style={{ color: '#d7e2ff' }}>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>Análisis sin límite práctico</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>Todos los módulos e integraciones</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>Asistencia personalizada</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-gold" onClick={() => onCheckoutPlan('enterprise')} disabled={!billingAvailable}>
                {billingAvailable ? 'Activar ENTERPRISE' : 'Pagos no habilitados'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bx-section bx-contact-section" id="comentarios">
        <div className="bx-container">
          <div className="bx-section-center">
            <span className="bx-eyebrow-pill">COMENTARIOS Y CONTACTO</span>
            <h2>Háblanos o comparte tu experiencia</h2>
            <p>El equipo revisará tu solicitud antes de responder.</p>
          </div>

          <div className="bx-contact-grid">
            <div className="bx-contact-card">
              <h3>Contacto directo</h3>
              <p>WhatsApp y correo disponibles para consultas sobre planes, informes y asistencia personalizada.</p>
              <a className="bx-contact-link" href="mailto:joelvalere23@gmail.com">
                <span className="material-symbols-outlined">mail</span>
                joelvalere23@gmail.com
              </a>
              <a className="bx-contact-link" href="https://wa.me/4915510142780" target="_blank" rel="noreferrer noopener">
                <span className="material-symbols-outlined">chat</span>
                +49 155 10142780
              </a>

              <form className="bx-contact-form" onSubmit={submitContact}>
                <input required value={contactName} onChange={(event) => setContactName(event.target.value)} placeholder="Nombre" minLength={2} maxLength={120} />
                <input required type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="Correo electrónico" maxLength={254} />
                <input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} placeholder="WhatsApp o teléfono (opcional)" maxLength={40} />
                <textarea required value={contactMessage} onChange={(event) => setContactMessage(event.target.value)} rows={4} placeholder="¿Cómo podemos ayudarte?" minLength={10} maxLength={2000} />
                <button type="submit" className="bx-btn-primary" disabled={contactSending}>{contactSending ? 'Enviando…' : 'Enviar consulta'}</button>
                {contactStatus && <p className="bx-form-status" role="status">{contactStatus}</p>}
              </form>
            </div>

            <div className="bx-review-card">
              <h3>Opiniones del servicio</h3>
              {reviews.length === 0 ? (
                <p className="bx-review-empty">Todavía no hay opiniones publicadas. Sé el primero en compartir tu experiencia después de revisar el servicio.</p>
              ) : (
                <div className="bx-review-list">
                  {reviews.map((review) => (
                    <article className="bx-review-item" key={`${review.name}-${review.created_at}`}>
                      <div className="bx-review-heading">
                        <strong>{review.name}</strong>
                        <span aria-label={`${review.rating} de 5 estrellas`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                      </div>
                      <p>{review.comment}</p>
                    </article>
                  ))}
                </div>
              )}

              <form className="bx-review-form" onSubmit={submitReview}>
                <input required value={reviewName} onChange={(event) => setReviewName(event.target.value)} placeholder="Tu nombre" minLength={2} maxLength={80} />
                <label>
                  <span>Valoración</span>
                  <select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>{rating} estrellas</option>
                    ))}
                  </select>
                </label>
                <textarea required value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} rows={3} placeholder="Cuéntanos tu experiencia..." minLength={10} maxLength={1000} />
                <button type="submit" className="bx-btn-gold">Publicar opinión</button>
                {reviewStatus && <p className="bx-form-status" role="status">{reviewStatus}</p>}
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="bx-section">
        <div className="bx-container">
          <div className="bx-section-center">
            <span className="bx-eyebrow-pill">{t.faqEyebrow}</span>
            <h2>{t.faqTitle}</h2>
          </div>

          <div className="bx-faq-list">
            {faqs.map((item, idx) => (
              <div className="bx-faq-item" key={item.q}>
                <button
                  type="button"
                  className="bx-faq-btn"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                >
                  <span>{item.q}</span>
                  <span
                    className="material-symbols-outlined"
                    style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'rotate(0deg)', transition: '150ms ease' }}
                  >
                    expand_more
                  </span>
                </button>
                {openFaq === idx && <div className="bx-faq-body">{item.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bx-footer" id="contacto">
        <div className="bx-container">
          <div className="bx-footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span className="bx-logo-icon" style={{ border: '1px solid rgba(254,214,91,0.3)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>radar</span>
                </span>
                <strong style={{ fontSize: 17 }}>BUSINESS X-RAY</strong>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.6, color: 'rgba(215,226,255,0.75)', margin: 0 }}>
                Inteligencia empresarial impulsada por IA para directivos, analistas financieros y consultoras estratégicas.
              </p>
            </div>

            <div>
              <h4>Plataforma</h4>
              <ul>
                <li><a href="#modulos">12 Módulos de Inteligencia</a></li>
                <li><a href="#diagnostico">Motor de Diagnóstico IA</a></li>
                <li><a href="#precios">Planes y Licencias</a></li>
                <li><button type="button" className="bx-footer-link" onClick={onEnterDashboard}>Dashboard Operativo</button></li>
              </ul>
            </div>

            <div>
              <h4>Legal y Seguridad</h4>
              <ul>
                <li><button type="button" className="bx-footer-link" onClick={() => onOpenLegal('privacy')}>Política de Privacidad</button></li>
                <li><button type="button" className="bx-footer-link" onClick={() => onOpenLegal('terms')}>Términos de Servicio</button></li>
                <li><a href="#contacto">Seguridad SSRF &amp; AES-256</a></li>
              </ul>
            </div>

            <div>
              <h4>Contacto Directo</h4>
              <ul>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(215,226,255,0.85)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fed65b' }}>mail</span>
                  <a href="mailto:joelvalere23@gmail.com" style={{ color: 'inherit' }}>joelvalere23@gmail.com</a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(215,226,255,0.85)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fed65b' }}>chat</span>
                  <a href="https://wa.me/4915510142780" target="_blank" rel="noreferrer noopener" style={{ color: 'inherit' }}>+49 155 10142780</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="bx-footer-bottom">
            <p style={{ margin: 0 }}>© {new Date().getFullYear()} BUSINESS X-RAY. Todos los derechos reservados.</p>
            <div style={{ display: 'flex', gap: 20 }}>
              <button type="button" className="bx-footer-link" onClick={() => onOpenLegal('privacy')}>Privacidad</button>
              <button type="button" className="bx-footer-link" onClick={() => onOpenLegal('terms')}>Términos</button>
            </div>
          </div>
        </div>
      </footer>

      <button type="button" className="bx-fab-ai" onClick={onOpenAiAssistant}>
        <span className="material-symbols-outlined" style={{ color: '#fed65b', fontSize: 20 }}>graphic_eq</span>
        <span>{t.fabAi}</span>
      </button>
    </div>
  );
}
