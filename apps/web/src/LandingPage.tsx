import { useState } from 'react';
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
      es: 'Auditoría técnica de arquitectura web, velocidad, stack tecnológico y puntos de fuga de conversión.',
      de: 'Technisches Audit von Web-Architektur, Geschwindigkeit, Tech-Stack und Conversion-Lecks.',
      en: 'Technical audit of web architecture, speed, tech stack, and conversion leaks.',
    },
  },
  {
    number: '02',
    icon: 'troubleshoot',
    title: 'Digital X-Ray',
    description: {
      es: 'Evaluación profunda de madurez digital, canales de adquisición y coherencia de marca.',
      de: 'Tiefgehende Bewertung der digitalen Reife, Akquise-Kanäle und Marken-Kohärenz.',
      en: 'Deep evaluation of digital maturity, acquisition channels, and brand consistency.',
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
      es: 'Monitorización de señales de confianza, reseñas públicas verificadas y percepción.',
      de: 'Überwachung von Vertrauenssignalen, öffentlichen Bewertungen und Wahrnehmung.',
      en: 'Monitoring of trust signals, verified public reviews, and brand perception.',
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
      es: 'Detección de cuellos de botella en captación, formularios, flujos y contacto.',
      de: 'Erkennung von Engpässen bei Lead-Erfassung, Formularen, Flows und Kontakt.',
      en: 'Detection of bottlenecks in lead capture, forms, flows, and contact channels.',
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
      es: 'Identificación automática de palancas de automatización e IA de alto impacto.',
      de: 'Automatische Identifikation wirkungsvoller KI- und Automatisierungshebel.',
      en: 'Automatic identification of high-impact AI and automation levers.',
    },
  },
  {
    number: '09',
    icon: 'trending_up',
    title: 'Growth Scenarios',
    description: {
      es: 'Simulación de escenarios de expansión, palancas de conversión y sensibilidad al riesgo.',
      de: 'Simulation von Wachstumsszenarien, Conversion-Hebeln und Risikosensitivität.',
      en: 'Simulation of growth scenarios, conversion levers, and risk sensitivity.',
    },
  },
  {
    number: '10',
    icon: 'lightbulb',
    title: 'Solution Generator',
    description: {
      es: 'Hoja de ruta accionable con iniciativas priorizadas por impacto, esfuerzo y evidencia.',
      de: 'Umsetzbarer Fahrplan mit Initiativen priorisiert nach Wirkung, Aufwand und Beleg.',
      en: 'Actionable roadmap with initiatives prioritized by impact, effort, and evidence.',
    },
  },
  {
    number: '11',
    icon: 'description',
    title: 'Executive Reports',
    description: {
      es: 'Generación instantánea de informes ejecutivos exportables en JSON y PDF.',
      de: 'Sofortige Erstellung exportierbarer Executive Reports als JSON und PDF.',
      en: 'Instant generation of exportable executive reports in JSON and PDF.',
    },
  },
  {
    number: '12',
    icon: 'graphic_eq',
    title: 'Voice & AI Assistant',
    description: {
      es: 'Asistente conversacional y de voz IA conectado a tu diagnóstico en tiempo real.',
      de: 'KI-Sprach- und Chat-Assistent verbunden mit Ihrer Echtzeit-Diagnose.',
      en: 'AI voice and chat assistant connected to your real-time diagnostic.',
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
    navModules: '12 Módulos',
    navDiagnostic: 'Diagnóstico IA',
    navPricing: 'Precios',
    navContact: 'Contacto',
    login: 'Login',
    register: 'Registro',
    dashboard: 'Ir al Dashboard',
    statusPill: '12 MÓDULOS DISPONIBLES · COBERTURA SEGÚN FUENTES',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Explora señales públicas de sitios web y, cuando estén configuradas y autorizadas, fuentes externas. Cada informe indica evidencia, cobertura y limitaciones; no sustituye una auditoría empresarial.',
    searchPlaceholder: 'Introduce URL HTTPS o nombre comercial',
    countryLabel: 'País',
    sectorLabel: 'Sector',
    startBtn: 'START BUSINESS DIAGNOSTIC',
    stat1Label: 'Módulos de diagnóstico activos',
    stat2Label: 'Fuentes sujetas a disponibilidad',
    stat3Label: 'Duración según la fuente',
    modulesEyebrow: 'ARQUITECTURA MODULAR',
    modulesTitle: '12 Módulos de Inteligencia',
    modulesSub: 'Cada diagnóstico activa motores especializados para entregar una radiografía integral con hechos, señales observadas e hipótesis trazables.',
    modulesSync: 'Sincronización en tiempo real',
    pricingEyebrow: 'MODELOS DE LICENCIA',
    pricingTitle: 'Planes de Suscripción',
    pricingSub: 'Escala tu capacidad de diagnóstico corporativo desde auditorías puntuales hasta inteligencia continua para toda tu organización.',
    faqEyebrow: 'SOPORTE EJECUTIVO',
    faqTitle: 'Preguntas Frecuentes',
    fabAi: 'HABLAR CON BUSINESS X-RAY AI',
  },
  de: {
    navPlatform: 'Plattform',
    navModules: '12 Module',
    navDiagnostic: 'KI-Diagnose',
    navPricing: 'Preise',
    navContact: 'Kontakt',
    login: 'Anmelden',
    register: 'Registrieren',
    dashboard: 'Zum Dashboard',
    statusPill: '12 MODULE VERFÜGBAR · ABDECKUNG ABHÄNGIG VON QUELLEN',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Untersuchen Sie öffentliche Website-Signale und, sofern eingerichtet und autorisiert, externe Quellen. Jeder Bericht weist Belege, Abdeckung und Einschränkungen aus und ersetzt kein vollständiges Unternehmens-Audit.',
    searchPlaceholder: 'HTTPS-URL oder Firmennamen eingeben',
    countryLabel: 'Land',
    sectorLabel: 'Branche',
    startBtn: 'DIAGNOSE STARTEN',
    stat1Label: 'Aktive Diagnosemodule',
    stat2Label: 'Quellen je nach Verfügbarkeit',
    stat3Label: 'Dauer abhängig von der Quelle',
    modulesEyebrow: 'MODULARE ARCHITEKTUR',
    modulesTitle: '12 Intelligenz-Module',
    modulesSub: 'Jede Diagnose aktiviert spezialisierte Engines für eine 360-Grad-Analyse mit nachvollziehbaren Fakten und Empfehlungen.',
    modulesSync: 'Echtzeit-Synchronisierung',
    pricingEyebrow: 'LIZENZMODELLE',
    pricingTitle: 'Abonnement-Pläne',
    pricingSub: 'Skalieren Sie Ihre Unternehmensdiagnose von Einzel-Audits bis hin zur kontinuierlichen Analyse für Ihr Team.',
    faqEyebrow: 'EXECUTIVE SUPPORT',
    faqTitle: 'Häufige Fragen',
    fabAi: 'MIT BUSINESS X-RAY AI SPRECHEN',
  },
  en: {
    navPlatform: 'Platform',
    navModules: '12 Modules',
    navDiagnostic: 'AI Diagnostic',
    navPricing: 'Pricing',
    navContact: 'Contact',
    login: 'Login',
    register: 'Sign Up',
    dashboard: 'Open Dashboard',
    statusPill: '12 MODULES AVAILABLE · COVERAGE DEPENDS ON SOURCES',
    heroTitle: 'SEE THE PROBLEM. DISCOVER THE OPPORTUNITY. TRANSFORM THE BUSINESS.',
    heroSub: 'Explore public website signals and, when configured and authorized, external sources. Each report states its evidence, coverage, and limitations; it is not a complete business audit.',
    searchPlaceholder: 'Enter HTTPS URL or business name',
    countryLabel: 'Country',
    sectorLabel: 'Sector',
    startBtn: 'START BUSINESS DIAGNOSTIC',
    stat1Label: 'Active diagnostic modules',
    stat2Label: 'Sources depend on availability',
    stat3Label: 'Duration depends on sources',
    modulesEyebrow: 'MODULAR ARCHITECTURE',
    modulesTitle: '12 Intelligence Modules',
    modulesSub: 'Every diagnostic runs specialized engines to deliver a complete X-ray separating observed facts from AI hypotheses.',
    modulesSync: 'Real-time synchronization',
    pricingEyebrow: 'LICENSING MODELS',
    pricingTitle: 'Subscription Plans',
    pricingSub: 'Scale your corporate diagnostic capacity from one-off audits to continuous intelligence for your organization.',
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
  onCheckoutPlan: (plan: 'pro' | 'business') => void;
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
  onOpenAiAssistant,
  onOpenLegal,
}: Props) {
  const [searchInput, setSearchInput] = useState('');
  const [country, setCountry] = useState('');
  const [sector, setSector] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const t = COPY[lang];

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
      q: '¿Cómo garantizan la seguridad y confidencialidad de los diagnósticos?',
      a: 'Las sesiones usan cookies HTTP-only, los tokens OAuth se cifran con AES-256-GCM en servidor, y el escáner bloquea redes privadas (protección SSRF). Los datos financieros privados solo se analizan si tú los aportas explícitamente.',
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
                <h3 style={{ margin: 0, fontSize: 18, color: '#000a1f' }}>GRATIS</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#44474d' }}>Empieza con diagnósticos públicos</p>
                <div className="bx-plan-price">
                  <strong>0€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>3 análisis al mes</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Historial de informes</span></li>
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
                  <strong>19€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>30 diagnósticos completos/mes</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Acceso a los 12 Módulos IA</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#0f213e' }}>check_circle</span><span>Google Search Console y Analytics 4</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-primary" style={{ width: '100%' }} onClick={() => onCheckoutPlan('pro')}>
                Seleccionar PRO
              </button>
            </div>

            <div className="bx-plan-card recommended">
              <div className="bx-plan-badge">RECOMENDADO</div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#000a1f' }}>BUSINESS</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#44474d' }}>Para equipos directivos y agencias</p>
                <div className="bx-plan-price">
                  <strong>49€</strong><span>/mes</span>
                </div>
                <ul className="bx-plan-list">
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>150 diagnósticos al mes</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>12 Módulos + Simulador Growth Scenarios</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#735c00' }}>check_circle</span><span>GSC, GA4, Places y Asistente IA</span></li>
                </ul>
              </div>
              <button type="button" className="bx-btn-gold" onClick={() => onCheckoutPlan('business')}>
                Activar BUSINESS
              </button>
            </div>

            <div className="bx-plan-card enterprise">
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: '#ffffff' }}>ENTERPRISE</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(215,226,255,0.8)' }}>Corporaciones y fondos</p>
                <div className="bx-plan-price">
                  <strong style={{ fontSize: 28, color: '#fed65b' }}>A medida</strong>
                </div>
                <ul className="bx-plan-list" style={{ color: '#d7e2ff' }}>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>API dedicada e integración ERP/CRM</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>Modelos IA privados y SSO</span></li>
                  <li><span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fed65b' }}>check_circle</span><span>Informes White-Label</span></li>
                </ul>
              </div>
              <a
                href="#contacto"
                className="bx-btn-ghost"
                style={{ background: '#ffffff', color: '#000a1f', textAlign: 'center', textDecoration: 'none', display: 'block' }}
              >
                Contactar Ventas
              </a>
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
                  <a href="mailto:alnel2310@businessxray.es">alnel2310@businessxray.es</a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(215,226,255,0.85)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fed65b' }}>mail</span>
                  <a href="mailto:joelvalere23@gmail.com">joelvalere23@gmail.com</a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(215,226,255,0.85)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fed65b' }}>chat</span>
                  <a href="https://wa.me/4915510142780" target="_blank" rel="noreferrer">WhatsApp: +49 155 101 42780</a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(215,226,255,0.85)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fed65b' }}>location_on</span>
                  <span>Madrid · Frankfurt · Londres</span>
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
