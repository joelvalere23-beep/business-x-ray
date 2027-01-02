import { FormEvent, useEffect, useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';

export type AuthUser = { id?: string; sub: string; email: string; name: string; companyName?: string; isAdmin?: boolean };
type Mode = 'login' | 'register' | 'forgot' | 'reset';

export default function AuthPanel({ open, onClose, onUser }: { open: boolean; onClose: () => void; onUser: (user: AuthUser | null) => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [devLink, setDevLink] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const verify = params.get('verify'); const reset = params.get('reset');
    if (verify) {
      setBusy(true); setError(''); setNotice('Verificando correo…');
      fetch('/api/auth/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: verify }) })
        .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'No se pudo verificar el correo.'); onUser(data.user); setNotice('Correo verificado. Tu cuenta está activa.'); history.replaceState({}, '', location.pathname); onClose(); })
        .catch((reason) => { setError(reason instanceof Error ? reason.message : 'No se pudo verificar el correo.'); setMode('login'); })
        .finally(() => setBusy(false));
    } else if (reset) { setToken(reset); setMode('reset'); setNotice('Elige una contraseña nueva.'); }
  }, []);

  useEffect(() => {
    if (!open) return;
    const params = new URLSearchParams(location.search);
    const reset = params.get('reset');
    if (reset) {
      setToken(reset);
      setMode('reset');
      setError('');
      setNotice('Elige una contraseña nueva.');
    }
  }, [open]);

  if (!open) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice(''); setDevLink('');
    try {
      const endpoint = mode === 'reset' ? '/api/auth/reset-password' : mode === 'forgot' ? '/api/auth/forgot-password' : `/api/auth/${mode}`;
      const payload = mode === 'reset' ? { token, password } : mode === 'forgot' ? { email } : { name, companyName, email, password };
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw Object.assign(new Error(data.error || 'No se pudo completar la solicitud.'), { code: data.code });
      if (mode === 'login') {
        const meResponse = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' });
        const session = meResponse.ok ? await meResponse.json() : null;
        onUser({ ...data.user, ...(session?.isAdmin ? { isAdmin: true } : {}), ...(session?.user?.companyName ? { companyName: session.user.companyName } : {}) });
        onClose();
      }
      else if (mode === 'register') { setNotice(data.message); setDevLink(data.verificationUrl || ''); setMode('login'); }
      else if (mode === 'reset') { setNotice(data.message); setMode('login'); setPassword(''); history.replaceState({}, '', location.pathname); }
      else { setNotice(data.message); setDevLink(data.resetUrl || ''); }
    } catch (reason) {
      const value = reason as Error & { code?: string };
      setError(value.message);
      if (value.code === 'EMAIL_NOT_VERIFIED') setNotice('Puedes pedir que te enviemos otro correo de verificación.');
    } finally { setBusy(false); }
  };

  const resendVerification = async () => {
    if (!email) { setError('Escribe tu correo primero.'); return; }
    setBusy(true); setError(''); setNotice('');
    try { const response = await fetch('/api/auth/resend-verification', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setNotice(data.message); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'No se pudo enviar el mensaje.'); }
    finally { setBusy(false); }
  };

  const title = mode === 'login' ? 'Inicia sesión' : mode === 'register' ? 'Crea tu cuenta' : mode === 'forgot' ? 'Recupera el acceso' : 'Crea una contraseña nueva';
  return <div className="auth-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="auth-panel" role="dialog" aria-modal="true" aria-label="Acceso a Business X-Ray">
      <button className="auth-close" onClick={onClose} aria-label="Cerrar"><X size={18} /></button>
      <div className="auth-brand"><span className="brand-mark"><i /><i /></span><strong>BUSINESS X-RAY</strong></div>
      <h2>{title}</h2>
      <p>{mode === 'login' ? 'Accede a tus análisis guardados en la nube.' : mode === 'register' ? 'Verifica tu correo para proteger tu cuenta.' : mode === 'forgot' ? 'Enviaremos un enlace de un solo uso que vence en una hora.' : 'La contraseña debe tener al menos 12 caracteres.'}</p>
      {(mode === 'login' || mode === 'register') && <div className="auth-tabs"><button className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); setNotice(''); }}><LogIn size={16} />Entrar</button><button className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setError(''); setNotice(''); }}><UserPlus size={16} />Crear cuenta</button></div>}
      <form onSubmit={submit}>
        {mode === 'register' && <><label>Nombre<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Tu nombre" minLength={2} maxLength={100} required /></label><label>Empresa (opcional)<input autoComplete="organization" value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Nombre de tu empresa" maxLength={150} /></label></>}
        {mode !== 'reset' && <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@empresa.com" required /></label>}
        {(mode === 'login' || mode === 'register' || mode === 'reset') && <label>{mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'}<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 12 caracteres" minLength={12} maxLength={128} required /></label>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        {notice && <div className="auth-notice" role="status">{notice}</div>}
        {devLink && <a className="auth-dev-link" href={devLink}>{mode === 'forgot' ? 'Abrir enlace local de recuperación' : 'Verificar correo en entorno local'}</a>}
        <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Procesando…' : mode === 'login' ? 'Entrar' : mode === 'register' ? 'Crear cuenta' : mode === 'forgot' ? 'Enviar enlace' : 'Actualizar contraseña'}</button>
      </form>
      {(mode === 'login' || mode === 'register') && <div className="social-login"><span>O continúa con</span><div><button type="button" onClick={() => { window.location.href = '/api/auth/google/start'; }}>Google</button><button type="button" onClick={() => { window.location.href = '/api/auth/github/start'; }}>GitHub</button></div></div>}
      {mode === 'login' && <div className="auth-secondary">{notice === 'Puedes pedir que te enviemos otro correo de verificación.' && <button onClick={resendVerification} disabled={busy}>Reenviar verificación</button>}<button onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>Olvidé mi contraseña</button></div>}
      {(mode === 'forgot' || mode === 'reset') && <button className="auth-back" onClick={() => { setMode('login'); setError(''); setNotice(''); }}>Volver al inicio de sesión</button>}
    </section>
  </div>;
}
