import { useEffect, useState } from 'react';
import { BarChart3, CreditCard, Database, FolderOpen, Globe2, Home, LayoutDashboard, Plus, Settings2, ShieldCheck, Trash2 } from 'lucide-react';
import AuthPanel from './AuthPanel';
import LandingPage, { STITCH_MODULES, type Lang, type LandingModuleItem } from './LandingPage';
import AiAssistantModal from './AiAssistantModal';
import DiagnosticReportView from './DiagnosticReportView';
import './styles.css';

type AuthUser = { sub: string; email: string; name: string; companyName?: string; isAdmin?: boolean };
type View = 'landing' | 'overview' | 'new' | 'reports' | 'modules' | 'module-detail' | 'integrations' | 'billing' | 'admin' | 'settings';
type Finding = { id: string; category?: string; title: string; classification?: string; status: 'found' | 'missing' | 'limited'; detail: string; evidence: string; recommendation?: string; url: string };
type ExecutiveCategory = { name: string; score: number; found: number; total: number };
type ExecutivePriority = { rank: number; title: string; recommendation: string; category: string };
type ExecutiveOpportunity = { category: string; score: number; message: string };
type ExecutiveSummary = { headline: string; categories: ExecutiveCategory[]; priorities: ExecutivePriority[]; opportunities: ExecutiveOpportunity[]; evidenceLevel: string };
type Report = { id: string; company: string; score: number; url: string; findings: Finding[]; executive?: ExecutiveSummary; createdAt: string; coverage: string; limitations: string[]; pages?: string[]; aiPowered?: boolean; model?: string };
type Plan = { name: string; price: number; currency: string; interval: string; limit: number; features: string[] };
type PlaceReview = { author?: string; rating?: number; text?: string; time?: string };
type Place = { id: string; name: string; address?: string; website?: string; rating?: number; ratingCount?: number; status?: string; reviews?: PlaceReview[] };

function normalizeUrlOrName(raw: string): { isUrl: boolean; value: string } {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return { isUrl: true, value: trimmed.replace(/^http:\/\//i, 'https://') };
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed) && !trimmed.includes(' ')) {
    return { isUrl: true, value: `https://${trimmed}` };
  }
  return { isUrl: false, value: trimmed };
}

