import { useMemo, useState } from 'react';
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, BarChart3, Check, ChevronDown,
  CircleHelp, ClipboardList, Compass, FileSearch, Globe2, Link2, Menu,
  Plus, Search, Settings2, ShieldCheck, Sparkles, Store, Target,
} from 'lucide-react';

type Language = 'es' | 'en';
type Page = 'overview' | 'new' | 'reports' | 'settings';
type Report = { id: string; company: string; source: string; createdAt: string; isDemo: boolean };

const copy = {
  es: {
    overview: 'Resumen', newAnalysis: 'Nuevo análisis', reports: 'Mis informes', settings: 'Ajustes',
    title: 'Analiza un negocio con claridad', subtitle: 'Detecta oportunidades con evidencia y decide qué mejorar primero.',
    placeholderUrl: 'Pega el sitio web de una empresa', placeholderSearch: 'Nombre de empresa, sector o ciudad', analyze: 'Analizar negocio', searchInstead: 'o buscar por nombre', ownBusiness: 'Quiero analizar mi propio negocio',
    demoTitle: 'Informe de demostración', sample: 'DATOS DE EJEMPLO', notReal: 'No es una empresa real', pulse: 'Pulso del negocio', pulseDesc: 'Lectura orientativa de presencia digital y señales comerciales.', good: 'Buen punto de partida', goodDesc: 'La demostración muestra fortalezas y oportunidades para explicar el informe.',
    evidence: 'Evidencia por área', evidenceDesc: 'Hallazgos, nivel de confianza y una conclusión accionable.', priorities: 'Prioridades sugeridas', prioritiesDesc: 'Ordenadas por impacto estimado y esfuerzo de implementación.',
    strong: 'Fuerte', improve: 'Mejorable', confidence: 'Confianza', source: 'Fuente', sourceDesc: 'Contenido del sitio (ejemplo de interfaz)', coverage: 'Cobertura', areas: '3 áreas ilustrativas', date: 'Fecha', sampleOnly: 'Este informe usa datos ficticios. El análisis en vivo todavía no está conectado.',
    finding1: 'Presencia digital', finding1Text: 'El sitio reúne la información principal y facilita entender cómo contactar al negocio.', finding2: 'Claridad de oferta', finding2Text: 'La propuesta podría explicar mejor qué hace distinto a este negocio para sus clientes.', finding3: 'Experiencia del cliente', finding3Text: 'Sería útil mostrar opciones claras de pedido, reserva o consulta.',
    priority1: 'Aclarar la propuesta de valor', priority1Text: 'Explica en una frase a quién ayudas y qué resultado ofreces.', priority2: 'Mostrar opiniones de clientes', priority2Text: 'Añade reseñas verificables para responder dudas frecuentes.', priority3: 'Facilitar el siguiente paso', priority3Text: 'Destaca cómo pedir, reservar o solicitar información.', impact: 'Impacto', effort: 'Esfuerzo', high: 'Alto', medium: 'Medio', low: 'Bajo', done: 'Hecho', markDone: 'Marcar como hecho', openDetails: 'Ver evidencia', hideDetails: 'Ocultar evidencia', download: 'Descargar informe',
    howToStart: 'Empieza un análisis', analyzePublic: 'Analizar empresa', analyzeOwn: 'Mi negocio', publicDesc: 'Usa una URL o busca una empresa para preparar una vista de demostración.', ownDesc: 'Cuéntanos algunos detalles no sensibles para crear un diagnóstico guiado.', businessName: 'Nombre del negocio', website: 'Sitio web (opcional)', sector: 'Sector', country: 'País o región', goal: '¿Qué quieres mejorar primero?', goalPlaceholder: 'Por ejemplo: recibir más consultas desde la web', createDemo: 'Crear diagnóstico de demostración', back: 'Volver al resumen',
    reportsTitle: 'Tus informes', reportsSub: 'Análisis recientes guardados en este navegador.', noReports: 'Todavía no hay informes creados.', startNow: 'Iniciar un análisis', openReport: 'Abrir informe', demoReport: 'Informe de demostración',
    settingsTitle: 'Ajustes', settingsSub: 'Personaliza tu experiencia en este prototipo.', language: 'Idioma de la interfaz', spanish: 'Español', english: 'English', privacyTitle: 'Privacidad en esta demo', privacyText: 'Los datos que introduces se usan solo en esta sesión del navegador. No se envían a ningún servicio ni se guardan en una cuenta.', connectionTitle: 'Análisis en vivo', connectionText: 'La consulta de sitios, búsqueda de empresas, cuentas y pagos todavía no está conectada.',
    prototypeNotice: 'Prototipo: no se consultó la empresa ni el sitio web.', demoReady: 'Vista de demostración preparada', companyRequired: 'Escribe un nombre o una dirección web para continuar.', footer: 'Una lectura clara para decidir qué mejorar.', sectors: ['Selecciona un sector', 'Alimentación y hostelería', 'Salud y bienestar', 'Comercio minorista', 'Servicios profesionales', 'Tecnología', 'Otro'],
  },
  en: {
    overview: 'Overview', newAnalysis: 'New analysis', reports: 'My reports', settings: 'Settings',
    title: 'See your business clearly', subtitle: 'Find opportunities with evidence and decide what to improve first.',
    placeholderUrl: 'Paste a company website', placeholderSearch: 'Company name, industry, or city', analyze: 'Analyze business', searchInstead: 'or search by name', ownBusiness: 'I want to analyze my own business',
    demoTitle: 'Demonstration report', sample: 'SAMPLE DATA', notReal: 'Not a real company', pulse: 'Business pulse', pulseDesc: 'An illustrative read of digital presence and commercial signals.', good: 'A good starting point', goodDesc: 'This demo shows strengths and opportunities to explain the report.',
    evidence: 'Evidence by area', evidenceDesc: 'Findings, confidence level, and an actionable conclusion.', priorities: 'Suggested priorities', prioritiesDesc: 'Ordered by estimated impact and implementation effort.',
    strong: 'Strong', improve: 'Could improve', confidence: 'Confidence', source: 'Source', sourceDesc: 'Website content (interface example)', coverage: 'Coverage', areas: '3 illustrative areas', date: 'Date', sampleOnly: 'This report uses fictional data. Live analysis is not connected yet.',
    finding1: 'Digital presence', finding1Text: 'The site brings together key information and makes it easy to contact the business.', finding2: 'Offer clarity', finding2Text: 'The offer could better explain what makes this business different for its customers.', finding3: 'Customer experience', finding3Text: 'Clear options for ordering, booking, or asking a question would help.',
    priority1: 'Clarify the value proposition', priority1Text: 'Explain in one sentence who you help and what outcome you offer.', priority2: 'Show customer feedback', priority2Text: 'Add verifiable reviews to address common questions.', priority3: 'Make the next step easier', priority3Text: 'Highlight how to order, book, or request information.', impact: 'Impact', effort: 'Effort', high: 'High', medium: 'Medium', low: 'Low', done: 'Done', markDone: 'Mark as done', openDetails: 'View evidence', hideDetails: 'Hide evidence', download: 'Download report',
    howToStart: 'Start an analysis', analyzePublic: 'Analyze a company', analyzeOwn: 'My business', publicDesc: 'Use a URL or search for a company to prepare a demonstration view.', ownDesc: 'Share a few non-sensitive details for a guided demonstration.', businessName: 'Business name', website: 'Website (optional)', sector: 'Industry', country: 'Country or region', goal: 'What would you like to improve first?', goalPlaceholder: 'For example: get more enquiries from the website', createDemo: 'Create demo diagnosis', back: 'Back to overview',
    reportsTitle: 'Your reports', reportsSub: 'Recent analyses saved in this browser.', noReports: 'No reports have been created yet.', startNow: 'Start an analysis', openReport: 'Open report', demoReport: 'Demonstration report',
    settingsTitle: 'Settings', settingsSub: 'Customize your experience in this prototype.', language: 'Interface language', spanish: 'Español', english: 'English', privacyTitle: 'Privacy in this demo', privacyText: 'Details you enter are used only in this browser session. They are not sent to any service or saved to an account.', connectionTitle: 'Live analysis', connectionText: 'Website checks, company search, accounts, and payments are not connected yet.',
    prototypeNotice: 'Prototype: the company or website was not checked.', demoReady: 'Demonstration view is ready', companyRequired: 'Enter a name or website address to continue.', footer: 'A clear view to decide what to improve.', sectors: ['Choose an industry', 'Food and hospitality', 'Health and wellness', 'Retail', 'Professional services', 'Technology', 'Other'],
  },
} as const;

