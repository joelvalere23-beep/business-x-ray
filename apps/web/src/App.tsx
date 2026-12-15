import { FormEvent, useEffect, useState } from 'react';
import { BarChart3, CreditCard, Download, FolderOpen, Globe2, LayoutDashboard, Plus, Printer, Settings2, ShieldCheck, X } from 'lucide-react';
import './styles.css';

type AuthUser = { sub: string; email: string; name: string };
type View = 'overview' | 'new' | 'reports' | 'modules' | 'integrations' | 'billing' | 'settings';
type Finding = { id: string; title: string; status: 'found' | 'missing'; detail: string; evidence: string; url: string };
type ExecutiveCategory = { name: string; score: number; found: number; total: number };
type ExecutivePriority = { rank: number; title: string; recommendation: string; category: string };
type ExecutiveOpportunity = { category: string; score: number; message: string };
type ExecutiveSummary = { headline: string; categories: ExecutiveCategory[]; priorities: ExecutivePriority[]; opportunities: ExecutiveOpportunity[]; evidenceLevel: string };
type Report = { id: string; company: string; score: number; url: string; findings: Finding[]; executive?: ExecutiveSummary; createdAt: string; coverage: string; limitations: string[] };
type Plan = { name: string; price: number; currency: string; interval: string; limit: number; features: string[] };
type Place = { id: string; name: string; address?: string; website?: string; rating?: number; ratingCount?: number; status?: string };

