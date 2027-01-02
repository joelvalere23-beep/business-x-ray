import { useEffect, useState } from 'react';
import type { Lang } from './LandingPage';

type ChatMessage = { role: 'user' | 'assistant'; text: string };

type Props = {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  report: {
    id?: string;
    company?: string;
    url?: string;
    score?: number;
    findings?: any[];
    executive?: any;
    limitations?: string[];
  } | null;
};

export default function AiAssistantModal({ open, onClose, lang, report }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: report?.company
        ? `Hola, estoy conectado al diagnóstico de ${report.company} (${report.score ?? 0}/100). ¿Qué quieres analizar o priorizar?`
        : 'Hola, soy BUSINESS X-RAY AI. Pregúntame sobre cualquier módulo, estrategia o diagnóstico activo.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);

  useEffect(() => {
    if (!open) return;
    const greeting: ChatMessage = {
      role: 'assistant',
      text: report?.company
        ? `Contexto limitado al informe público de ${report.company} (${report.score ?? 0}/100). Puedo resumir sus señales, no inferir datos privados.`
        : 'Asistente opcional. Las respuestas automáticas pueden ser inexactas y dependen de la configuración de Gemini.',
    };
    const reportId = report?.id ? `?reportId=${encodeURIComponent(report.id)}` : '';
    fetch(`/api/ai/conversation${reportId}`, { credentials: 'include', cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const saved = Array.isArray(data?.messages) ? data.messages as ChatMessage[] : [];
        setMessages(saved.length ? saved.slice(-100) : [greeting]);
      })
      .catch(() => setMessages([greeting]));
  }, [open, report?.id, report?.company, report?.score]);

  if (!open) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          lang,
          report,
          history: messages.map((message) => ({ role: message.role, text: message.text })),
        }),
      });
      const data = await response.json();
      const reply = data?.reply || 'No se pudo obtener respuesta en este momento.';
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
      if (speakReplies && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(reply);
        utterance.lang = lang === 'de' ? 'de-DE' : lang === 'en' ? 'en-US' : 'es-ES';
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Error de conexión con el asistente.' }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Tu navegador no soporta reconocimiento de voz; puedes escribir tu consulta abajo.' }]);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'de' ? 'de-DE' : lang === 'en' ? 'en-US' : 'es-ES';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (transcript) void sendMessage(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(0, 10, 31, 0.45)',
      display: 'flex', justifyContent: 'flex-end', alignItems: 'stretch',
    }}>
      <div style={{
        width: '100%', maxWidth: 440, background: '#ffffff', display: 'flex', flexDirection: 'column',
        boxShadow: '-8px 0 32px rgba(15, 33, 62, 0.18)',
      }}>
        <div style={{
          background: '#0f213e', color: '#ffffff', padding: '18px 20px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="material-symbols-outlined" style={{ color: '#fed65b' }}>graphic_eq</span>
            <div>
              <strong style={{ display: 'block', fontSize: 15 }}>ASISTENTE BUSINESS X-RAY</strong>
              <small style={{ color: '#d7e2ff', fontSize: 11 }}>
                {report?.company ? `Informe observado: ${report.company}` : 'Asistente opcional'}
              </small>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setSpeakReplies((v) => !v)}
              title="Leer respuestas en voz alta"
              style={{
                background: speakReplies ? '#fed65b' : 'rgba(255,255,255,0.12)',
                color: speakReplies ? '#241a00' : '#ffffff',
                border: 0, borderRadius: 6, padding: '6px 8px', cursor: 'pointer', fontSize: 12,
              }}
            >
              {speakReplies ? 'Voz ON' : 'Voz OFF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'transparent', border: 0, color: '#ffffff', cursor: 'pointer', fontSize: 20 }}
              aria-label="Cerrar asistente"
            >
              ✕
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, background: '#f7f9fc' }}>
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '86%',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: 13,
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
                background: msg.role === 'user' ? '#0f213e' : '#ffffff',
                color: msg.role === 'user' ? '#ffffff' : '#0f172a',
                border: msg.role === 'user' ? 'none' : '1px solid #e2e8f0',
              }}
            >
              {msg.text}
            </div>
          ))}
          {loading && <div style={{ fontSize: 12, color: '#64748b' }}>Preparando respuesta…</div>}
          <small style={{ color: '#64748b', fontSize: 11 }}>La respuesta puede contener errores; verifica sus datos antes de actuar.</small>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); void sendMessage(input); }}
          style={{ padding: 14, borderTop: '1px solid #e2e8f0', display: 'flex', gap: 8, background: '#ffffff' }}
        >
          <button
            type="button"
            onClick={toggleVoice}
            style={{
              border: '1px solid #cbd5e1', borderRadius: 8, padding: '0 12px', cursor: 'pointer',
              background: listening ? '#fed65b' : '#f8fafc', color: '#0f213e',
            }}
            title="Hablar por micrófono"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              {listening ? 'mic' : 'mic_none'}
            </span>
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregunta sobre prioridades, SEO, finanzas..."
            style={{
              flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1',
              fontSize: 13, outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            style={{
              background: '#0f213e', color: '#ffffff', border: 0, borderRadius: 8,
              padding: '10px 14px', fontWeight: 600, fontSize: 13, cursor: 'pointer',
            }}
          >
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