const findings = [
  { title: 'finding1', body: 'finding1Text', state: 'strong', confidence: 92, icon: Globe2 },
  { title: 'finding2', body: 'finding2Text', state: 'improve', confidence: 86, icon: Target },
  { title: 'finding3', body: 'finding3Text', state: 'improve', confidence: 80, icon: Store },
] as const;

const priorities = [
  { title: 'priority1', body: 'priority1Text', impact: 'high', effort: 'low' },
  { title: 'priority2', body: 'priority2Text', impact: 'medium', effort: 'low' },
  { title: 'priority3', body: 'priority3Text', impact: 'high', effort: 'medium' },
] as const;

function App() {
  const [language, setLanguage] = useState<Language>('es');
  const [page, setPage] = useState<Page>('overview');
  const [searchMode, setSearchMode] = useState(false);
  const [ownMode, setOwnMode] = useState(false);
  const [query, setQuery] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [sector, setSector] = useState('');
  const [country, setCountry] = useState('');
  const [goal, setGoal] = useState('');
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [complete, setComplete] = useState<number[]>([]);
  const [reports, setReports] = useState<Report[]>([{ id: 'demo', company: 'Panadería La Espiga', source: 'demo', createdAt: 'Demostración', isDemo: true }]);
  const [activeReport, setActiveReport] = useState<Report>(reports[0]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const t = copy[language];

  const nav = useMemo(() => [
    { id: 'overview' as const, label: t.overview, icon: BarChart3 },
    { id: 'new' as const, label: t.newAnalysis, icon: Plus },
    { id: 'reports' as const, label: t.reports, icon: ClipboardList },
    { id: 'settings' as const, label: t.settings, icon: Settings2 },
  ], [t]);

  const startUrlAnalysis = () => {
    const value = query.trim();
    if (!value) { setNotice(t.companyRequired); return; }
    const isUrl = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}/i.test(value);
    const title = isUrl ? value.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0] : value;
    const report = { id: `${Date.now()}`, company: title, source: 'prototype', createdAt: new Date().toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US'), isDemo: true };
    setActiveReport(report);
    setReports((items) => [report, ...items.filter((item) => item.id !== 'demo')]);
    setNotice(t.prototypeNotice);
    setPage('overview');
    setOwnMode(false);
    setExpanded(null);
  };

  const startOwnAnalysis = () => {
    if (!businessName.trim()) { setNotice(t.companyRequired); return; }
    const report = { id: `${Date.now()}`, company: businessName.trim(), source: 'self', createdAt: new Date().toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US'), isDemo: true };
    setActiveReport(report);
    setReports((items) => [report, ...items.filter((item) => item.id !== 'demo')]);
    setNotice(t.demoReady);
    setPage('overview');
    setOwnMode(false);
    setExpanded(null);
  };

  const downloadReport = () => {
    const payload = { company: activeReport.company, type: 'demonstration', notice: t.sampleOnly, findings: findings.map((item) => ({ title: t[item.title], summary: t[item.body], confidence: `${item.confidence}%` })), priorities: priorities.map((item) => ({ title: t[item.title], impact: t[item.impact], effort: t[item.effort] })) };
    const file = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `business-x-ray-${activeReport.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const choosePage = (next: Page) => { setPage(next); setNotice(''); setMobileMenu(false); };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => choosePage('overview')} aria-label="Business X-Ray, resumen">
          <span className="brand-mark" aria-hidden="true"><i /><i /></span>
          <span className="brand-name">BUSINESS<br /><b>X-RAY</b></span>
        </button>
        <div className="side-caption">{language === 'es' ? 'ESPACIO DE TRABAJO' : 'WORKSPACE'}</div>
        <nav className="side-nav" aria-label={language === 'es' ? 'Navegación principal' : 'Main navigation'}>
          {nav.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => choosePage(id)} className={`nav-item ${page === id ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-box"><CircleHelp size={17} /><div><strong>{language === 'es' ? '¿Necesitas ayuda?' : 'Need help?'}</strong><span>{language === 'es' ? 'Conoce cómo funciona' : 'Learn how it works'}</span></div><ArrowUpRight size={14} /></div>
          <div className="profile-row"><div className="avatar">BX</div><div><strong>{language === 'es' ? 'Espacio personal' : 'Personal workspace'}</strong><span>{language === 'es' ? 'Plan de demostración' : 'Demo plan'}</span></div><ChevronDown size={16} /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Abrir menú"><Menu size={21} /></button>
          <div className="breadcrumb"><span>Business X-Ray</span><span className="crumb-slash">/</span><strong>{nav.find((item) => item.id === page)?.label}</strong></div>
          <div className="topbar-actions"><div className="demo-chip"><span className="demo-dot" />{language === 'es' ? 'Modo demostración' : 'Demo mode'}</div><button className="language-button" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')} aria-label="Change language"><Globe2 size={16} /><span>{language.toUpperCase()}</span></button></div>
        </header>

        <div className="content-wrap">
          {page === 'overview' && <>
            <section className="page-heading">
              <div><h1>{t.title}</h1><p>{t.subtitle}</p></div>
              <button className="quiet-button export-top" onClick={downloadReport}><ArrowDownToLine size={16} />{t.download}</button>
            </section>
            <section className="analyzer" aria-label={language === 'es' ? 'Analizar empresa' : 'Analyze a company'}>
              <div className="input-line">
                <div className="analysis-input-wrap"><Link2 size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && startUrlAnalysis()} placeholder={searchMode ? t.placeholderSearch : t.placeholderUrl} aria-label={searchMode ? t.placeholderSearch : t.placeholderUrl} /></div>
                <button className="primary-button" onClick={startUrlAnalysis}>{t.analyze}<ArrowRight size={17} /></button>
              </div>
              <div className="analyzer-links"><button className="text-link" onClick={() => setSearchMode(!searchMode)}><Search size={14} />{searchMode ? t.placeholderUrl : t.searchInstead}</button><span className="link-divider" /><button className="text-link" onClick={() => { setPage('new'); setOwnMode(true); setNotice(''); }}>{t.ownBusiness}<ArrowUpRight size={14} /></button></div>
              {notice && <div className="notice-line"><ShieldCheck size={15} />{notice}</div>}
            </section>

            <section className="report-section">
              <div className="report-heading"><div><div className="report-title-row"><h2>{t.demoTitle}</h2><span className="sample-label"><Sparkles size={12} />{t.sample}</span></div><p>{t.notReal}</p></div><button className="report-action" onClick={downloadReport}><ArrowDownToLine size={16} /><span>{t.download}</span></button></div>
              <h3 className="company-title">{activeReport.company}</h3>
              <div className="report-grid">
                <div className="report-main">
                  <section className="pulse-section">
                    <div className="pulse-copy"><h3>{t.pulse}</h3><p>{t.pulseDesc}</p></div>
                    <div className="score-ring" aria-label="Puntuación de ejemplo 72 de 100"><div><strong>72</strong><span>/ 100</span></div></div>
                    <div className="pulse-summary"><span className="summary-tag"><span className="green-dot" />{t.good}</span><p>{t.goodDesc}</p></div>
                  </section>
                  <section className="evidence-section">
                    <div className="section-title"><div><h3>{t.evidence}</h3><p>{t.evidenceDesc}</p></div><button className="icon-button" onClick={() => setExpanded(expanded === -1 ? null : -1)} aria-label={expanded === -1 ? t.hideDetails : t.openDetails}><FileSearch size={18} /></button></div>
                    <div className="finding-list">
                      {findings.map((item, index) => {
                        const Icon = item.icon;
                        const isExpanded = expanded === index || expanded === -1;
                        return <article className={`finding ${isExpanded ? 'finding-expanded' : ''}`} key={item.title}>
                          <button className="finding-row" onClick={() => setExpanded(isExpanded && expanded !== -1 ? null : index)} aria-expanded={isExpanded}>
                            <span className="finding-icon"><Icon size={18} strokeWidth={1.8} /></span><strong className="finding-name">{t[item.title]}</strong><span className={`status-pill ${item.state}`}>{t[item.state]}</span><span className="confidence"><small>{t.confidence}</small><b>{item.confidence}%</b></span><span className="finding-chevron"><ChevronDown size={16} /></span>
                          </button>
                          <p className="finding-summary">{t[item.body]}</p>
                          {isExpanded && <div className="evidence-detail"><div className="detail-label"><ShieldCheck size={14} />{language === 'es' ? 'Evidencia ilustrativa' : 'Illustrative evidence'}</div><p>{index === 0 ? (language === 'es' ? 'En un análisis real aquí aparecerían las páginas revisadas, el fragmento observado y la fecha de consulta.' : 'A real analysis would show the pages reviewed, observed excerpt, and date checked here.') : (language === 'es' ? 'Este hallazgo es una hipótesis de ejemplo. Un análisis real tendría que contrastarlo con fuentes y datos suficientes.' : 'This finding is an example hypothesis. A real analysis would need to verify it against sufficient sources and data.')}</p></div>}
                        </article>;
                      })}
                    </div>
                  </section>
                </div>
                <aside className="priorities-panel">
                  <div className="section-title priorities-title"><div><h3>{t.priorities}</h3><p>{t.prioritiesDesc}</p></div><Compass size={18} /></div>
                  <div className="priority-list">
                    {priorities.map((item, index) => <article className={`priority-item ${complete.includes(index) ? 'priority-complete' : ''}`} key={item.title}>
                      <button className="priority-number" onClick={() => setComplete((items) => items.includes(index) ? items.filter((id) => id !== index) : [...items, index])} aria-label={complete.includes(index) ? t.done : t.markDone}>{complete.includes(index) ? <Check size={16} /> : index + 1}</button>
                      <div className="priority-content"><div className="priority-title-line"><h4>{t[item.title]}</h4><button className="priority-toggle" onClick={() => setComplete((items) => items.includes(index) ? items.filter((id) => id !== index) : [...items, index])}>{complete.includes(index) ? t.done : <Check size={14} />}</button></div><p>{t[item.body]}</p><div className="priority-meta"><span><b>{t.impact}:</b> {t[item.impact]}</span><span><b>{t.effort}:</b> {t[item.effort]}</span></div></div>
                    </article>)}
                  </div>
                </aside>
              </div>
              <div className="source-footer"><span><b>{t.source}:</b> {t.sourceDesc}</span><i /><span><b>{t.coverage}:</b> {t.areas}</span><span className="demo-footnote">{t.sampleOnly}</span></div>
            </section>
            <footer className="page-footer"><span>{t.footer}</span><button onClick={downloadReport}><ArrowDownToLine size={15} />{t.download}</button></footer>
          </>}

          {page === 'new' && <section className="subpage">
            <button className="back-link" onClick={() => choosePage('overview')}><ArrowRight className="back-arrow" size={15} />{t.back}</button>
            <div className="page-heading"><div><h1>{t.howToStart}</h1><p>{ownMode ? t.ownDesc : t.publicDesc}</p></div></div>
            <div className="mode-switch"><button className={!ownMode ? 'selected' : ''} onClick={() => setOwnMode(false)}><Globe2 size={17} />{t.analyzePublic}</button><button className={ownMode ? 'selected' : ''} onClick={() => setOwnMode(true)}><Store size={17} />{t.analyzeOwn}</button></div>
            {!ownMode ? <div className="form-panel"><label>{searchMode ? t.placeholderSearch : t.placeholderUrl}<span className="optional">*</span><div className="form-input"><Link2 size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={searchMode ? t.placeholderSearch : t.placeholderUrl} /></div></label><div className="form-note"><ShieldCheck size={16} /><span>{t.prototypeNotice}</span></div><button className="primary-button" onClick={startUrlAnalysis}>{t.analyze}<ArrowRight size={17} /></button></div> : <div className="form-panel own-form">
              <div className="form-columns"><label>{t.businessName}<span className="optional">*</span><input value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder={language === 'es' ? 'Ej.: Panadería La Espiga' : 'e.g. La Espiga Bakery'} /></label><label>{t.website}<input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="https://" /></label><label>{t.sector}<select value={sector} onChange={(event) => setSector(event.target.value)}>{t.sectors.map((item, index) => <option value={index === 0 ? '' : item} key={item}>{item}</option>)}</select></label><label>{t.country}<input value={country} onChange={(event) => setCountry(event.target.value)} placeholder={language === 'es' ? 'Ej.: España' : 'e.g. Spain'} /></label><label className="goal-field">{t.goal}<textarea value={goal} onChange={(event) => setGoal(event.target.value)} placeholder={t.goalPlaceholder} rows={3} /></label></div>
              <div className="form-note"><ShieldCheck size={16} /><span>{t.privacyText}</span></div><button className="primary-button" onClick={startOwnAnalysis}>{t.createDemo}<ArrowRight size={17} /></button>
            </div>}
          </section>}

          {page === 'reports' && <section className="subpage">
            <div className="page-heading"><div><h1>{t.reportsTitle}</h1><p>{t.reportsSub}</p></div><button className="primary-button" onClick={() => choosePage('new')}><Plus size={17} />{t.newAnalysis}</button></div>
            <div className="reports-list">{reports.length === 0 ? <div className="empty-state"><ClipboardList size={28} /><h3>{t.noReports}</h3><button className="text-link" onClick={() => choosePage('new')}>{t.startNow}<ArrowRight size={14} /></button></div> : reports.map((report) => <article className="saved-report" key={report.id}><div className="saved-icon"><FileSearch size={19} /></div><div className="saved-content"><h3>{report.company}</h3><p>{report.isDemo ? t.demoReport : t.demoTitle} <span>·</span> {report.createdAt}</p></div><span className="sample-label"><Sparkles size={12} />{t.sample}</span><button className="quiet-button" onClick={() => { setActiveReport(report); choosePage('overview'); }}>{t.openReport}<ArrowRight size={15} /></button></article>)}</div>
          </section>}

          {page === 'settings' && <section className="subpage">
            <div className="page-heading"><div><h1>{t.settingsTitle}</h1><p>{t.settingsSub}</p></div></div>
            <div className="settings-list"><section className="settings-row"><div className="settings-icon"><Globe2 size={19} /></div><div className="settings-copy"><h3>{t.language}</h3><p>{language === 'es' ? 'Elige el idioma de los menús y del informe.' : 'Choose the language for menus and reports.'}</p></div><select value={language} onChange={(event) => setLanguage(event.target.value as Language)}><option value="es">{t.spanish}</option><option value="en">{t.english}</option></select></section><section className="settings-row"><div className="settings-icon"><ShieldCheck size={19} /></div><div className="settings-copy"><h3>{t.privacyTitle}</h3><p>{t.privacyText}</p></div></section><section className="settings-row"><div className="settings-icon"><Link2 size={19} /></div><div className="settings-copy"><h3>{t.connectionTitle}</h3><p>{t.connectionText}</p></div></section><div className="settings-note"><Sparkles size={16} /><span>{language === 'es' ? 'Esta versión sirve para validar el flujo y la presentación antes de conectar fuentes reales.' : 'This version helps validate the workflow and presentation before connecting real sources.'}</span></div></div>
          </section>}
        </div>
      </main>
      {mobileMenu && <button className="mobile-scrim" aria-label="Cerrar menú" onClick={() => setMobileMenu(false)} />}
    </div>
  );
}

export default App;