function App() {
  const [view, setView] = useState<View>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [googleConnected, setGoogleConnected] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [savedReports, setSavedReports] = useState<Report[]>([]);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [accountPlan, setAccountPlan] = useState('free');
  const [accountUsage, setAccountUsage] = useState({ used: 0, limit: 3 });
  const [placeName, setPlaceName] = useState('');
  const [placeLocation, setPlaceLocation] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);

  useEffect(() => {
    fetch('/api/billing/plans').then(r => r.json()).then(d => setPlans(d.plans || {})).catch(() => setPlans({}));
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => {
      setUser(d?.user || null);
      if (d?.plan) setAccountPlan(d.plan);
      if (d?.usage) setAccountUsage(d.usage);
      if (d?.user) fetch('/api/reports').then(r => r.ok ? r.json() : null).then(saved => setSavedReports(saved?.reports || [])).catch(() => setSavedReports([]));
    }).catch(() => setUser(null));
    fetch('/api/integrations/google/status').then(r => r.ok ? r.json() : null).then(d => setGoogleConnected(Boolean(d?.connected))).catch(() => setGoogleConnected(false));
  }, []);

  const runAnalysis = async () => {
    setAnalyzing(true); setNotice('');
    try {
      const response = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: query.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo analizar la página');
      setReport(data); setNotice(`Análisis completado para ${data.company}.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'No se pudo analizar la página'); }
    finally { setAnalyzing(false); }
  };

  const submitAuth = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError('');
    try {
      const response = await fetch(`/api/auth/${authMode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo continuar');
      setUser(data.user); setAuthOpen(false);
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'No se pudo continuar'); }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null); setGoogleConnected(false);
  };

  const connectGoogle = () => {
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión para conectar Google'); return; }
    window.location.href = '/api/integrations/google/start';
  };

  const searchPlaces = async () => {
    setPlacesLoading(true); setNotice('');
    try {
      const response = await fetch('/api/providers/places/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: placeName, location: placeLocation }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo buscar el negocio');
      setPlaces(data.places || []);
    } catch (error) { setPlaces([]); setNotice(error instanceof Error ? error.message : 'No se pudo buscar el negocio'); }
    finally { setPlacesLoading(false); }
  };

  const saveReport = async () => {
    if (!report) return;
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión para guardar el informe en tu cuenta.'); return; }
    const response = await fetch('/api/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ report }) });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || 'No se pudo guardar el informe.'); return; }
    setSavedReports(items => [report, ...items.filter(item => item.id !== report.id)]);
    setNotice('Informe guardado en tu cuenta.');
  };
  const downloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `business-x-ray-${report.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; anchor.click(); URL.revokeObjectURL(url);
  };
  const checkout = async (plan: 'pro' | 'business') => {
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión antes de elegir un plan.'); return; }
    const response = await fetch('/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan }) });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || 'No se pudo iniciar el pago.'); return; }
    window.location.href = data.url;
  };
  const openBillingPortal = async () => {
    const response = await fetch('/api/billing/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const data = await response.json();
    if (response.ok) window.location.href = data.url; else setNotice(data.error || 'No se pudo abrir la facturación.');
  };

  const nav = [
    { id: 'overview' as View, label: 'Resumen', icon: LayoutDashboard },
    { id: 'new' as View, label: 'Nuevo análisis', icon: Plus },
    { id: 'reports' as View, label: 'Mis informes', icon: FolderOpen },
    { id: 'modules' as View, label: '12 Módulos', icon: BarChart3 },
    { id: 'integrations' as View, label: 'Integraciones', icon: Globe2 },
    { id: 'billing' as View, label: 'Plan y facturación', icon: CreditCard },
    { id: 'settings' as View, label: 'Ajustes', icon: Settings2 },
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark"><i /><i /></span><span>BUSINESS<br /><b>X-RAY</b></span></div>
      <nav>{nav.map(({ id, label, icon: Icon }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => { setView(id); setMobileMenuOpen(false); }}><Icon size={18} />{label}</button>)}</nav>
      <div className="sidebar-user">
        <div className="avatar">{user ? user.name.slice(0, 2).toUpperCase() : 'BX'}</div>
        <div><strong>{user?.name || 'Espacio personal'}</strong><span>{user ? 'Cuenta activa' : 'Sin iniciar sesión'}</span></div>
      </div>
    </aside>

    <main>
      <header className="topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => setMobileMenuOpen(open => !open)}><span aria-hidden="true">☰</span></button><div><span>Business X-Ray</span><b>{nav.find(item => item.id === view)?.label}</b></div><button className="account-button" onClick={() => user ? logout() : setAuthOpen(true)}>{user ? 'Cerrar sesión' : 'Iniciar sesión'}</button></header>
      <div className="content">
        {notice && <div className="notice"><ShieldCheck size={16} />{notice}</div>}

        {view === 'overview' && <>
          <section className="heading"><div><span className="eyebrow">DIAGNÓSTICO OBSERVABLE</span><h1>Analiza una página web con evidencia</h1><p>Se revisa una página pública HTTPS y se muestran únicamente señales verificables en su HTML.</p></div><button className="primary-button" onClick={() => setView('new')}><Plus size={16} />Nuevo análisis</button></section>
          <section className="analyzer"><div className="input-wrap"><Globe2 size={20} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="https://tu-negocio.com" onKeyDown={event => event.key === 'Enter' && runAnalysis()} /></div><button className="primary-button" onClick={runAnalysis} disabled={analyzing}>{analyzing ? 'Analizando…' : 'Analizar página'}</button></section>
          <section className="metrics"><article><span>Fuente consultada</span><strong>{report ? 'Página HTML' : 'Pendiente'}</strong><small>{report ? report.url : 'Introduce una dirección HTTPS'}</small></article><article><span>Señales revisadas</span><strong>{report ? report.findings.length : 0}</strong><small>Solo contenido observable</small></article><article><span>Cobertura</span><strong>{report ? '1 página' : 'Sin análisis'}</strong><small>Sin rastreo privado</small></article></section>
          {report ? <section className="report-card"><div className="report-head"><div><span className="eyebrow">INFORME OBSERVADO</span><h2>{report.company}</h2></div><div className="report-actions"><button className="quiet-button" onClick={saveReport}><FolderOpen size={15}/>Guardar</button><button className="quiet-button" onClick={downloadJson}><Download size={15}/>JSON</button><button className="quiet-button" onClick={()=>window.print()}><Printer size={15}/>PDF</button></div></div>{report.executive && <div className="executive-summary"><div className="executive-head"><span className="eyebrow">RESUMEN EJECUTIVO</span><h2>{report.executive.headline}</h2><small>{report.executive.evidenceLevel}</small></div><div className="category-scores">{report.executive.categories.slice(0, 8).map((category) => <article key={category.name}><div><b>{category.name}</b><strong>{category.score}%</strong></div><div className="category-bar"><span style={{ width: `${category.score}%` }} /></div><small>{category.found}/{category.total} señales detectadas</small></article>)}</div><div className="executive-priorities"><h3>Prioridades recomendadas</h3>{report.executive.priorities.map((priority) => <article key={priority.rank}><b>{priority.rank}</b><div><strong>{priority.title}</strong><p>{priority.recommendation}</p></div></article>)}</div></div>}<div className="report-grid"><div className="score"><strong>{report.score}</strong><span>/100</span><p>Cobertura observable</p></div><div className="findings">{report.findings.map((finding) => <article key={finding.id}><b>{finding.title}</b><span>{finding.status === 'found' ? 'Detectado' : 'No detectado'}</span><p>{finding.detail}</p><small>{finding.evidence}</small></article>)}</div></div><div className="limitations"><strong>Limitaciones</strong>{report.limitations.map((item) => <p key={item}>{item}</p>)}</div></section> : <section className="report-card empty-report"><ShieldCheck size={30} /><h2>Todavía no hay un análisis</h2><p>Introduce una página pública para revisar su HTML. No se harán afirmaciones sobre datos que no fueron observados.</p></section>}
        </>}

        {view === 'new' && <section><div className="heading"><div><span className="eyebrow">NUEVO ANÁLISIS</span><h1>Configura el diagnóstico</h1></div></div><div className="form-card"><label>Nombre del negocio<input placeholder="Ej. Panadería La Espiga" /></label><label>Sitio web<input value={query} onChange={event => setQuery(event.target.value)} placeholder="https://" /></label><label>Objetivo<select defaultValue=""><option value="" disabled>Selecciona un objetivo</option><option>Recibir más consultas</option><option>Mejorar ventas</option><option>Aumentar visitas</option><option>Optimizar la conversión</option></select></label><button className="primary-button" onClick={() => setNotice('Configuración guardada. Conecta tus datos para ejecutar el análisis real.')}>Crear diagnóstico</button></div></section>}

        {view === 'reports' && <section><div className="heading"><div><span className="eyebrow">HISTORIAL</span><h1>Mis informes</h1><p>{savedReports.length ? `${savedReports.length} informe(s) guardado(s) en tu cuenta.` : 'Todavía no hay informes guardados.'}</p></div><button className="primary-button" onClick={()=>setView('new')}><Plus size={16}/>Nuevo análisis</button></div><div className="reports-list">{savedReports.map((item)=><article className="saved-report" key={item.id}><div><span className="eyebrow">INFORME OBSERVADO</span><h2>{item.company}</h2><p>{item.url}</p></div><strong>{item.score}/100</strong><button className="quiet-button" onClick={()=>{setReport(item);setView('overview')}}>Abrir</button></article>)}</div></section>}

        {view === 'integrations' && <section>
          <div className="heading"><div><span className="eyebrow">FUENTES DE DATOS</span><h1>Integraciones</h1><p>Autoriza fuentes con permisos de lectura. Nunca almacenamos contraseñas.</p></div></div>
          <div className="integration-card"><div className="integration-icon">G</div><div><h2>Google Analytics + Search Console</h2><p>Mide tráfico, consultas, páginas y rendimiento de búsqueda.</p></div><button className={googleConnected ? 'quiet-button' : 'primary-button'} onClick={connectGoogle}>{googleConnected ? 'Reconectar' : 'Conectar Google'}</button></div>
          <div className="places-card">
            <div className="places-heading"><div><span className="eyebrow">FICHA PÚBLICA</span><h2>Buscar reseñas y competidores cercanos</h2></div></div>
            <div className="places-form"><input value={placeName} onChange={(event)=>setPlaceName(event.target.value)} placeholder="Nombre del negocio"/><input value={placeLocation} onChange={(event)=>setPlaceLocation(event.target.value)} placeholder="Ciudad o región"/><button className="primary-button" onClick={searchPlaces} disabled={placesLoading || !placeName.trim()}>{placesLoading?'Buscando…':'Buscar negocios'}</button></div>
            <div className="places-results">{places.map((place)=><article key={place.id}><div><h3>{place.name}</h3><p>{place.address||'Dirección no publicada'}</p></div><strong>{place.rating ? `${place.rating} ★` : 'Sin valoración'} </strong><span>{place.ratingCount ? `${place.ratingCount} opiniones` : 'Sin cantidad publicada'}</span>{place.website&&<a href={place.website} target="_blank" rel="noreferrer">Web</a>}</article>)}</div>
          </div>
        </section>}

        {view === 'modules' && <section><div className="heading"><div><span className="eyebrow">PLATAFORMA DE INTELIGENCIA</span><h1>12 módulos de diagnóstico</h1><p>Una vista unificada para convertir señales observables en decisiones ejecutivas.</p></div><button className="primary-button" onClick={() => setView('new')}><Plus size={16} />Nuevo diagnóstico</button></div><div className="module-grid">
          {[
            ['01','Website Scanner','Rendimiento, UX y estructura técnica','new'],
            ['02','Digital X-Ray','Presencia digital y coherencia de marca','new'],
            ['03','SEO Intelligence','Indexación, metadatos y búsqueda','new'],
            ['04','Reputation X-Ray','Reputación y señales públicas','integrations'],
            ['05','Competitor Intelligence','Comparativa sectorial y competidores','integrations'],
            ['06','Operations X-Ray','Procesos y cuellos de botella','new'],
            ['07','Financial Intelligence','Indicadores y salud financiera','new'],
            ['08','AI Opportunities','Casos de automatización priorizados','new'],
            ['09','Growth Scenarios','Escenarios y proyección','reports'],
            ['10','Solution Generator','Plan de acción recomendado','reports'],
            ['11','Executive Reports','Informes exportables para dirección','reports'],
            ['12','Voice Assistant','Voz y gestión telefónica','integrations']
          ].map(([number,title,description,target]) => <article className="module-card" key={number}><div className="module-index">{number}</div><div><h2>{title}</h2><p>{description}</p></div><button className="quiet-button" onClick={() => setView(target as View)}>Abrir</button></article>)}</div></section>}

        {view === 'billing' && <section><div className="heading"><div><span className="eyebrow">FACTURACIÓN</span><h1>Planes y suscripciones</h1><p>Plan actual: <strong>{accountPlan}</strong>. Uso mensual: <strong>{accountUsage.used}/{accountUsage.limit}</strong>.</p></div>{accountPlan !== 'free' && <button className="quiet-button" onClick={openBillingPortal}><CreditCard size={16} />Administrar suscripción</button>}</div><div className="plan-grid">{(['free','pro','business'] as const).map((key) => { const plan=plans[key]; if(!plan) return null; return <article className={`plan-card ${accountPlan===key?'plan-current':''}`} key={key}><div><span className="eyebrow">{key.toUpperCase()}</span><h2>{plan.name}</h2></div><div className="plan-price"><strong>{plan.price}</strong><span> € / mes</span></div><p>{plan.limit} análisis mensuales</p><ul>{plan.features.map(feature=><li key={feature}><ShieldCheck size={14}/>{feature}</li>)}</ul>{key==='free'?<button className="quiet-button" disabled={accountPlan==='free'}>{accountPlan==='free'?'Plan actual':'Cambiar a Gratis'}</button>:<button className="primary-button" onClick={()=>checkout(key as 'pro'|'business')}>{accountPlan===key?'Plan actual':'Elegir plan'}</button>}</article>; })}</div></section>}

        {view === 'settings' && <section><div className="heading"><div><span className="eyebrow">CUENTA</span><h1>Ajustes</h1></div></div><div className="settings-card"><div><ShieldCheck size={20} /><div><h3>Privacidad y seguridad</h3><p>Las sesiones usan cookies HTTP-only. Los tokens de Google permanecen protegidos y se solicitan con alcance de solo lectura.</p></div></div><div><BarChart3 size={20} /><div><h3>Estado del sistema</h3><p>{googleConnected ? 'Google conectado.' : 'Google pendiente de configuración o autorización.'}</p></div></div></div></section>}
      </div>
    </main>

    {authOpen && <div className="auth-backdrop" onMouseDown={event => event.target === event.currentTarget && setAuthOpen(false)}><section className="auth-panel"><button className="auth-close" onClick={() => setAuthOpen(false)}><X size={18} /></button><span className="eyebrow">ACCEDER</span><h2>{authMode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2><div className="auth-tabs"><button className={authMode === 'login' ? 'selected' : ''} onClick={() => setAuthMode('login')}>Entrar</button><button className={authMode === 'register' ? 'selected' : ''} onClick={() => setAuthMode('register')}>Crear cuenta</button></div><form onSubmit={submitAuth}>{authMode === 'register' && <label>Nombre<input value={name} onChange={event => setName(event.target.value)} minLength={2} required /></label>}<label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label>Contraseña<input type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={12} placeholder="Mínimo 12 caracteres" required /></label>{authError && <p className="auth-error">{authError}</p>}<button className="primary-button auth-submit">{authMode === 'login' ? 'Entrar' : 'Crear cuenta'}</button></form></section></div>}
  </div>;
}

export default App;