function App() {
  const [view, setView] = useState<View>('landing');
  const [lang, setLang] = useState<Lang>('es');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [savedReports, setSavedReports] = useState<Report[]>([]);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [accountPlan, setAccountPlan] = useState('free');
  const [accountUsage, setAccountUsage] = useState({ used: 0, limit: 2 });
  const [placeName, setPlaceName] = useState('');
  const [placeLocation, setPlaceLocation] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [selectedModule, setSelectedModule] = useState<{ number: string; title: string; description: string } | null>(null);
  const [gscSites, setGscSites] = useState<Array<{ siteUrl: string; permissionLevel: string }>>([]);
  const [selectedGscSite, setSelectedGscSite] = useState('');
  const [gaAccounts, setGaAccounts] = useState<any[]>([]);
  const [selectedGaProperty, setSelectedGaProperty] = useState('');
  const [gscData, setGscData] = useState<any>(null);
  const [gaData, setGaData] = useState<any>(null);
  const [googleBillingAllowed, setGoogleBillingAllowed] = useState(false);
  const [finRevenue, setFinRevenue] = useState('');
  const [finCosts, setFinCosts] = useState('');
  const [finCash, setFinCash] = useState('');
  const [finBurn, setFinBurn] = useState('');
  const [financialJson, setFinancialJson] = useState('');
  const [competitorUrl, setCompetitorUrl] = useState('');
  const [monthlyVisitors, setMonthlyVisitors] = useState('');
  const [avgTicket, setAvgTicket] = useState('');
  const [adminData, setAdminData] = useState<any>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [accountActionLoading, setAccountActionLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [billingAvailable, setBillingAvailable] = useState(false);
  const [consentChoice, setConsentChoice] = useState<'accepted' | 'rejected' | null>(() => {
    const stored = window.localStorage.getItem('bx_consent');
    return stored === 'accepted' || stored === 'rejected' ? stored : null;
  });
  const [profileName, setProfileName] = useState('');
  const [profileCompany, setProfileCompany] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfileCompany(user?.companyName || '');
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authResult = params.get('auth');
    const googleResult = params.get('google');
    if (authResult === 'connected') setNotice('Acceso completado con proveedor externo.');
    else if (authResult === 'email') setNotice('El proveedor no compartió un correo verificado. Usa el registro por correo.');
    else if (authResult === 'error') setNotice('No se pudo completar el acceso con el proveedor externo.');
    if (googleResult === 'connected') setNotice('Google Analytics y Search Console conectados correctamente.');
    else if (googleResult === 'reauthorize') setNotice('Google no entregó el token de actualización; vuelve a autorizar la cuenta.');
    else if (googleResult === 'error') setNotice('No se pudo completar la conexión con Google.');
    if (authResult || googleResult) {
      history.replaceState({}, '', window.location.pathname);
      setView(googleResult ? 'integrations' : 'overview');
    }
    if (params.has('reset')) setAuthOpen(true);

    fetch('/api/billing/plans').then(r => r.json()).then(d => {
      setPlans(d.plans || {});
      setBillingAvailable(Boolean(d.available));
    }).catch(() => {
      setPlans({});
      setBillingAvailable(false);
    });
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'include' }).then(r => r.ok ? r.json() : null).then(d => {
      setUser(d?.user || null);
      setIsAdmin(Boolean(d?.isAdmin));
      if (d?.plan) setAccountPlan(d.plan);
      if (d?.usage) setAccountUsage(d.usage);
      setGoogleBillingAllowed(Boolean(d?.isAdmin) || ['active', 'trialing'].includes(d?.subscription?.status));
      if (d?.user) {
        setView((prev) => prev === 'landing' ? 'overview' : prev);
        fetch('/api/reports').then(r => r.ok ? r.json() : null).then(saved => setSavedReports(saved?.reports || [])).catch(() => setSavedReports([]));
      }
    }).catch(() => setUser(null));

    fetch('/api/integrations/google/status').then(r => r.ok ? r.json() : null).then(d => {
      setGoogleConnected(Boolean(d?.connected));
      if (d?.connected) {
        fetch('/api/billing/status', { credentials: 'include' }).then((response) => response.ok ? response.json() : null).then((billing) => {
          if (!['active', 'trialing'].includes(billing?.subscription?.status)) return;
          fetch('/api/integrations/google/gsc/sites').then(r => r.ok ? r.json() : null).then(sites => {
            const list = sites?.sites || [];
            setGscSites(list);
            if (list[0]?.siteUrl) setSelectedGscSite(list[0].siteUrl);
          }).catch(() => setGscSites([]));
          fetch('/api/integrations/google/ga/accounts').then(r => r.ok ? r.json() : null).then(accounts => {
            const list = accounts?.accounts || [];
            setGaAccounts(list);
            const firstProp = list[0]?.propertySummaries?.[0]?.property;
            if (firstProp) setSelectedGaProperty(firstProp);
          }).catch(() => setGaAccounts([]));
        }).catch(() => undefined);
      }
    }).catch(() => setGoogleConnected(false));
  }, []);

  const syncFinancialFields = (rev: string, costs: string, cash: string, burn: string) => {
    setFinRevenue(rev);
    setFinCosts(costs);
    setFinCash(cash);
    setFinBurn(burn);
    const revenue = Number(rev) || 0;
    const costNum = Number(costs) || 0;
    const margin = revenue > 0 ? Math.round(((revenue - costNum) / revenue) * 1000) / 10 : 0;
    setFinancialJson(JSON.stringify({
      revenue,
      costs: costNum,
      margin,
      cash: Number(cash) || 0,
      monthlyBurn: Number(burn) || 0,
    }, null, 2));
  };

  const openModule = (number: string, title: string, description: string) => {
    setReport(null);
    setSelectedModule({ number, title, description });
    setView('module-detail');
    setNotice('');
  };

  const runModuleAnalysis = async (overrideUrl?: string) => {
    if (!selectedModule) return;
    const targetUrl = normalizeUrlOrName(overrideUrl ?? query);
    if (!targetUrl.isUrl) {
      setNotice('Introduce una URL HTTPS válida (por ejemplo https://tu-negocio.com).');
      return;
    }
    setQuery(targetUrl.value);
    setReport(null);
    setAnalyzing(true);
    setNotice('');
    try {
      let financialPayload: Record<string, unknown> | undefined;
      if (selectedModule.number === '07') {
        try { financialPayload = JSON.parse(financialJson); } catch { financialPayload = undefined; }
      }
      const normalizedComp = selectedModule.number === '05' && competitorUrl.trim() ? normalizeUrlOrName(competitorUrl) : null;
      if (selectedModule.number === '05' && competitorUrl.trim() && !normalizedComp?.isUrl) throw new Error('Introduce una URL HTTPS válida para el competidor.');
      if (selectedModule.number === '07' && !user) { setAuthOpen(true); throw new Error('Inicia sesión para analizar datos financieros privados.'); }
      if (selectedModule.number === '07' && (!financialPayload || !finRevenue.trim() || !finCosts.trim())) throw new Error('Completa al menos ingresos y costes antes del análisis.');
      if (selectedModule.number === '09' && (!monthlyVisitors.trim() || !avgTicket.trim() || !Number.isFinite(Number(monthlyVisitors)) || !Number.isFinite(Number(avgTicket)) || Number(monthlyVisitors) <= 0 || Number(avgTicket) <= 0)) throw new Error('Introduce visitas y ticket medio mayores que cero; son supuestos, no datos observados.');
      const response = await fetch('/api/analyze/module', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: targetUrl.value,
          module: selectedModule.number,
          lang,
          financialPayload,
          competitorUrl: normalizedComp?.isUrl ? normalizedComp.value : undefined,
          placeName: (selectedModule.number === '04' || selectedModule.number === '05') && placeName.trim() ? placeName.trim() : undefined,
          placeLocation: (selectedModule.number === '04' || selectedModule.number === '05') && placeLocation.trim() ? placeLocation.trim() : undefined,
          monthlyVisitors: selectedModule.number === '09' ? Number(monthlyVisitors) : undefined,
          avgTicket: selectedModule.number === '09' ? Number(avgTicket) : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo ejecutar el módulo');
      setReport(data);
      setNotice(`${selectedModule.title} completado para ${data.company}${data.aiPowered ? ' (Gemini IA)' : ''}.`);
    } catch (error) {
      setReport(null);
      setNotice(error instanceof Error ? error.message : 'No se pudo ejecutar el módulo');
    } finally {
      setAnalyzing(false);
    }
  };

  const runAnalysis = async (overrideUrl?: string) => {
    const normalized = normalizeUrlOrName(overrideUrl ?? query);
    if (!normalized.isUrl) {
      setNotice('Introduce una URL válida (por ejemplo https://tu-negocio.com).');
      return;
    }
    setQuery(normalized.value);
    setReport(null);
    setAnalyzing(true);
    setNotice('');
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized.value, lang }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo analizar la página');
      setReport(data);
      setView('overview');
      setNotice(`Análisis completado para ${data.company}.`);
    } catch (error) {
      setReport(null);
      setNotice(error instanceof Error ? error.message : 'No se pudo analizar la página');
    } finally {
      setAnalyzing(false);
    }
  };

  const acceptAuthenticatedUser = async (nextUser: AuthUser | null) => {
    if (!nextUser) { clearAccountState(); return; }
    setUser(nextUser);
    setView('overview');
    const [sessionResult, reportResult] = await Promise.allSettled([
      fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' }).then((response) => response.ok ? response.json() : null),
      fetch('/api/reports', { credentials: 'include', cache: 'no-store' }).then((response) => response.ok ? response.json() : null),
    ]);
    if (sessionResult.status === 'fulfilled' && sessionResult.value) {
      const session = sessionResult.value;
      setUser(session.user || nextUser);
      setIsAdmin(Boolean(session.isAdmin));
      setAccountPlan(session.plan || 'free');
      setAccountUsage(session.usage || { used: 0, limit: 3 });
      setGoogleBillingAllowed(Boolean(session.isAdmin) || ['active', 'trialing'].includes(session.subscription?.status));
    }
    setSavedReports(reportResult.status === 'fulfilled' ? reportResult.value?.reports || [] : []);
  };

  const handleLandingStart = async (input: string, country: string, _sector: string) => {
    const normalized = normalizeUrlOrName(input);
    if (normalized.isUrl) {
      await runAnalysis(normalized.value);
    } else {
      if (!googleBillingAllowed) { setNotice('La búsqueda de empresas requiere un plan Pro o Business activo.'); setView('billing'); return; }
      setPlaceName(normalized.value);
      setPlaceLocation(country || 'España');
      setView('integrations');
      setPlacesLoading(true);
      try {
        const response = await fetch('/api/providers/places/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: normalized.value, location: country || 'España' }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo buscar el negocio');
        setPlaces(data.places || []);
      } catch (error) {
        setPlaces([]);
        setNotice(error instanceof Error ? error.message : 'No se pudo buscar el negocio');
      } finally {
        setPlacesLoading(false);
      }
    }
  };

  const handleSelectModuleFromLanding = (mod: LandingModuleItem) => {
    openModule(mod.number, mod.title, mod.description[lang]);
  };

  const clearAccountState = () => {
    setUser(null);
    setIsAdmin(false);
    setGoogleConnected(false);
    setGoogleBillingAllowed(false);
    setSavedReports([]);
    setReport(null);
    setAdminData(null);
    setGscSites([]);
    setSelectedGscSite('');
    setGaAccounts([]);
    setSelectedGaProperty('');
    setGscData(null);
    setGaData(null);
    setAccountPlan('free');
    setAccountUsage({ used: 0, limit: 2 });
  };

  const logout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      if (!response.ok) setNotice('La sesión local se cerró; el servidor no confirmó la revocación.');
    } catch {
      setNotice('No se pudo confirmar la revocación en el servidor.');
    } finally {
      clearAccountState();
      setView('landing');
    }
  };

  const connectGoogle = () => {
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión para conectar Google'); return; }
    window.location.href = '/api/integrations/google/start';
  };

  const disconnectGoogle = async () => {
    const response = await fetch('/api/integrations/google', { method: 'DELETE', credentials: 'include' });
    if (response.ok) {
      setGoogleConnected(false);
      setGscSites([]);
      setGaAccounts([]);
      setGscData(null);
      setGaData(null);
      setNotice('Cuenta de Google desconectada.');
    } else {
      setNotice('No se pudo desconectar Google.');
    }
  };

  const searchPlaces = async () => {
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión para buscar empresas.'); return; }
    if (!googleBillingAllowed) { setNotice('La búsqueda de empresas requiere un plan Pro o Business activo.'); setView('billing'); return; }
    setPlacesLoading(true);
    setNotice('');
    try {
      const response = await fetch('/api/providers/places/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: placeName, location: placeLocation }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo buscar el negocio');
      setPlaces(data.places || []);
    } catch (error) {
      setPlaces([]);
      setNotice(error instanceof Error ? error.message : 'No se pudo buscar el negocio');
    } finally {
      setPlacesLoading(false);
    }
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

  const deleteReport = async (id: string) => {
    const response = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
    if (!response.ok) { setNotice('No se pudo eliminar el informe.'); return; }
    setSavedReports(items => items.filter(item => item.id !== id));
    setNotice('Informe eliminado.');
  };

  const downloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `business-x-ray-${report.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const checkout = async (plan: 'pro' | 'business' | 'enterprise') => {
    if (!billingAvailable) {
      setNotice('Los pagos todavía no están habilitados. Puedes usar el producto mientras mantenemos el piloto sin cobros.');
      return;
    }
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión antes de elegir un plan.'); return; }
    const response = await fetch('/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan }) });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || 'No se pudo iniciar el pago.'); return; }
    window.location.href = data.url;
  };

  const loadGscData = async (siteUrl: string) => {
    if (!siteUrl) return;
    const end = new Date().toISOString().slice(0, 10);
    const start = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const response = await fetch('/api/integrations/google/gsc/query', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ siteUrl, startDate: start, endDate: end, dimensions: ['query'] }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudieron cargar datos de Search Console');
    setGscData(data);
  };

  const loadGaData = async (propertyId: string) => {
    if (!propertyId) return;
    const end = new Date().toISOString().slice(0, 10);
    const start = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const response = await fetch('/api/integrations/google/ga/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ propertyId, startDate: start, endDate: end, dimensions: ['date'], metrics: ['activeUsers', 'sessions', 'conversions'] }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudieron cargar datos de Analytics');
    setGaData(data.report);
  };

  const saveFinancialData = async () => {
    if (!user) { setAuthOpen(true); setNotice('Inicia sesión para guardar datos financieros privados.'); return; }
    try {
      const payload = JSON.parse(financialJson);
      const response = await fetch('/api/business/authorized-data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'financial', payload, source: 'Aportación del propietario verificada manualmente' }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudieron guardar los datos');
      setNotice('Datos financieros autorizados guardados.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'JSON financiero no válido');
    }
  };

  const openBillingPortal = async () => {
    const response = await fetch('/api/billing/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const data = await response.json();
    if (response.ok) window.location.href = data.url; else setNotice(data.error || 'No se pudo abrir la facturación.');
  };

  const saveProfile = async () => {
    if (!user) return;
    setProfileSaving(true);
    try {
      const response = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: profileName, companyName: profileCompany }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar el perfil.');
      setUser(data.user);
      setNotice('Perfil actualizado.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo guardar el perfil.');
    } finally {
      setProfileSaving(false);
    }
  };

  const exportAccountData = async () => {
    setAccountActionLoading(true);
    try {
      const response = await fetch('/api/account/export', { credentials: 'include', cache: 'no-store' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudieron exportar los datos.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'business-x-ray-data.json';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Exportación de cuenta descargada.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudieron exportar los datos.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('¿Eliminar tu cuenta y todos sus informes y datos guardados? Esta acción no se puede deshacer.')) return;
    setAccountActionLoading(true);
    try {
      const response = await fetch('/api/account', { method: 'DELETE', credentials: 'include' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'No se pudo eliminar la cuenta.');
      }
      clearAccountState();
      setPlaces([]);
      setSelectedModule(null);
      setCompetitorUrl('');
      setFinRevenue('');
      setFinCosts('');
      setFinCash('');
      setFinBurn('');
      setFinancialJson('');
      setMonthlyVisitors('');
      setAvgTicket('');
      setGoogleBillingAllowed(false);
      setView('landing');
      setNotice('La cuenta y sus datos guardados se han eliminado.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo eliminar la cuenta.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  const loadAdminOverview = async () => {
    setAdminLoading(true);
    setNotice('');
    try {
      const response = await fetch('/api/admin/overview', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo cargar el panel de administración.');
      setIsAdmin(true);
      setAdminData(data);
    } catch (error) {
      setAdminData(null);
      setIsAdmin(false);
      setNotice(error instanceof Error ? error.message : 'Acceso restringido.');
    } finally {
      setAdminLoading(false);
    }
  };

  const nav = [
    { id: 'overview' as View, label: 'Resumen', icon: LayoutDashboard },
    { id: 'new' as View, label: 'Nuevo análisis', icon: Plus },
    { id: 'reports' as View, label: 'Mis informes', icon: FolderOpen },
    { id: 'modules' as View, label: '12 Módulos', icon: BarChart3 },
    { id: 'integrations' as View, label: 'Integraciones', icon: Globe2 },
    { id: 'billing' as View, label: 'Plan y facturación', icon: CreditCard },
    ...(isAdmin ? [{ id: 'admin' as View, label: 'Admin & Base de Datos', icon: Database }] : []),
    { id: 'settings' as View, label: 'Ajustes', icon: Settings2 },
  ];

  return (
    <>
      {view === 'landing' ? (
        <LandingPage
          lang={lang}
          onLangChange={setLang}
          user={user}
          analyzing={analyzing}
          onOpenAuth={() => setAuthOpen(true)}
          onEnterDashboard={() => setView('overview')}
          onStartDiagnostic={handleLandingStart}
          onSelectModule={handleSelectModuleFromLanding}
          onCheckoutPlan={checkout}
          billingAvailable={billingAvailable}
          onOpenAiAssistant={() => setAiOpen(true)}
          onOpenLegal={(doc) => setLegalDoc(doc)}
        />
      ) : (
        <div className="app-shell">
          <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
            <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setView('landing')}>
              <span className="brand-mark"><i /><i /></span>
              <span>BUSINESS<br /><b>X-RAY</b></span>
            </div>
            <nav>
              <button onClick={() => { setView('landing'); setMobileMenuOpen(false); }}>
                <Home size={18} />Inicio / Landing
              </button>
              {nav.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  className={view === id ? 'active' : ''}
                  onClick={() => { setView(id); setMobileMenuOpen(false); if (id === 'admin') void loadAdminOverview(); }}
                >
                  <Icon size={18} />{label}
                </button>
              ))}
            </nav>
            <div className="sidebar-user">
              <div className="avatar">{user ? user.name.slice(0, 2).toUpperCase() : 'BX'}</div>
              <div>
                <strong>{user?.companyName || user?.name || 'Espacio personal'}</strong>
                <span>{user ? user.name : 'Sin iniciar sesión'}</span>
              </div>
            </div>
          </aside>

          <main>
            <header className="topbar">
              <button className="mobile-menu" aria-label="Abrir menú" onClick={() => setMobileMenuOpen(open => !open)}>
                <span aria-hidden="true">☰</span>
              </button>
              <div>
                <span>Business X-Ray</span>
                <b>{nav.find(item => item.id === view)?.label || 'Módulo'}</b>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <button className="quiet-button" onClick={() => setAiOpen(true)}>Asistente IA</button>
                <button className="account-button" onClick={() => user ? logout() : setAuthOpen(true)}>
                  {user ? 'Cerrar sesión' : 'Iniciar sesión'}
                </button>
              </div>
            </header>

            <div className="content">
              {notice && <div className="notice"><ShieldCheck size={16} />{notice}</div>}

              {view === 'overview' && <>
                <section className="heading">
                  <div>
                    <span className="eyebrow">DIAGNÓSTICO OBSERVABLE</span>
                    <h1>Analiza una página web con evidencia</h1>
                    <p>Se revisa una página pública HTTPS y se muestran únicamente señales verificables en su HTML.</p>
                  </div>
                  <button className="primary-button" onClick={() => setView('new')}><Plus size={16} />Nuevo análisis</button>
                </section>
                <section className="analyzer">
                  <div className="input-wrap">
                    <Globe2 size={20} />
                    <input value={query} onChange={event => setQuery(event.target.value)} placeholder="https://tu-negocio.com" onKeyDown={event => event.key === 'Enter' && runAnalysis()} />
                  </div>
                  <button className="primary-button" onClick={() => runAnalysis()} disabled={analyzing}>{analyzing ? 'Analizando…' : 'Analizar página'}</button>
                </section>
                <section className="metrics">
                  <article><span>Fuente consultada</span><strong>{report ? (report.aiPowered ? `HTML + ${report.model}` : 'Página HTML') : 'Pendiente'}</strong><small>{report ? report.url : 'Introduce una dirección HTTPS'}</small></article>
                  <article><span>Señales revisadas</span><strong>{report ? report.findings.length : 0}</strong><small>Solo contenido observable</small></article>
                  <article><span>Cobertura</span><strong>{report ? report.coverage : 'Sin análisis'}</strong><small>Sin rastreo privado</small></article>
                </section>
                {report ? (
                  <DiagnosticReportView
                    report={report}
                    onSave={saveReport}
                    onDownloadJson={downloadJson}
                    onOpenAi={() => setAiOpen(true)}
                  />
                ) : (
                  <section className="report-card empty-report"><ShieldCheck size={30} /><h2>Todavía no hay un análisis</h2><p>Introduce una página pública para revisar su HTML. No se harán afirmaciones sobre datos que no fueron observados.</p></section>
                )}
              </>}

              {view === 'new' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">NUEVO ANÁLISIS</span><h1>Configura el diagnóstico</h1></div></div>
                  <div className="form-card">
                    <label>Sitio web<input value={query} onChange={event => setQuery(event.target.value)} placeholder="https://" onKeyDown={event => event.key === 'Enter' && runAnalysis()} /></label>
                    <button className="primary-button" onClick={() => runAnalysis()} disabled={analyzing}>{analyzing ? 'Analizando…' : 'Analizar página'}</button>
                  </div>
                </section>
              )}

              {view === 'reports' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">HISTORIAL</span><h1>Mis informes</h1><p>{savedReports.length ? `${savedReports.length} informe(s) guardado(s) en tu cuenta.` : 'Todavía no hay informes guardados.'}</p></div><button className="primary-button" onClick={() => setView('new')}><Plus size={16} />Nuevo análisis</button></div>
                  <div className="reports-list">
                    {savedReports.map((item) => (
                      <article className="saved-report" key={item.id}>
                        <div><span className="eyebrow">INFORME OBSERVADO</span><h2>{item.company}</h2><p>{item.url}</p></div>
                        <strong>{item.score}/100</strong>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="quiet-button" onClick={() => { setReport(item); setView('overview'); }}>Abrir</button>
                          <button className="quiet-button" onClick={() => deleteReport(item.id)} aria-label="Eliminar"><Trash2 size={15} /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {view === 'integrations' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">FUENTES DE DATOS</span><h1>Integraciones y Business Finder</h1><p>Autoriza fuentes con permisos de lectura. Nunca almacenamos contraseñas.</p></div></div>
                  <div className="integration-card">
                    <div className="integration-icon">G</div>
                    <div><h2>Google Analytics + Search Console</h2><p>Consulta métricas autorizadas del período seleccionado; la conexión y el plan Pro/Business son necesarios.</p></div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {googleBillingAllowed ? <button className={googleConnected ? 'quiet-button' : 'primary-button'} onClick={connectGoogle}>{googleConnected ? 'Reconectar' : 'Conectar Google'}</button> : <span>Conectar y consultar Google requiere un plan Pro o Business activo.</span>}
                      {googleConnected && <button className="quiet-button" onClick={disconnectGoogle}>Desconectar</button>}
                    </div>
                  </div>

                  {googleConnected && (
                    <div className="google-data-grid">
                      <section>
                        <h3>Search Console</h3>
                        {gscSites.length ? (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                            <select value={selectedGscSite} onChange={(e) => setSelectedGscSite(e.target.value)} style={{ flex: 1, padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
                              {gscSites.map((site) => <option key={site.siteUrl} value={site.siteUrl}>{site.siteUrl}</option>)}
                            </select>
                            <button className="primary-button" onClick={() => loadGscData(selectedGscSite).catch(e => setNotice(e.message))}>Cargar consultas</button>
                          </div>
                        ) : <p>No se encontraron propiedades autorizadas.</p>}
                        {gscData && (
                          <div style={{ fontSize: 13 }}>
                            <strong>Top consultas (28 días):</strong>
                            <ul>
                              {(gscData.rows || []).slice(0, 10).map((r: any, idx: number) => (
                                <li key={idx}>{r.keys?.[0]} — {r.clicks} clics · {r.impressions} imp.</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>

                      <section>
                        <h3>Analytics 4</h3>
                        {gaAccounts.length ? (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                            <select value={selectedGaProperty} onChange={(e) => setSelectedGaProperty(e.target.value)} style={{ flex: 1, padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1' }}>
                              {gaAccounts.flatMap((acc: any) => (acc.propertySummaries || []).map((prop: any) => (
                                <option key={prop.property} value={prop.property}>{prop.displayName || prop.property}</option>
                              )))}
                            </select>
                            <button className="primary-button" onClick={() => loadGaData(selectedGaProperty).catch(e => setNotice(e.message))}>Cargar métricas</button>
                          </div>
                        ) : <p>No se encontraron propiedades autorizadas.</p>}
                        {gaData && (
                          <div style={{ fontSize: 13 }}>
                            <strong>Filas recibidas: {gaData.rowCount ?? gaData.rows?.length ?? 0}</strong>
                            <pre style={{ maxHeight: 180, overflow: 'auto' }}>{JSON.stringify(gaData.rows?.slice(0, 10) || [], null, 2)}</pre>
                          </div>
                        )}
                      </section>
                    </div>
                  )}

                  <div className="places-card">
                    <div className="places-heading"><div><span className="eyebrow">GOOGLE PLACES</span><h2>Buscar fichas y valoraciones públicas</h2><p>Requiere la clave de Google Places; los datos pueden estar incompletos y sujetos a sus condiciones.</p></div></div>
                    <div className="places-form">
                      <input value={placeName} onChange={(event) => setPlaceName(event.target.value)} placeholder="Nombre del negocio" />
                      <input value={placeLocation} onChange={(event) => setPlaceLocation(event.target.value)} placeholder="Ciudad o región" />
                      <button className="primary-button" onClick={searchPlaces} disabled={placesLoading || !placeName.trim()}>{placesLoading ? 'Buscando…' : 'Buscar negocios'}</button>
                    </div>
                    <div className="places-results">
                      {places.map((place) => (
                        <article key={place.id}>
                          <div>
                            <h3>{place.name}</h3>
                            <p>{place.address || 'Dirección no publicada'}</p>
                            {place.reviews?.length ? (
                              <div className="place-reviews">
                                {place.reviews.map((review, index) => (
                                  <blockquote key={`${place.id}-${index}`}>
                                    <strong>{review.rating ? `${review.rating} ★` : 'Valoración pública'}</strong>
                                    {review.author && <small>{review.author}</small>}
                                    <p>{review.text || 'Reseña pública sin texto.'}</p>
                                  </blockquote>
                                ))}
                              </div>
                            ) : null}
                          </div>
                          <strong>{place.rating ? `${place.rating} ★` : 'Sin valoración'}</strong>
                          <span>{place.ratingCount ? `${place.ratingCount} opiniones` : 'Sin cantidad publicada'}</span>
                          {place.website && (
                            <button className="quiet-button" onClick={() => runAnalysis(place.website)}>Analizar web</button>
                          )}
                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {view === 'modules' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">ANÁLISIS DE SEÑALES</span><h1>Módulos de revisión</h1><p>Los resultados reflejan únicamente las páginas muestreadas; algunos módulos usan cálculos hipotéticos o requieren servicios externos.</p></div><button className="primary-button" onClick={() => setView('new')}><Plus size={16} />Nuevo análisis</button></div>
                  <div className="module-grid">
                    {STITCH_MODULES.map((mod) => (
                      <article className="module-card" key={mod.number}>
                        <div className="module-index">{mod.number}</div>
                        <div><h2>{mod.title}</h2><p>{mod.description[lang]}</p></div>
                        <button className="quiet-button" onClick={() => openModule(mod.number, mod.title, mod.description[lang])}>Abrir</button>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {view === 'module-detail' && selectedModule && (
                <section>
                  <div className="heading"><div><span className="eyebrow">MÓDULO {selectedModule.number}</span><h1>{selectedModule.title}</h1><p>{selectedModule.description}</p><p style={{ color: '#64748b', fontSize: 12 }}>Resultado limitado a señales disponibles; no es una auditoría integral ni mide la salud del negocio.</p></div><button className="quiet-button" onClick={() => setView('modules')}>Volver</button></div>
                  <div className="form-card">
                    <label>Sitio web principal<input value={query} onChange={event => setQuery(event.target.value)} placeholder="https://" onKeyDown={event => event.key === 'Enter' && runModuleAnalysis()} /></label>

                    {(selectedModule.number === '04' || selectedModule.number === '05') && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginTop: 8 }}>
                        <label>Nombre comercial (Google Places)<input value={placeName} onChange={e => setPlaceName(e.target.value)} placeholder="Ej. Clínica Dental Madrid" /></label>
                        <label>Ciudad / País<input value={placeLocation} onChange={e => setPlaceLocation(e.target.value)} placeholder="Ej. Madrid, España" /></label>
                      </div>
                    )}

                    {selectedModule.number === '05' && (
                      <label style={{ marginTop: 8 }}>URL del competidor directo (para comparativa lado a lado)<input value={competitorUrl} onChange={e => setCompetitorUrl(e.target.value)} placeholder="https://competidor.com" /></label>
                    )}

                    {selectedModule.number === '07' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginTop: 8 }}>
                        <label>Ingresos (€)<input type="number" value={finRevenue} onChange={e => syncFinancialFields(e.target.value, finCosts, finCash, finBurn)} /></label>
                        <label>Costes (€)<input type="number" value={finCosts} onChange={e => syncFinancialFields(finRevenue, e.target.value, finCash, finBurn)} /></label>
                        <label>Caja disponible (€)<input type="number" value={finCash} onChange={e => syncFinancialFields(finRevenue, finCosts, e.target.value, finBurn)} /></label>
                        <label>Burn mensual (€)<input type="number" value={finBurn} onChange={e => syncFinancialFields(finRevenue, finCosts, finCash, e.target.value)} /></label>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <button type="button" className="quiet-button" onClick={saveFinancialData}>Guardar datos financieros autorizados</button>
                        </div>
                      </div>
                    )}

                    {selectedModule.number === '09' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginTop: 8 }}>
                        <label>Visitas mensuales estimadas<input type="number" value={monthlyVisitors} onChange={e => setMonthlyVisitors(e.target.value)} /></label>
                        <label>Ticket medio (€)<input type="number" value={avgTicket} onChange={e => setAvgTicket(e.target.value)} /></label>
                      </div>
                    )}

                    {selectedModule.number === '12' && (
                      <div style={{ marginTop: 8 }}>
                        <button type="button" className="quiet-button" onClick={() => setAiOpen(true)}>Abrir consola de Voz e IA ahora</button>
                      </div>
                    )}

                    <button className="primary-button" onClick={() => runModuleAnalysis()} disabled={analyzing}>{analyzing ? 'Ejecutando módulo…' : `Ejecutar ${selectedModule.title}`}</button>
                  </div>
                  {report && (
                    <DiagnosticReportView
                      report={report}
                      onSave={saveReport}
                      onDownloadJson={downloadJson}
                      onOpenAi={() => setAiOpen(true)}
                    />
                  )}
                </section>
              )}

              {view === 'billing' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">FACTURACIÓN</span><h1>Planes y suscripciones</h1><p>Plan actual: <strong>{accountPlan === 'free' ? 'Gratis' : plans[accountPlan]?.name || accountPlan}</strong>. Uso mensual: <strong>{accountUsage.used}/{accountUsage.limit}</strong>.</p></div>{accountPlan !== 'free' && <button className="quiet-button" onClick={openBillingPortal}><CreditCard size={16} />Administrar suscripción</button>}</div>
                  <div className="plan-grid">{(['free', 'pro', 'business', 'enterprise'] as const).map((key) => { const plan = plans[key]; if (!plan) return null; const unlimited = key === 'enterprise'; return <article className={`plan-card ${accountPlan === key ? 'plan-current' : ''} ${key === 'enterprise' ? 'enterprise-plan' : ''}`} key={key}><div><span className="eyebrow">{key === 'free' ? 'PRUEBA' : key.toUpperCase()}</span><h2>{plan.name}</h2></div><div className="plan-price"><strong>{plan.price === 0 ? '0' : plan.price.toFixed(2).replace('.', ',')}€</strong><span> / mes</span></div><p>{unlimited ? 'Análisis sin límite práctico' : `${plan.limit} análisis mensuales`}</p><ul>{plan.features.map(feature => <li key={feature}><ShieldCheck size={14} />{feature}</li>)}</ul>{key === 'free' ? <button className="quiet-button" disabled={accountPlan === 'free'}>{accountPlan === 'free' ? 'Plan actual' : 'Cambiar a Prueba'}</button> : <button className="primary-button" onClick={() => checkout(key)}>{accountPlan === key ? 'Plan actual' : 'Elegir plan'}</button>}</article>; })}</div>
                </section>
              )}

              {view === 'admin' && (
                <section>
                  <div className="heading">
                    <div>
                      <span className="eyebrow">ADMINISTRACIÓN Y BASE DE DATOS</span>
                      <h1>Actividad de usuarios, informes y solicitudes</h1>
                      <p>Vista en tiempo real de PostgreSQL (Neon) para el propietario de la plataforma.</p>
                    </div>
                    <button className="primary-button" onClick={loadAdminOverview} disabled={adminLoading}>{adminLoading ? 'Cargando…' : 'Actualizar datos'}</button>
                  </div>

                  {adminData ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      <section className="metrics">
                        <article><span>Usuarios registrados</span><strong>{adminData.counts?.users ?? 0}</strong><small>Tabla users</small></article>
                        <article><span>Informes guardados</span><strong>{adminData.counts?.reports ?? 0}</strong><small>Tabla reports</small></article>
                        <article><span>Solicitudes de mejora</span><strong>{adminData.counts?.consultation_leads ?? 0}</strong><small>Tabla consultation_requests</small></article>
                      </section>

                      <section className="report-card" style={{ padding: 20 }}>
                        <h3 style={{ marginTop: 0 }}>Últimos usuarios registrados</h3>
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                            <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}><th style={{ padding: 8 }}>Nombre</th><th style={{ padding: 8 }}>Email</th><th style={{ padding: 8 }}>Plan</th><th style={{ padding: 8 }}>Verificado</th></tr></thead>
                            <tbody>
                              {(adminData.users || []).map((u: any) => (
                                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: 8 }}>{u.name}</td>
                                  <td style={{ padding: 8 }}>{u.email}</td>
                                  <td style={{ padding: 8 }}>{u.plan === 'free' ? 'Gratis' : u.plan}</td>
                                  <td style={{ padding: 8 }}>{u.email_verified ? 'Sí' : 'No'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </section>

                      <section className="report-card" style={{ padding: 20 }}>
                        <h3 style={{ marginTop: 0 }}>Solicitudes de mejora (Leads)</h3>
                        {(adminData.leads || []).length ? (
                          <div style={{ display: 'grid', gap: 10 }}>
                            {adminData.leads.map((lead: any) => (
                              <article key={lead.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}>
                                <strong>{lead.name} ({lead.email}{lead.phone ? ` · ${lead.phone}` : ''})</strong>
                                <p style={{ margin: '4px 0', fontSize: 13 }}>{lead.website} · Score: {lead.score}/100</p>
                                <small style={{ color: '#475569' }}>Mejoras: {(lead.selected_improvements || []).join(', ')}</small>
                              </article>
                            ))}
                          </div>
                        ) : <p>Todavía no hay solicitudes enviadas.</p>}
                      </section>

                      <section className="report-card" style={{ padding: 20 }}>
                        <h3 style={{ marginTop: 0 }}>Últimos análisis en base de datos</h3>
                        <div style={{ display: 'grid', gap: 8 }}>
                          {(adminData.reports || []).map((r: any) => (
                            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, borderBottom: '1px solid #f1f5f9', paddingBottom: 6 }}>
                              <span><strong>{r.company || r.url}</strong> · {r.user_email || 'Usuario'}</span>
                              <strong>{r.score ?? 0}/100</strong>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>
                  ) : (
                    <section className="report-card" style={{ padding: 24 }}>
                      <p>Inicia sesión con una cuenta autorizada mediante la variable <code>ADMIN_EMAILS</code> y pulsa <strong>Actualizar datos</strong> para ver la base de datos en vivo.</p>
                    </section>
                  )}
                </section>
              )}

              {view === 'settings' && (
                <section>
                  <div className="heading"><div><span className="eyebrow">CUENTA</span><h1>Ajustes</h1></div></div>
                  {user && (
                    <section className="form-card settings-profile-card">
                      <h2>Perfil</h2>
                      <label>Nombre
                        <input value={profileName} onChange={(event) => setProfileName(event.target.value)} minLength={2} maxLength={100} />
                      </label>
                      <label>Empresa
                        <input value={profileCompany} onChange={(event) => setProfileCompany(event.target.value)} maxLength={150} />
                      </label>
                      <div className="settings-actions">
                        <button className="primary-button" onClick={saveProfile} disabled={profileSaving || profileName.trim().length < 2}>
                          {profileSaving ? 'Guardando…' : 'Guardar perfil'}
                        </button>
                        <button className="quiet-button" onClick={logout}>Cerrar sesión</button>
                      </div>
                    </section>
                  )}
                  <div className="settings-card">
                    <div><ShieldCheck size={20} /><div><h3>Privacidad y seguridad</h3><p>Las sesiones usan cookies HTTP-only. Los tokens de Google permanecen cifrados con AES-256-GCM y solo se solicitan permisos de lectura.</p></div></div>
                    <div><BarChart3 size={20} /><div><h3>Estado del sistema</h3><p>{googleConnected ? 'Google conectado.' : 'Google pendiente de configuración o autorización.'}</p></div></div>
                  </div>
                  <div className="settings-card settings-options">
                    <div><Globe2 size={20} /><div><h3>Idioma</h3><p>Usar la interfaz en español, alemán o inglés.</p></div><div className="settings-inline-actions">
                      {(['es', 'de', 'en'] as Lang[]).map((code) => (
                        <button key={code} className={lang === code ? 'primary-button' : 'quiet-button'} onClick={() => setLang(code)}>{code.toUpperCase()}</button>
                      ))}
                    </div></div>
                    <div><ShieldCheck size={20} /><div><h3>Consentimiento</h3><p>{consentChoice === 'accepted' ? 'Elección guardada: consentimiento aceptado.' : consentChoice === 'rejected' ? 'Elección guardada: solo almacenamiento esencial.' : 'Aún no has elegido una opción.'}</p></div><button className="quiet-button" onClick={() => { window.localStorage.removeItem('bx_consent'); setConsentChoice(null); setNotice('Preferencia de consentimiento reiniciada.'); }}>Cambiar elección</button></div>
                    {googleConnected && (
                      <div><Globe2 size={20} /><div><h3>Integración Google</h3><p>Desconecta Search Console y Analytics y revoca el token almacenado.</p></div><button className="danger-button" onClick={disconnectGoogle}>Desconectar Google</button></div>
                    )}
                  </div>
                  {user && <section className="report-card account-data-actions">
                    <div><h2>Datos de la cuenta</h2><p>Descarga una copia de tus datos o elimina la cuenta y la información asociada.</p></div>
                    <div className="account-data-buttons">
                      <button className="quiet-button" onClick={exportAccountData} disabled={accountActionLoading}>Exportar mis datos</button>
                      <button className="danger-button" onClick={deleteAccount} disabled={accountActionLoading}>Eliminar cuenta y datos</button>
                    </div>
                  </section>}
                </section>
              )}
            </div>
          </main>
        </div>
      )}

      <AuthPanel open={authOpen} onClose={() => setAuthOpen(false)} onUser={acceptAuthenticatedUser} />
      <AiAssistantModal open={aiOpen} onClose={() => setAiOpen(false)} lang={lang} report={report} />

      {legalDoc && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(0,10,31,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#ffffff', borderRadius: 12, maxWidth: 620, width: '100%', padding: 28, maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, color: '#0f213e' }}>{legalDoc === 'privacy' ? 'Política de Privacidad' : 'Términos de Servicio'}</h2>
              <button onClick={() => setLegalDoc(null)} style={{ border: 0, background: 'transparent', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: '#334155' }}>
              {legalDoc === 'privacy'
                ? 'Borrador informativo pendiente de revisión legal. El servicio puede procesar URL públicas, informes guardados, datos de cuenta y, si los autorizas, información de proveedores conectados. Consulta la política aprobada y los datos del responsable antes de usarlo con información personal o confidencial.'
                : 'Borrador informativo pendiente de revisión legal. Los resultados dependen de las fuentes disponibles y no son asesoramiento financiero, contable, jurídico ni garantía de resultados comerciales. Consulta las condiciones definitivas y al responsable antes de contratar.'}
            </p>
          </div>
        </div>
      )}
      {!consentChoice && (
        <div style={{ position: 'fixed', left: 18, right: 18, bottom: 18, zIndex: 85, maxWidth: 620, margin: '0 auto', background: '#0f213e', color: '#fff', borderRadius: 12, padding: '16px 18px', boxShadow: '0 18px 50px rgba(15,33,62,.28)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
            Usamos una cookie esencial de sesión y almacenamiento local para recordar preferencias y la elección de consentimiento. No usamos publicidad ni análisis de terceros sin configuración.
          </p>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button type="button" onClick={() => { window.localStorage.setItem('bx_consent', 'rejected'); setConsentChoice('rejected'); }} style={{ border: '1px solid rgba(255,255,255,.35)', borderRadius: 8, background: 'transparent', color: '#fff', padding: '9px 12px', cursor: 'pointer' }}>Solo esencial</button>
            <button type="button" onClick={() => { window.localStorage.setItem('bx_consent', 'accepted'); setConsentChoice('accepted'); }} style={{ border: 0, borderRadius: 8, background: '#fed65b', color: '#241a00', padding: '9px 12px', fontWeight: 800, cursor: 'pointer' }}>Aceptar</button>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
