import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FolderOpen, Printer, Send, Sparkles } from 'lucide-react';

export type ReportFinding = {
  id: string;
  category?: string;
  title: string;
  classification?: string;
  status: 'found' | 'missing';
  detail: string;
  evidence: string;
  recommendation?: string;
  url?: string;
};

export type ReportData = {
  id: string;
  company: string;
  score: number;
  url: string;
  findings: ReportFinding[];
  executive?: {
    headline: string;
    categories: Array<{ name: string; score: number; found: number; total: number }>;
    priorities: Array<{ rank: number; title: string; recommendation: string; category: string }>;
    opportunities: Array<{ category: string; score: number; message: string }>;
    evidenceLevel: string;
  };
  places?: Array<{
    id: string;
    name?: string;
    address?: string;
    rating?: number;
    ratingCount?: number;
    phone?: string;
    reviews?: Array<{ author?: string; rating?: number; text?: string }>;
  }> | null;
  createdAt: string;
  coverage: string;
  limitations: string[];
  aiPowered?: boolean;
  model?: string;
};

function SpeedometerGauge({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const angleDeg = -90 + (clamped / 100) * 180;
  const label = clamped >= 80 ? 'Excelente' : clamped >= 60 ? 'Bueno' : clamped >= 40 ? 'Mejorable' : 'Crítico';
  const labelColor = clamped >= 80 ? '#10b981' : clamped >= 60 ? '#84cc16' : clamped >= 40 ? '#f59e0b' : '#ef4444';

  const arcPath = (startDeg: number, endDeg: number, r: number) => {
    const rad = (d: number) => ((d - 90) * Math.PI) / 180;
    const x1 = 120 + r * Math.cos(rad(startDeg));
    const y1 = 115 + r * Math.sin(rad(startDeg));
    const x2 = 120 + r * Math.cos(rad(endDeg));
    const y2 = 115 + Math.sin(rad(endDeg)) * r;
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="240" height="145" viewBox="0 0 240 145" style={{ maxWidth: '100%' }}>
        <path d={arcPath(-90, -45, 78)} fill="none" stroke="#dc2626" strokeWidth="22" />
        <path d={arcPath(-43, 0, 78)} fill="none" stroke="#f97316" strokeWidth="22" />
        <path d={arcPath(2, 45, 78)} fill="none" stroke="#eab308" strokeWidth="22" />
        <path d={arcPath(47, 90, 78)} fill="none" stroke="#16a34a" strokeWidth="22" />

        {/* Needle */}
        <g transform={`translate(120, 115) rotate(${angleDeg})`}>
          <polygon points="-4,0 4,0 0,-64" fill="#ffffff" />
          <circle cx="0" cy="0" r="6" fill="#ffffff" />
        </g>

        <text x="120" y="102" textAnchor="middle" fill="#ffffff" fontSize="28" fontWeight="700">
          {clamped}
        </text>
        <text x="26" y="132" textAnchor="middle" fill="#94a3b8" fontSize="10">0</text>
        <text x="64" y="54" textAnchor="middle" fill="#94a3b8" fontSize="10">Crítico</text>
        <text x="176" y="54" textAnchor="middle" fill="#94a3b8" fontSize="10">Bueno</text>
        <text x="214" y="132" textAnchor="middle" fill={labelColor} fontSize="10" fontWeight="600">{label}</text>
      </svg>
    </div>
  );
}

function GapBarChart({ categories }: { categories: Array<{ name: string; score: number; found: number; total: number }> }) {
  const items = categories.slice(0, 10);
  if (!items.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 118, paddingTop: 10 }}>
        {items.map((cat) => {
          const gapPct = Math.max(12, 100 - cat.score);
          const color = gapPct >= 70 ? '#ef4444' : gapPct >= 40 ? '#f97316' : '#eab308';
          return (
            <div key={cat.name} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>{100 - cat.score}%</span>
              <div
                title={`${cat.name}: ${cat.score}% cubierto`}
                style={{
                  width: '100%',
                  maxWidth: 24,
                  height: `${gapPct}%`,
                  borderRadius: '4px 4px 0 0',
                  background: `linear-gradient(180deg, ${color} 0%, rgba(239,68,68,0.45) 100%)`,
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 8, borderTop: '1px solid #1e293b', paddingTop: 6 }}>
        {items.map((cat) => (
          <span key={cat.name} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {cat.name.slice(0, 6)}
          </span>
        ))}
      </div>
    </div>
  );
}

function SignalHeatmap({ findings }: { findings: ReportFinding[] }) {
  const cells = findings.slice(0, 28);
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
        {cells.map((f) => {
          const bg = f.status === 'found' ? '#1d4ed8' : (f.category?.includes('SEO') || f.category?.includes('Conversión') ? '#dc2626' : '#f97316');
          return (
            <div
              key={f.id}
              title={`${f.title} (${f.status === 'found' ? 'OK' : 'Falta'})`}
              style={{ height: 22, borderRadius: 4, background: bg, opacity: 0.9 }}
            />
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 10, color: '#94a3b8' }}>
        <span>● Azul: Verificado</span>
        <span>● Naranja: Mejorable</span>
        <span>● Rojo: Crítico</span>
      </div>
    </div>
  );
}

type Props = {
  report: ReportData;
  onSave: () => void;
  onDownloadJson: () => void;
  onOpenAi: () => void;
};

export default function DiagnosticReportView({ report, onSave, onDownloadJson, onOpenAi }: Props) {
  const missing = report.findings.filter((f) => f.status === 'missing');
  const found = report.findings.filter((f) => f.status === 'found');
  const categories = report.executive?.categories || [];
  const priorities = report.executive?.priorities || [];
  const improvementPotential = Math.max(0, 100 - report.score);

  const [selectedFixes, setSelectedFixes] = useState<string[]>(() => missing.slice(0, 4).map((m) => m.title));
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [sendingLead, setSendingLead] = useState(false);
  const [leadStatus, setLeadStatus] = useState('');
  const [showFound, setShowFound] = useState(false);

  const toggleFix = (title: string) => {
    setSelectedFixes((prev) => (prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]));
  };

  const submitConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim()) return;
    setSendingLead(true);
    setLeadStatus('');
    try {
      const response = await fetch('/api/leads/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          phone: contactPhone.trim(),
          company: report.company,
          website: report.url,
          score: report.score,
          selectedImprovements: selectedFixes,
          notes: contactNotes.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo enviar la solicitud.');
      setLeadStatus('Solicitud enviada correctamente. Te contactaremos con tu plan de mejora.');
      setContactNotes('');
    } catch (error) {
      setLeadStatus(error instanceof Error ? error.message : 'Error al enviar la solicitud.');
    } finally {
      setSendingLead(false);
    }
  };

  const panelStyle: React.CSSProperties = {
    background: '#0f192d',
    border: '1px solid #1e2d4a',
    borderRadius: 12,
    padding: 18,
    color: '#e2e8f0',
  };

  const dotColors = ['#6366f1', '#3b82f6', '#f97316', '#10b981', '#eab308', '#ec4899'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Dark Executive BI Command Center */}
      <section style={{
        background: '#081020',
        border: '1px solid #1e2d4a',
        borderRadius: 16,
        padding: 22,
        color: '#f8fafc',
        boxShadow: '0 20px 50px rgba(0, 10, 31, 0.25)',
      }}>
        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#fed65b' }}>
              BUSINESS X-RAY · RADIOLOGÍA EJECUTIVA {report.aiPowered ? `· ${report.model}` : ''}
            </span>
            <h2 style={{ margin: '4px 0 2px', fontSize: 22, color: '#ffffff' }}>{report.company}</h2>
            <small style={{ color: '#94a3b8' }}>{report.url}</small>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={onOpenAi} style={{ background: '#fed65b', color: '#241a00', border: 0, borderRadius: 8, padding: '8px 12px', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} />Consultar IA
            </button>
            <button type="button" onClick={onSave} style={{ background: '#16233b', color: '#e2e8f0', border: '1px solid #283a5e', borderRadius: 8, padding: '8px 12px', fontWeight: 600, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <FolderOpen size={14} />Guardar
            </button>
            <button type="button" onClick={onDownloadJson} style={{ background: '#16233b', color: '#e2e8f0', border: '1px solid #283a5e', borderRadius: 8, padding: '8px 12px', fontWeight: 600, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Download size={14} />JSON
            </button>
            <button type="button" onClick={() => window.print()} style={{ background: '#16233b', color: '#e2e8f0', border: '1px solid #283a5e', borderRadius: 8, padding: '8px 12px', fontWeight: 600, fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Printer size={14} />PDF
            </button>
          </div>
        </div>

        {/* Row 1: KPI Cards + Speedometer + Top Categories */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 14 }}>
          {/* KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div style={panelStyle}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Señales analizadas</span>
              <strong style={{ display: 'block', fontSize: 28, color: '#ffffff', marginTop: 4 }}>{report.findings.length}</strong>
            </div>
            <div style={panelStyle}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Problemas detectados</span>
              <strong style={{ display: 'block', fontSize: 28, color: '#ef4444', marginTop: 4 }}>{missing.length}</strong>
            </div>
            <div style={panelStyle}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Fortalezas activas</span>
              <strong style={{ display: 'block', fontSize: 28, color: '#10b981', marginTop: 4 }}>{found.length}</strong>
            </div>
            <div style={panelStyle}>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>Prioridades clave</span>
              <strong style={{ display: 'block', fontSize: 28, color: '#fed65b', marginTop: 4 }}>{priorities.length}</strong>
            </div>
          </div>

          {/* Center Speedometer */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14, color: '#ffffff' }}>Business Health Score</strong>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>0 - 100</span>
            </div>
            <SpeedometerGauge score={report.score} />
          </div>

          {/* Top Categories */}
          <div style={panelStyle}>
            <strong style={{ display: 'block', fontSize: 14, color: '#ffffff', marginBottom: 12 }}>Áreas Evaluadas</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {categories.slice(0, 5).map((cat, idx) => (
                <div key={cat.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#cbd5e1' }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: dotColors[idx % dotColors.length] }} />
                    {cat.name}
                  </span>
                  <strong style={{ color: '#ffffff' }}>{cat.score}%</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Anomaly Bar Chart + Heatmap + Insight Summary & Executive Preview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          <div style={panelStyle}>
            <strong style={{ display: 'block', fontSize: 14, color: '#ffffff', marginBottom: 6 }}>Brechas detectadas por área (%)</strong>
            <GapBarChart categories={categories} />
          </div>

          <div style={panelStyle}>
            <strong style={{ display: 'block', fontSize: 14, color: '#ffffff', marginBottom: 12 }}>Matriz de Señales (Heatmap)</strong>
            <SignalHeatmap findings={report.findings} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={panelStyle}>
              <strong style={{ display: 'block', fontSize: 14, color: '#ffffff', marginBottom: 10 }}>Resumen de Hallazgos (Insight)</strong>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: '#cbd5e1' }}>
                {priorities.slice(0, 3).map((p, idx) => (
                  <li key={p.rank} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ color: idx === 0 ? '#ef4444' : idx === 1 ? '#f97316' : '#eab308' }}>●</span>
                    <span><strong>{p.title}:</strong> {p.recommendation}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ ...panelStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <span style={{ fontSize: 11, color: '#94a3b8', display: 'block' }}>Potencial de mejora técnica</span>
                <strong style={{ fontSize: 24, color: '#10b981' }}>▲ +{improvementPotential}%</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: 11, color: '#94a3b8', display: 'block' }}>Cobertura actual</span>
                <strong style={{ fontSize: 24, color: '#ffffff' }}>{report.score}%</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Problems vs Strengths */}
      <section className="report-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <AlertTriangle size={20} color="#ef4444" />
          <h3 style={{ margin: 0, color: '#0f213e' }}>
            Detalle de problemas detectados y cómo solucionarlos ({missing.length})
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {missing.map((item) => (
            <article key={item.id} style={{ background: '#fff7f7', border: '1px solid #fecaca', borderRadius: 10, padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase' }}>{item.category || 'Mejora'}</span>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>{item.title}</strong>
              <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.5 }}>{item.detail}</p>
              {item.recommendation && (
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#0f213e' }}>
                  <strong>Solución:</strong> {item.recommendation}
                </p>
              )}
            </article>
          ))}
        </div>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
          <button type="button" className="quiet-button" onClick={() => setShowFound((v) => !v)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} color="#10b981" />
            {showFound ? `Ocultar fortalezas verificadas (${found.length})` : `Ver fortalezas verificadas (${found.length})`}
          </button>
          {showFound && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginTop: 14 }}>
              {found.map((item) => (
                <article key={item.id} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 14 }}>
                  <strong style={{ fontSize: 14, color: '#0f172a', display: 'block' }}>{item.title}</strong>
                  <small style={{ color: '#166534', display: 'block', marginTop: 4 }}>{item.evidence}</small>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Client Contact & Implementation Request */}
      <section className="report-card" style={{ padding: 24, background: 'linear-gradient(135deg, #0f213e 0%, #162e54 100%)', color: '#ffffff' }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: '#fed65b' }}>
          SOLICITAR IMPLEMENTACIÓN
        </span>
        <h3 style={{ margin: '6px 0 8px', fontSize: 22, color: '#ffffff' }}>
          ¿Quieres que corrijamos estos problemas en tu negocio?
        </h3>
        <p style={{ margin: '0 0 18px', fontSize: 14, color: '#d7e2ff' }}>
          Marca las mejoras que quieres implementar y déjanos tus datos para recibir tu propuesta.
        </p>

        <form onSubmit={submitConsultation} style={{ display: 'grid', gap: 14 }}>
          {missing.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {missing.slice(0, 8).map((item) => {
                const active = selectedFixes.includes(item.title);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleFix(item.title)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: active ? '1px solid #fed65b' : '1px solid rgba(255,255,255,0.25)',
                      background: active ? '#fed65b' : 'rgba(255,255,255,0.08)',
                      color: active ? '#241a00' : '#ffffff',
                    }}
                  >
                    {active ? '✓ ' : '+ '}{item.title}
                  </button>
                );
              })}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <input required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Tu nombre" style={{ padding: '12px 14px', borderRadius: 8, border: 0, fontSize: 14 }} />
            <input required type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Tu correo electrónico" style={{ padding: '12px 14px', borderRadius: 8, border: 0, fontSize: 14 }} />
            <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Teléfono / WhatsApp (opcional)" style={{ padding: '12px 14px', borderRadius: 8, border: 0, fontSize: 14 }} />
          </div>

          <textarea value={contactNotes} onChange={(e) => setContactNotes(e.target.value)} rows={2} placeholder="¿Qué objetivo buscas? (más clientes, SEO, velocidad, automatización IA...)" style={{ padding: '12px 14px', borderRadius: 8, border: 0, fontSize: 14, fontFamily: 'inherit' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button type="submit" disabled={sendingLead} style={{ background: '#fed65b', color: '#241a00', border: 0, borderRadius: 8, padding: '12px 22px', fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Send size={16} />
              {sendingLead ? 'Enviando...' : 'Contactar para mejorar mi web'}
            </button>
            <a
              href={`https://wa.me/4915510142780?text=${encodeURIComponent(`Hola, quiero mejorar mi web ${report.url} (Score ${report.score}/100 en Business X-Ray)`)}`}
              target="_blank"
              rel="noreferrer"
              style={{ background: '#10b981', color: '#ffffff', textDecoration: 'none', borderRadius: 8, padding: '12px 18px', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              WhatsApp: +49 155 101 42780
            </a>
            {leadStatus && <span style={{ fontSize: 13, color: '#fed65b', fontWeight: 600 }}>{leadStatus}</span>}
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <span>Correo directo: <a href="mailto:alnel2310@businessxray.es" style={{ color: '#fed65b' }}>alnel2310@businessxray.es</a></span>
            <span>· <a href="mailto:joelvalere23@gmail.com" style={{ color: '#fed65b' }}>joelvalere23@gmail.com</a></span>
          </div>
        </form>
      </section>

      {report.limitations.length > 0 && (
        <section className="report-card" style={{ padding: 20 }}>
          <div className="limitations" style={{ marginTop: 0 }}>
            <strong>Alcance y limitaciones del análisis</strong>
            {report.limitations.map((item) => <p key={item}>{item}</p>)}
          </div>
        </section>
      )}
    </div>
  );
}
