import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { Pool } from 'pg';
import { google } from 'googleapis';
import { z } from 'zod';
import { analyzeRequest, analyzeUrl } from '../apps/web/src/server/analyze-site.mjs';
import { sendTransactionalEmail } from '../integrations/email.js';
import { searchGooglePlaces } from '../integrations/places.js';
import { createGoogleOAuthClient, decryptRefreshToken, encryptRefreshToken } from '../integrations/google.js';
import { stripeRequest, verifyStripeSignature } from '../integrations/stripe.js';
import { chatWithGeminiAssistant, runModuleDiagnosisWithGemini } from '../ai-engine/gemini-engine.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cookieParser());
const PORT = Number(process.env.PORT || 8787);
const JWT_SECRET = process.env.JWT_SECRET;
const APP_URL = (process.env.APP_URL || `http://localhost:${process.env.VERCEL ? (process.env.PORT || 3000) : (process.env.PORT || 5173)}`).replace(/\/$/, '');
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: true }, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 }) : null;
const schemaReady = pool?.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS company_name TEXT').catch((error) => { console.error('Database profile migration unavailable', error instanceof Error ? error.message : 'unknown error'); });
void pool?.query(`ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_check`).catch(() => undefined);
void pool?.query(`ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_plan_check CHECK(plan IN ('free','pro','business','enterprise'))`).catch(() => undefined);
void pool?.query(`CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_id UUID,
  role TEXT NOT NULL CHECK(role IN ('user','assistant')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`).catch((error) => { console.error('AI chat memory migration unavailable', error instanceof Error ? error.message : 'unknown error'); });
void pool?.query(`CREATE TABLE IF NOT EXISTS authorized_business_data (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, payload JSONB NOT NULL DEFAULT '{}'::jsonb, source TEXT NOT NULL, retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(user_id, kind))`).catch((error) => { console.error('Authorized data migration unavailable', error instanceof Error ? error.message : 'unknown error'); });
const attempts = new Map<string, number[]>();
const sessionSecret = JWT_SECRET || 'local-development-only-secret-change-before-deploy-8d7f0a2';
const authSchema = z.object({ email: z.string().email().max(254), password: z.string().min(12).max(128), name: z.string().trim().min(2).max(100).optional(), companyName: z.string().trim().max(150).optional() });
const isSafeHttps = (value: string) => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; } };
const reportSchema = z.object({ id: z.string().uuid(), company: z.string().max(300), url: z.string().url().max(2048).refine(isSafeHttps), createdAt: z.string().datetime(), score: z.number().int().min(0).max(100), findings: z.array(z.object({ id: z.string().max(100), category: z.string().max(100).optional(), title: z.string().max(300), status: z.enum(['found', 'missing', 'limited']), detail: z.string().max(3000), recommendation: z.string().max(2000).optional(), evidence: z.string().max(5000).optional(), url: z.string().url().max(2048).refine(isSafeHttps).optional() })).max(100), coverage: z.string().max(500), limitations: z.array(z.string().max(500)).max(30), pages: z.array(z.string().url().max(2048).refine(isSafeHttps)).max(5).optional() });
const financialPayloadSchema = z.object({
  revenue: z.number().finite().nonnegative().max(1_000_000_000_000).optional(),
  costs: z.number().finite().nonnegative().max(1_000_000_000_000).optional(),
  margin: z.number().finite().min(-100).max(100).optional(),
  cash: z.number().finite().nonnegative().max(1_000_000_000_000).optional(),
  monthlyBurn: z.number().finite().nonnegative().max(1_000_000_000_000).optional(),
}).strict().refine((payload) => Object.keys(payload).length > 0, 'Introduce al menos una cifra financiera.');
const publicUser = (user: { id: string; email: string; name: string; company_name?: string | null }) => ({ id: user.id, sub: user.id, email: user.email, name: user.name, companyName: user.company_name || '' });
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const passwordMaterial = (password: string) => `sha256:${hash(password)}`;
async function hashPassword(password: string) { return `v2:${await bcrypt.hash(passwordMaterial(password), 12)}`; }
async function verifyPassword(password: string, stored: string) {
  if (stored.startsWith('v2:')) return bcrypt.compare(passwordMaterial(password), stored.slice(3));
  return bcrypt.compare(password, stored);
}
const isProduction = process.env.NODE_ENV === 'production';

// Vercel's rewrite sends every API path to this one Express function while preserving it as a query value.
app.use((req, _res, next) => {
  if (!process.env.VERCEL) return next();
  const forwardedPath = new URL(req.url || '/', 'https://business-x-ray.invalid').searchParams.get('__api_path');
  if (!forwardedPath) return next();
  if (!/^[A-Za-z0-9_./:-]+$/.test(forwardedPath) || forwardedPath.split('/').includes('..')) return next(new Error('Invalid API path'));
  const parsed = new URL(req.url || '/', 'https://business-x-ray.invalid'); parsed.searchParams.delete('__api_path');
  req.url = `/api/${forwardedPath}${parsed.search}`;
  next();
});

function limited(req: express.Request, max = 10, windowMs = 15 * 60_000) {
  const key = String(req.ip || req.socket.remoteAddress || 'unknown'); const now = Date.now();
  const recent = (attempts.get(key) || []).filter((time) => now - time < windowMs);
  if (recent.length >= max) return false;
  recent.push(now); attempts.set(key, recent);
  if (attempts.size > 2_000) for (const [ip, times] of attempts) if (!times.some((time) => now - time < windowMs)) attempts.delete(ip);
  return true;
}
async function distributedLimit(req: express.Request, res: express.Response, keyType: string, max: number, windowSeconds: number) {
  if (!pool) {
    if (limited(req, max, windowSeconds * 1000)) return true;
    res.status(429).json({ error: 'Demasiadas solicitudes. Prueba más tarde.' }); return false;
  }
  const identity = `${keyType}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
  const bucket = hash(`${process.env.RATE_LIMIT_SECRET || sessionSecret}:${identity}`);
  let result;
  try {
    result = await pool.query(`INSERT INTO api_rate_limits(bucket_key,window_started,hits) VALUES($1,NOW(),1)
      ON CONFLICT(bucket_key) DO UPDATE SET hits=CASE WHEN api_rate_limits.window_started<=NOW()-($2 * INTERVAL '1 second') THEN 1 ELSE api_rate_limits.hits+1 END,
        window_started=CASE WHEN api_rate_limits.window_started<=NOW()-($2 * INTERVAL '1 second') THEN NOW() ELSE api_rate_limits.window_started END
      RETURNING hits`, [bucket, windowSeconds]);
  } catch {
    res.status(503).json({ error: 'El limitador de solicitudes no está disponible temporalmente.' });
    return false;
  }
  if (Math.random() < 0.01) void pool.query("DELETE FROM api_rate_limits WHERE window_started<NOW()-INTERVAL '24 hours'").catch(() => undefined);
  if (Number(result.rows[0].hits) > max) { res.status(429).json({ error: 'Demasiadas solicitudes. Prueba más tarde.' }); return false; }
  if (Math.random() < 0.01) {
    void pool.query("DELETE FROM webhook_events WHERE received_at<NOW()-INTERVAL '180 days'").catch(() => undefined);
    void pool.query("DELETE FROM guest_analysis_usage WHERE period_start<date_trunc('month',NOW())::date-INTERVAL '3 months'").catch(() => undefined);
    void pool.query("DELETE FROM analysis_usage WHERE period_start<date_trunc('month',NOW())-INTERVAL '13 months'").catch(() => undefined);
  }
  return true;
}
function ready(res: express.Response) {
  if (!pool) { res.status(503).json({ error: 'La base de datos PostgreSQL no está configurada.' }); return false; }
  if (isProduction && (!JWT_SECRET || JWT_SECRET.length < 32)) { res.status(503).json({ error: 'Falta configurar un secreto de sesión seguro.' }); return false; }
  if (isProduction && (!process.env.RATE_LIMIT_SECRET || process.env.RATE_LIMIT_SECRET.length < 32)) { res.status(503).json({ error: 'Falta configurar un secreto de rate limit seguro.' }); return false; }
  return true;
}
function signSession(user: { id: string; email: string; name: string }, sid: string) {
  return jwt.sign({ sub: user.id, sid, email: user.email, name: user.name }, sessionSecret, { expiresIn: '7d', issuer: 'business-x-ray', audience: 'business-x-ray-web' });
}
async function upsertSocialUser(email: string, name: string, companyName = '') {
  await schemaReady;
  const normalizedEmail = email.trim().toLowerCase();
  const existing = (await pool!.query('SELECT id,email,name,company_name,email_verified FROM users WHERE email=$1', [normalizedEmail])).rows[0];
  if (existing) {
    const { rows } = await pool!.query('UPDATE users SET name=$2,company_name=COALESCE(NULLIF($3,\'\'),company_name),email_verified=TRUE,updated_at=NOW() WHERE id=$1 RETURNING id,email,name,company_name', [existing.id, name || existing.name, companyName]);
    return rows[0];
  }
  const { rows } = await pool!.query('INSERT INTO users(email,name,company_name,password_hash,email_verified) VALUES($1,$2,$3,NULL,TRUE) RETURNING id,email,name,company_name', [normalizedEmail, name || normalizedEmail.split('@')[0], companyName || null]);
  return rows[0];
}
async function setSession(res: express.Response, user: { id: string; email: string; name: string }) {
  const sid = randomUUID();
  await pool!.query('DELETE FROM user_sessions WHERE expires_at<NOW()');
  await pool!.query("INSERT INTO user_sessions(id,user_id,expires_at) VALUES($1,$2,NOW()+INTERVAL '7 days')", [sid, user.id]);
  res.cookie('session', signSession(user, sid), { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 });
}
async function requireUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!ready(res)) return;
  const token = req.cookies?.session;
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  try {
    const claims = jwt.verify(token, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sub: string; sid: string };
    const active = await pool!.query('SELECT 1 FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.expires_at>NOW() AND u.email_verified=TRUE', [claims.sid, claims.sub]);
    if (!active.rows.length) { res.clearCookie('session', { path: '/' }); return res.status(401).json({ error: 'La sesión venció o fue revocada. Inicia sesión de nuevo.' }); }
    res.locals.user = claims; next();
  }
  catch { res.clearCookie('session', { path: '/' }); res.status(401).json({ error: 'La sesión venció. Inicia sesión de nuevo.' }); }
}
function requireSameOrigin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const origin = req.get('origin');
  // APP_URL is the canonical public URL. Also accept the exact origin serving this
  // request so local standalone mode (3000) and Vercel preview/custom domains work.
  // Browsers cannot forge Host/Origin to make a cross-site request pass this check.
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  const allowedOrigins = new Set([requestOrigin]);
  try { allowedOrigins.add(new URL(APP_URL).origin); } catch { /* Invalid APP_URL is rejected by deployment configuration. */ }
  if (origin && !allowedOrigins.has(origin)) {
    let originHost = '';
    try { originHost = new URL(origin).host.toLowerCase(); } catch { /* Invalid Origin header. */ }
    const requestHost = String(req.get('host') || '').toLowerCase();
    // Reverse proxies can report a different protocol than the browser's Origin.
    // Host includes the port, so another local app on a different port still fails.
    if (originHost && originHost === requestHost) return next();
    const isLoopbackRequest = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(requestHost);
    const message = isLoopbackRequest ? `Origen no permitido (origin=${origin}; request=${requestOrigin}; host=${requestHost}; app=${APP_URL}).` : 'Origen de solicitud no permitido.';
    return res.status(403).json({ error: message });
  }
  next();
}
async function requirePaidPlan(_req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    const { rows: users } = await pool!.query('SELECT email FROM users WHERE id=$1', [userId]);
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
    if (adminEmails.includes(String(users[0]?.email || '').toLowerCase())) {
      res.locals.plan = 'enterprise';
      return next();
    }
    const { rows } = await pool!.query("SELECT plan,status FROM subscriptions WHERE user_id=$1 AND plan IN ('pro','business','enterprise') AND status IN ('active','trialing')", [userId]);
    if (!rows.length) return res.status(403).json({ error: 'Esta integración está incluida en los planes Pro, Business y Enterprise.' });
    res.locals.plan = rows[0].plan; next();
  } catch { res.status(500).json({ error: 'No se pudo comprobar el plan.' }); }
}
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.path !== '/billing/webhook') return requireSameOrigin(req, res, next);
  next();
});

async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return false;
  return sendTransactionalEmail(to, subject, html);
}
async function createEmailToken(userId: string, purpose: 'verify' | 'reset') {
  const token = randomBytes(32).toString('base64url');
  await pool!.query("DELETE FROM email_tokens WHERE expires_at<NOW()");
  await pool!.query('DELETE FROM email_tokens WHERE user_id=$1 AND purpose=$2', [userId, purpose]);
  await pool!.query('INSERT INTO email_tokens(user_id,purpose,token_hash,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL \'1 hour\')', [userId, purpose, hash(token)]);
  return token;
}
async function sendVerification(user: { id: string; email: string; name: string }) {
  const token = await createEmailToken(user.id, 'verify'); const link = `${APP_URL}/?verify=${encodeURIComponent(token)}`;
  const sent = await sendEmail(user.email, 'Verifica tu correo de Business X-Ray', `<p>Hola ${escapeHtml(user.name)},</p><p>Confirma tu correo para activar tu cuenta:</p><p><a href="${link}">Verificar correo</a></p><p>El enlace caduca en una hora.</p>`);
  return sent ? {} : (!isProduction ? { verificationUrl: link } : null);
}
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!); }
async function getGoogleClient(userId: string) {
  const { rows } = await pool!.query('SELECT refresh_token_ciphertext FROM integrations WHERE user_id=$1 AND provider=\'google\'', [userId]);
  if (!rows.length) return null;
  const oauth = createGoogleOAuthClient(); oauth.setCredentials({ refresh_token: decryptRefreshToken(rows[0].refresh_token_ciphertext) });
  oauth.on('tokens', (tokens) => { if (tokens.refresh_token) void pool!.query("UPDATE integrations SET refresh_token_ciphertext=$2 WHERE user_id=$1 AND provider='google'", [userId, encryptRefreshToken(tokens.refresh_token)]).catch(() => undefined); });
  return oauth;
}
async function enforceAnalysisQuota(userId: string, res: express.Response) {
  const { rows } = await pool!.query('SELECT plan,status FROM subscriptions WHERE user_id=$1', [userId]);
  const subscribed = ['active', 'trialing'].includes(rows[0]?.status);
  const plan = subscribed ? rows[0].plan : 'free';
  const limits: Record<string, number> = { free: 2, pro: 30, business: 300, enterprise: 1000000 };
  const limit = limits[plan] || limits.free;
  const client = await pool!.connect(); const id = randomUUID();
  try {
    await client.query('BEGIN');
    await client.query("INSERT INTO analysis_usage(user_id,period_start,used) VALUES($1,date_trunc('month',NOW()),0) ON CONFLICT DO NOTHING", [userId]);
    const usage = await client.query("SELECT period_start,used FROM analysis_usage WHERE user_id=$1 AND period_start=date_trunc('month',NOW()) FOR UPDATE", [userId]);
    await client.query('DELETE FROM analysis_reservations WHERE expires_at<NOW()');
    const pending = await client.query('SELECT COUNT(*)::int AS count FROM analysis_reservations WHERE user_id=$1 AND period_start=$2 AND expires_at>NOW()', [userId, usage.rows[0].period_start]);
    if (Number(usage.rows[0].used) + Number(pending.rows[0].count) >= limit) { await client.query('ROLLBACK'); res.status(429).json({ error: `Has alcanzado el límite mensual de tu plan (${limit} análisis).` }); return false; }
    await client.query('INSERT INTO analysis_reservations(id,user_id,period_start,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL \'2 minutes\')', [id, userId, usage.rows[0].period_start]);
    await client.query('COMMIT'); res.locals.analysisReservation = { id, userId, periodStart: usage.rows[0].period_start };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    res.status(503).json({ error: 'No se pudo reservar la cuota de análisis. Inténtalo de nuevo.' });
    return false;
  } finally { client.release(); }
  res.locals.plan = plan; res.locals.monthlyLimit = limit; return true;
}
async function enforceGuestAnalysisQuota(req: express.Request, res: express.Response) {
  if (!pool) return true;
  const bucketKey = hash(`${process.env.RATE_LIMIT_SECRET || sessionSecret}:guest:${req.ip || req.socket.remoteAddress || 'unknown'}`);
  const client = await pool.connect(); const id = randomUUID();
  try {
    await client.query('BEGIN');
    await client.query("INSERT INTO guest_analysis_usage(bucket_key,period_start,used) VALUES($1,date_trunc('month',NOW())::date,0) ON CONFLICT DO NOTHING", [bucketKey]);
    const usage = await client.query("SELECT period_start,used FROM guest_analysis_usage WHERE bucket_key=$1 AND period_start=date_trunc('month',NOW())::date FOR UPDATE", [bucketKey]);
    await client.query('DELETE FROM analysis_reservations WHERE expires_at<NOW()');
    const pending = await client.query('SELECT COUNT(*)::int AS count FROM analysis_reservations WHERE quota_key=$1 AND period_start=$2 AND expires_at>NOW()', [bucketKey, usage.rows[0].period_start]);
    if (Number(usage.rows[0].used) + Number(pending.rows[0].count) >= 2) { await client.query('ROLLBACK'); res.status(429).json({ error: 'Has alcanzado los 2 análisis gratuitos de este mes. Crea una cuenta para continuar.' }); return false; }
    await client.query('INSERT INTO analysis_reservations(id,quota_key,period_start,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL \'2 minutes\')', [id, bucketKey, usage.rows[0].period_start]);
    await client.query('COMMIT'); res.locals.analysisReservation = { id, bucketKey, periodStart: usage.rows[0].period_start };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    res.status(503).json({ error: 'No se pudo reservar la cuota de análisis. Inténtalo de nuevo.' });
    return false;
  }
  finally { client.release(); }
  return true;
}
async function reserveModuleAnalysisQuota(req: express.Request, res: express.Response) {
  if (!pool) return true;
  const token = req.cookies?.session;
  if (token) {
    try {
      const user = jwt.verify(token, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sub: string; sid: string };
      const active = await pool.query('SELECT 1 FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.expires_at>NOW() AND u.email_verified=TRUE', [user.sid, user.sub]);
      if (active.rows.length) {
        if (!ready(res) || !(await enforceAnalysisQuota(user.sub, res))) return false;
        res.locals.analysisUser = user.sub;
        return true;
      }
    } catch (error) {
      if ((error as Error).name !== 'JsonWebTokenError' && (error as Error).name !== 'TokenExpiredError') {
        res.status(500).json({ error: 'No se pudo comprobar el límite del plan.' });
        return false;
      }
    }
  }
  return enforceGuestAnalysisQuota(req, res);
}
function trackAnalysisQuota(res: express.Response) {
  if (!pool || !res.locals.analysisReservation) return;
  const original = res.end.bind(res);
  const chunks: Buffer[] = [];
  res.end = ((chunk?: any, ...args: any[]) => {
    if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    let report: any = null;
    try { if (chunks.length) report = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { report = null; }
    const reservation = res.locals.analysisReservation as { id: string; userId?: string; bucketKey?: string; periodStart: string } | undefined;
    if (reservation) void finalizeAnalysisReservation(reservation, res.statusCode === 200 && Boolean(report?.id)).catch(() => console.error('Analysis quota finalization failed'));
    return original(chunk, ...args);
  }) as typeof res.end;
}
async function finalizeAnalysisReservation(reservation: { id: string; userId?: string; bucketKey?: string; periodStart: string }, succeeded: boolean) {
  const client = await pool!.connect();
  try {
    await client.query('BEGIN');
    if (reservation.userId) await client.query('UPDATE analysis_usage SET used=used+$3 WHERE user_id=$1 AND period_start=$2', [reservation.userId, reservation.periodStart, succeeded ? 1 : 0]);
    else if (reservation.bucketKey) await client.query('UPDATE guest_analysis_usage SET used=used+$3 WHERE bucket_key=$1 AND period_start=$2', [reservation.bucketKey, reservation.periodStart, succeeded ? 1 : 0]);
    await client.query('DELETE FROM analysis_reservations WHERE id=$1', [reservation.id]);
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK').catch(() => undefined); throw error; }
  finally { client.release(); }
}

// Stripe webhooks need the raw body to authenticate the signature.
app.post('/api/billing/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return res.status(503).send('Billing webhook is not configured');
  if (!pool) return res.status(503).send('Billing database is not configured');
  const signature = req.get('stripe-signature') || '';
  try {
    const raw = req.body as Buffer;
    await pool.query('ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS payload JSONB');
    if (!verifyStripeSignature(raw, signature, secret)) return res.status(400).send('Invalid webhook signature');
    const event = JSON.parse(raw.toString('utf8'));
    if (!event?.id || typeof event.type !== 'string' || !event.data?.object) return res.status(400).send('Invalid webhook event');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const inserted = await client.query("INSERT INTO webhook_events(id,provider,payload) VALUES($1,'stripe',$2::jsonb) ON CONFLICT(id) DO NOTHING RETURNING id", [event.id, JSON.stringify({ type: event.type, objectId: event.data.object.id, created: event.created })]);
      if (!inserted.rowCount) {
        await client.query('COMMIT');
        return res.json({ received: true, duplicate: true });
      }
      const object = event.data.object;
      const subscriptionEvents = ['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'];
      if (subscriptionEvents.includes(event.type)) {
        const customer = typeof object.customer === 'string' ? object.customer : object.customer?.id;
        const userId = object.metadata?.userId || (customer ? (await client.query('SELECT user_id FROM billing_customers WHERE stripe_customer_id=$1', [customer])).rows[0]?.user_id : null);
        if (userId) {
          const priceId = object.items?.data?.[0]?.price?.id || null;
          const plan = priceId && priceId === process.env.STRIPE_PRICE_ENTERPRISE ? 'enterprise' : priceId && priceId === process.env.STRIPE_PRICE_BUSINESS ? 'business' : priceId && priceId === process.env.STRIPE_PRICE_PRO ? 'pro' : 'free';
          const status = event.type === 'customer.subscription.deleted' ? 'canceled' : object.status || 'incomplete';
          await client.query(`INSERT INTO subscriptions(user_id,stripe_subscription_id,stripe_price_id,plan,status,current_period_end,cancel_at_period_end)
            VALUES($1,$2,$3,$4,$5,CASE WHEN $6::bigint IS NULL THEN NULL ELSE to_timestamp($6) END,$7)
            ON CONFLICT(user_id) DO UPDATE SET stripe_subscription_id=EXCLUDED.stripe_subscription_id,stripe_price_id=EXCLUDED.stripe_price_id,plan=EXCLUDED.plan,status=EXCLUDED.status,current_period_end=EXCLUDED.current_period_end,cancel_at_period_end=EXCLUDED.cancel_at_period_end,updated_at=NOW()`, [userId, object.id, priceId, plan, status, object.current_period_end ?? null, Boolean(object.cancel_at_period_end)]);
        }
      }
      if (event.type === 'invoice.payment_failed' || event.type === 'invoice.paid') {
        const customer = typeof object.customer === 'string' ? object.customer : object.customer?.id;
        const subscription = typeof object.subscription === 'string' ? object.subscription : object.subscription?.id;
        const status = event.type === 'invoice.payment_failed' ? 'past_due' : 'active';
        if (subscription) await client.query('UPDATE subscriptions SET status=$2,updated_at=NOW() WHERE stripe_subscription_id=$1', [subscription, status]);
        else if (customer) await client.query('UPDATE subscriptions SET status=$2,updated_at=NOW() WHERE user_id=(SELECT user_id FROM billing_customers WHERE stripe_customer_id=$1)', [customer, status]);
      }
      await client.query('COMMIT');
      res.json({ received: true });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  } catch (error) { console.error('Stripe webhook processing failed', error instanceof Error ? error.message : 'unknown error'); res.status(400).send('Webhook could not be processed'); }
});
app.use(express.json({ limit: '1mb' }));

function validSecret(value: string | undefined, prefix: string) {
  return Boolean(value && !value.includes('xxxxxxxx') && !value.startsWith('replace-') && value.startsWith(prefix));
}

app.get('/api/health', async (_req, res) => {
  let database = false; if (pool) { try { await pool.query('SELECT 1'); database = true; } catch { database = false; } }
  const email = validSecret(process.env.RESEND_API_KEY, 're_') && Boolean(process.env.EMAIL_FROM && !process.env.EMAIL_FROM.includes('example.com'));
  const stripeKey = process.env.STRIPE_SECRET_KEY || '';
  const stripeConfigured = /^(sk|rk)_(test|live)_/.test(stripeKey) && !stripeKey.includes('xxxxxxxx');
  const billing = stripeConfigured && validSecret(process.env.STRIPE_WEBHOOK_SECRET, 'whsec_') && Boolean(process.env.STRIPE_PRICE_PRO && !process.env.STRIPE_PRICE_PRO.includes('xxxxxxxx') && process.env.STRIPE_PRICE_BUSINESS && !process.env.STRIPE_PRICE_BUSINESS.includes('yyyyyyyy') && process.env.STRIPE_PRICE_ENTERPRISE);
  const googleOAuth = Boolean(process.env.GOOGLE_CLIENT_ID?.endsWith('.apps.googleusercontent.com') && process.env.GOOGLE_CLIENT_SECRET && !process.env.GOOGLE_CLIENT_SECRET.includes('your-google') && process.env.TOKEN_ENCRYPTION_KEY && !process.env.TOKEN_ENCRYPTION_KEY.includes('replace-with'));
  const companySearch = validSecret(process.env.GOOGLE_PLACES_API_KEY, 'AIza');
  const adminConfigured = (process.env.ADMIN_EMAILS || '').split(',').some((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
  res.json({ ok: true, services: { database, email, billing, googleOAuth, companySearch, adminConfigured } });
});

app.post('/api/auth/register', async (req, res) => {
  if (!ready(res)) return;
  if (isProduction && (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM)) return res.status(503).json({ error: 'El servicio de correo transaccional no está configurado.' });
  if (!(await distributedLimit(req, res, 'auth-register', 5, 900))) return;
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Escribe nombre, correo válido y una contraseña de 12 a 128 caracteres.' });
  const { email, password, name, companyName } = parsed.data; const normalizedEmail = email.toLowerCase();
  try {
    const passwordHash = await hashPassword(password);
    await schemaReady;
    const { rows } = await pool!.query('INSERT INTO users(email,name,company_name,password_hash,email_verified) VALUES($1,$2,$3,$4,FALSE) ON CONFLICT(email) DO NOTHING RETURNING id,email,name,company_name', [normalizedEmail, name || normalizedEmail.split('@')[0], companyName || null, passwordHash]);
    if (!rows.length) return res.status(409).json({ error: 'Ese correo ya tiene una cuenta. Inicia sesión o recupera el acceso.' });
    const user = rows[0]; const sent = await sendVerification(user);
    if (sent === null) return res.status(503).json({ error: 'La cuenta se creó, pero falta configurar el envío de correo para verificarla. Contacta al soporte.' });
    res.status(201).json({ message: 'Revisa tu correo para verificar tu cuenta.', ...sent });
  } catch (error) { console.error('Account registration failed', error instanceof Error ? error.message : 'unknown error'); res.status(500).json({ error: 'No se pudo crear la cuenta.' }); }
});
app.post('/api/auth/verify', async (req, res) => {
  if (!ready(res)) return;
  const token = z.string().min(32).max(128).safeParse(req.body?.token);
  if (!token.success) return res.status(400).json({ error: 'Enlace de verificación inválido.' });
  try {
    const result = await pool!.query(`WITH consumed AS (
      DELETE FROM email_tokens WHERE token_hash=$1 AND purpose='verify' AND expires_at>NOW() RETURNING user_id
    ) UPDATE users u SET email_verified=TRUE,updated_at=NOW() FROM consumed c WHERE u.id=c.user_id RETURNING u.id,u.email,u.name,u.company_name`, [hash(token.data)]);
    if (!result.rows.length) return res.status(400).json({ error: 'El enlace venció o ya fue usado. Solicita otro.' });
    await setSession(res, result.rows[0]);
    res.json({ user: publicUser(result.rows[0]), message: 'Correo verificado.' });
  } catch { res.status(500).json({ error: 'No se pudo verificar el correo.' }); }
});
app.post('/api/auth/resend-verification', async (req, res) => {
  if (!ready(res)) return; const parsed = z.string().email().max(254).safeParse(req.body?.email);
  if (!parsed.success) return res.status(400).json({ error: 'Correo inválido.' });
  if (!(await distributedLimit(req, res, 'auth-resend', 5, 3600))) return;
  try {
    const user = (await pool!.query('SELECT id,email,name FROM users WHERE email=$1 AND email_verified=FALSE', [parsed.data.toLowerCase()])).rows[0];
    if (user) await sendVerification(user);
    res.json({ message: 'Si la cuenta necesita verificación, recibirás un correo.' });
  } catch { res.status(500).json({ error: 'No se pudo enviar el correo.' }); }
});
app.post('/api/auth/login', async (req, res) => {
  if (!ready(res)) return;
  if (!(await distributedLimit(req, res, 'auth-login', 10, 900))) return;
  const parsed = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Escribe correo y contraseña.' });
  try {
    const user = (await pool!.query('SELECT id,email,name,company_name,password_hash,email_verified FROM users WHERE email=$1', [parsed.data.email.toLowerCase()])).rows[0];
    if (!user || !user.password_hash || !(await verifyPassword(parsed.data.password, user.password_hash))) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    if (!user.password_hash.startsWith('v2:')) await pool!.query('UPDATE users SET password_hash=$2,updated_at=NOW() WHERE id=$1', [user.id, await hashPassword(parsed.data.password)]);
    if (!user.email_verified) return res.status(403).json({ error: 'Verifica tu correo antes de iniciar sesión.', code: 'EMAIL_NOT_VERIFIED' });
    await setSession(res, user); res.json({ user: publicUser(user) });
  } catch { res.status(500).json({ error: 'No se pudo iniciar sesión.' }); }
});
app.post('/api/auth/forgot-password', async (req, res) => {
  if (!ready(res)) return; const parsed = z.string().email().max(254).safeParse(req.body?.email);
  if (!parsed.success) return res.status(400).json({ error: 'Correo inválido.' });
  if (!(await distributedLimit(req, res, 'auth-recovery', 5, 3600))) return;
  try {
    const user = (await pool!.query('SELECT id,email,name FROM users WHERE email=$1 AND email_verified=TRUE', [parsed.data.toLowerCase()])).rows[0];
    if (user) {
      const token = await createEmailToken(user.id, 'reset'); const link = `${APP_URL}/?reset=${encodeURIComponent(token)}`;
      await sendEmail(user.email, 'Restablece tu contraseña de Business X-Ray', `<p>Hola ${escapeHtml(user.name)},</p><p><a href="${link}">Crear una contraseña nueva</a></p><p>El enlace caduca en una hora. Si no pediste este cambio, ignora el mensaje.</p>`);
      if (!isProduction && !(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)) return res.json({ message: 'Si el correo está registrado, recibirás instrucciones.', resetUrl: link });
    }
    res.json({ message: 'Si el correo está registrado, recibirás instrucciones.' });
  } catch { res.status(500).json({ error: 'No se pudo solicitar la recuperación.' }); }
});
app.post('/api/auth/reset-password', async (req, res) => {
  if (!ready(res)) return;
  const parsed = z.object({ token: z.string().min(32).max(128), password: z.string().min(12).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'El enlace y la nueva contraseña (12–128 caracteres) son obligatorios.' });
  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const updated = await pool!.query(`WITH consumed AS (
      DELETE FROM email_tokens WHERE token_hash=$1 AND purpose='reset' AND expires_at>NOW() RETURNING user_id
    ) UPDATE users u SET password_hash=$2,updated_at=NOW() FROM consumed c WHERE u.id=c.user_id RETURNING u.id`, [hash(parsed.data.token), passwordHash]);
    if (!updated.rows.length) return res.status(400).json({ error: 'El enlace venció o ya fue usado. Solicita otro.' });
    await pool!.query('DELETE FROM user_sessions WHERE user_id=$1', [updated.rows[0].id]);
    await pool!.query("DELETE FROM email_tokens WHERE user_id=$1 AND purpose='reset'", [updated.rows[0].id]);
    res.json({ message: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
  } catch { res.status(500).json({ error: 'No se pudo actualizar la contraseña.' }); }
});
app.get('/api/auth/me', requireUser, async (_req, res) => {
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    const { rows } = await pool!.query(`SELECT u.id,u.email,u.name,u.company_name,COALESCE(s.plan,'free') AS plan,COALESCE(s.status,'free') AS subscription_status,s.current_period_end,s.cancel_at_period_end,
      COALESCE((SELECT used::int FROM analysis_usage a WHERE a.user_id=u.id AND a.period_start=date_trunc('month',NOW())),0) AS used
      FROM users u LEFT JOIN subscriptions s ON s.user_id=u.id WHERE u.id=$1 AND u.email_verified=TRUE`, [userId]);
    if (!rows.length) return res.status(401).json({ error: 'La cuenta no está disponible.' });
    await schemaReady;
    const row = rows[0]; const entitled = ['active', 'trialing'].includes(row.subscription_status); const limits: Record<string, number> = { free: 2, pro: 30, business: 300, enterprise: 1000000 };
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
    res.json({ user: publicUser(row), isAdmin: adminEmails.includes(String(row.email).toLowerCase()), plan: entitled ? row.plan : 'free', subscription: { status: row.subscription_status, renewsAt: row.current_period_end, cancelAtPeriodEnd: row.cancel_at_period_end }, usage: { used: row.used, limit: limits[entitled ? row.plan : 'free'] || 2 } });
  } catch { res.status(500).json({ error: 'No se pudo cargar la cuenta.' }); }
});
app.get('/api/auth/google/start', async (_req, res) => {
  if (!ready(res)) return;
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return res.status(503).json({ error: 'Google Sign-In no está configurado.' });
  const state = randomBytes(32).toString('base64url');
  res.cookie('google_login_state', state, { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/api/auth/google', maxAge: 10 * 60 * 1000 });
  const redirectUri = process.env.GOOGLE_LOGIN_REDIRECT_URI || `${APP_URL}/api/auth/google/callback`;
  const oauth = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri);
  res.redirect(oauth.generateAuthUrl({ access_type: 'online', prompt: 'select_account', state, scope: ['openid', 'email', 'profile'] }));
});
app.get('/api/auth/google/callback', async (req, res) => {
  try {
    const state = String(req.query.state || ''); const code = String(req.query.code || '');
    if (!code || !state || state !== req.cookies?.google_login_state) return res.redirect(`${APP_URL}/?auth=error`);
    res.clearCookie('google_login_state', { path: '/api/auth/google' });
    const redirectUri = process.env.GOOGLE_LOGIN_REDIRECT_URI || `${APP_URL}/api/auth/google/callback`;
    const oauth = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri);
    const { tokens } = await oauth.getToken(code); oauth.setCredentials(tokens);
    const profile = await google.oauth2({ version: 'v2', auth: oauth }).userinfo.get();
    const email = profile.data.email?.trim(); if (!email) return res.redirect(`${APP_URL}/?auth=email`);
    const user = await upsertSocialUser(email, profile.data.name || profile.data.given_name || email.split('@')[0]);
    await setSession(res, user); res.redirect(`${APP_URL}/?auth=connected`);
  } catch (error) { console.error('Google login failed', error instanceof Error ? error.message : 'unknown error'); res.redirect(`${APP_URL}/?auth=error`); }
});
app.get('/api/auth/github/start', async (_req, res) => {
  if (!process.env.GITHUB_CLIENT_ID) return res.status(503).json({ error: 'GitHub Sign-In no está configurado.' });
  const state = randomBytes(32).toString('base64url');
  res.cookie('github_login_state', state, { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/api/auth/github', maxAge: 10 * 60 * 1000 });
  const params = new URLSearchParams({ client_id: process.env.GITHUB_CLIENT_ID, redirect_uri: process.env.GITHUB_REDIRECT_URI || `${APP_URL}/api/auth/github/callback`, scope: 'read:user user:email', state });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});
app.get('/api/auth/github/callback', async (req, res) => {
  try {
    const state = String(req.query.state || ''); const code = String(req.query.code || '');
    if (!code || !state || state !== req.cookies?.github_login_state) return res.redirect(`${APP_URL}/?auth=error`);
    res.clearCookie('github_login_state', { path: '/api/auth/github' });
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ client_id: process.env.GITHUB_CLIENT_ID, client_secret: process.env.GITHUB_CLIENT_SECRET, code, redirect_uri: process.env.GITHUB_REDIRECT_URI || `${APP_URL}/api/auth/github/callback` }) });
    const tokenData = await tokenResponse.json() as { access_token?: string };
    if (!tokenData.access_token) return res.redirect(`${APP_URL}/?auth=error`);
    const headers = { authorization: `Bearer ${tokenData.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'Business-X-Ray' };
    const profileResponse = await fetch('https://api.github.com/user', { headers }); const profile = await profileResponse.json() as { name?: string; login?: string; email?: string | null };
    let email = profile.email?.trim() || '';
    if (!email) { const emailsResponse = await fetch('https://api.github.com/user/emails', { headers }); const emails = await emailsResponse.json() as Array<{ email: string; primary?: boolean; verified?: boolean }>; email = emails.find((item) => item.primary && item.verified)?.email || emails.find((item) => item.verified)?.email || ''; }
    if (!email) return res.redirect(`${APP_URL}/?auth=email`);
    const user = await upsertSocialUser(email, profile.name || profile.login || email.split('@')[0]);
    await setSession(res, user); res.redirect(`${APP_URL}/?auth=connected`);
  } catch (error) { console.error('GitHub login failed', error instanceof Error ? error.message : 'unknown error'); res.redirect(`${APP_URL}/?auth=error`); }
});
app.post('/api/auth/logout', async (req, res) => {
  try { const token = req.cookies?.session; if (token) { const claims = jwt.verify(token, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sid?: string }; if (claims.sid) await pool?.query('DELETE FROM user_sessions WHERE id=$1', [claims.sid]); } } catch { /* expired cookie is cleared below */ }
  res.clearCookie('session', { path: '/' }); res.status(204).end();
});
app.delete('/api/account', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try {
    const subscription = (await pool!.query('SELECT stripe_subscription_id FROM subscriptions WHERE user_id=$1', [userId])).rows[0]?.stripe_subscription_id;
    if (subscription && process.env.STRIPE_SECRET_KEY) {
      if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'La cuenta tiene una suscripción activa y Stripe no está configurado. Contacta con soporte antes de eliminarla.' });
      const result = await stripeRequest(process.env.STRIPE_SECRET_KEY, `/subscriptions/${subscription}`, 'DELETE').catch(() => null);
      if (!result) return res.status(502).json({ error: 'No se pudo cancelar la suscripción. Adminístrala en facturación antes de eliminar la cuenta.' });
    }
    const stripeCustomer = (await pool!.query('SELECT stripe_customer_id FROM billing_customers WHERE user_id=$1', [userId])).rows[0]?.stripe_customer_id;
    if (stripeCustomer && process.env.STRIPE_SECRET_KEY) {
      const deleted = await stripeRequest(process.env.STRIPE_SECRET_KEY, `/customers/${stripeCustomer}`, 'DELETE').catch(() => null);
      if (!deleted) return res.status(502).json({ error: 'No se pudo eliminar el cliente de facturación. La cuenta y sus datos siguen intactos; inténtalo de nuevo o contacta con soporte.' });
    }
    const integration = (await pool!.query("SELECT refresh_token_ciphertext FROM integrations WHERE user_id=$1 AND provider='google'", [userId])).rows[0];
    if (integration) {
      try {
        const refreshToken = decryptRefreshToken(integration.refresh_token_ciphertext);
        const revoked = await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refreshToken }), signal: AbortSignal.timeout(8_000) }).catch(() => null);
        if (!revoked?.ok) return res.status(502).json({ error: 'Google no confirmó la revocación. La cuenta y sus datos siguen intactos; revoca el acceso en Google e inténtalo de nuevo.' });
      } catch {
        return res.status(502).json({ error: 'No se pudo descifrar la autorización de Google. Contacta con soporte antes de eliminar la cuenta.' });
      }
    }
    await pool!.query('DELETE FROM users WHERE id=$1', [userId]); res.clearCookie('session', { path: '/' }); res.status(204).end();
  } catch { res.status(500).json({ error: 'No se pudo eliminar la cuenta. Contacta al soporte.' }); }
});
app.patch('/api/account/profile', requireUser, async (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(100),
    companyName: z.string().trim().max(150).default(''),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Nombre o empresa no válidos.' });
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    await schemaReady;
    const result = await pool!.query(
      `UPDATE users SET name=$2,company_name=NULLIF($3,''),updated_at=NOW() WHERE id=$1 AND email_verified=TRUE RETURNING id,email,name,company_name`,
      [userId, parsed.data.name, parsed.data.companyName],
    );
    if (!result.rows.length) return res.status(404).json({ error: 'No se pudo actualizar la cuenta.' });
    res.json({ user: publicUser(result.rows[0]) });
  } catch {
    res.status(500).json({ error: 'No se pudo guardar el perfil.' });
  }
});
app.get('/api/account/export', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try {
    const [user, reports, businesses, authorizedBusinessData] = await Promise.all([
      pool!.query('SELECT id,email,name,company_name,email_verified,created_at FROM users WHERE id=$1', [userId]),
      pool!.query('SELECT id,status,payload,source_status,created_at,completed_at FROM reports WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      pool!.query('SELECT id,name,website,sector,country,goal,created_at FROM businesses WHERE user_id=$1 ORDER BY created_at DESC', [userId]),
      pool!.query('SELECT kind,payload,source,retrieved_at FROM authorized_business_data WHERE user_id=$1 ORDER BY retrieved_at DESC', [userId]),
    ]);
    res.setHeader('Content-Disposition', 'attachment; filename="business-x-ray-data.json"').json({ exportedAt: new Date().toISOString(), user: user.rows[0], reports: reports.rows, businesses: businesses.rows, authorizedBusinessData: authorizedBusinessData.rows });
  } catch { res.status(500).json({ error: 'No se pudieron exportar los datos.' }); }
});

app.get('/api/reports', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try { const { rows } = await pool!.query("SELECT payload FROM reports WHERE user_id=$1 AND status='completed' ORDER BY created_at DESC LIMIT 500", [userId]); res.json({ reports: rows.map((row) => row.payload) }); }
  catch { res.status(500).json({ error: 'No se pudieron cargar los informes.' }); }
});
app.post('/api/reports', requireUser, async (req, res) => {
  const parsed = reportSchema.safeParse(req.body?.report);
  if (!parsed.success) return res.status(400).json({ error: 'El informe no tiene un formato válido.' });
  const userId = (res.locals.user as { sub: string }).sub; const report = parsed.data;
  const client = await pool!.connect();
  try {
    await client.query('BEGIN');
    const business = await client.query(`INSERT INTO businesses(user_id,name,website) VALUES($1,$2,$3) ON CONFLICT(user_id,website) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [userId, report.company, new URL(report.url).origin]);
    await client.query(`INSERT INTO reports(id,business_id,user_id,status,payload,source_status,created_at,completed_at) VALUES($1,$2,$3,'completed',$4::jsonb,$5::jsonb,$6,NOW()) ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload WHERE reports.user_id=$3`, [report.id, business.rows[0].id, userId, JSON.stringify(report), JSON.stringify({ url: 'observed-public-website', checkedAt: report.createdAt }), report.createdAt]);
    await client.query('COMMIT'); res.status(201).json({ saved: true, id: report.id });
  } catch (error) { await client.query('ROLLBACK').catch(() => undefined); console.error('Report save failed', error instanceof Error ? error.message : 'unknown error'); res.status(500).json({ error: 'No se pudo guardar el informe en tu cuenta.' }); }
  finally { client.release(); }
});
app.delete('/api/reports/:id', requireUser, async (req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try { const result = await pool!.query('DELETE FROM reports WHERE id=$1 AND user_id=$2', [req.params.id, userId]); result.rowCount ? res.status(204).end() : res.status(404).json({ error: 'Informe no encontrado.' }); }
  catch { res.status(500).json({ error: 'No se pudo eliminar el informe.' }); }
});
app.delete('/api/reports', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try { await pool!.query('DELETE FROM reports WHERE user_id=$1', [userId]); res.status(204).end(); }
  catch { res.status(500).json({ error: 'No se pudieron eliminar los informes.' }); }
});
const MODULE_CATEGORIES: Record<string, { title: string; categories?: string[] }> = {
  '01': { title: 'Rendimiento y estructura técnica', categories: ['Rendimiento','Móvil','Accesibilidad','SEO técnico','Acciones','Descubrimiento'] },
  '02': { title: 'Presencia digital y coherencia de marca', categories: ['Compartir','Marca','Contenido','Confianza','Confianza local','Datos estructurados'] },
  '03': { title: 'Indexación y buscadores', categories: ['SEO','SEO técnico','Descubrimiento','Contenido','Accesibilidad'] },
  '04': { title: 'Reputación pública observable', categories: ['Confianza','Confianza local','Contenido','Marca','Conversión'] },
  '05': { title: 'Comparativa pública de competidores', categories: ['Confianza local','Marca','Conversión','Confianza','Compartir'] },
  '06': { title: 'Procesos y experiencia operativa', categories: ['Conversión','Acciones','Contenido','Móvil','Accesibilidad'] },
  '07': { title: 'Datos financieros privados autorizados' },
  '08': { title: 'Oportunidades de automatización', categories: ['Conversión','Analítica','Acciones','Contenido','Rendimiento'] },
  '09': { title: 'Escenarios de crecimiento', categories: ['Conversión','SEO','SEO técnico','Descubrimiento','Confianza'] },
  '10': { title: 'Plan de acción priorizado', categories: ['Conversión','SEO técnico','Rendimiento','Contenido','Confianza','Descubrimiento'] },
  '11': { title: 'Informe ejecutivo completo' },
  '12': { title: 'Voz y gestión telefónica' }
};
app.post('/api/analyze/module', async (req, res) => {
  if (!(await distributedLimit(req, res, 'analyze_module', 8, 60))) return;
  if (!(await reserveModuleAnalysisQuota(req, res))) return;
  trackAnalysisQuota(res);
  const parsed = z.object({
    url: z.string().url().max(2048).refine((value) => /^https:\/\//.test(value)),
    module: z.enum(['01','02','03','04','05','06','07','08','09','10','11','12']),
    lang: z.enum(['es','de','en']).optional().default('es'),
    financialPayload: financialPayloadSchema.optional(),
    competitorUrl: z.string().url().max(2048).refine((value) => /^https:\/\//.test(value)).optional(),
    placeName: z.string().trim().max(160).optional(),
    placeLocation: z.string().trim().max(160).optional(),
    monthlyVisitors: z.number().min(0).max(100_000_000).optional(),
    avgTicket: z.number().min(0).max(10_000_000).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'URL HTTPS o parámetros de módulo no válidos.' });
  try {
    const full = await analyzeUrl(parsed.data.url, req);
    if (parsed.data.module === '05' && parsed.data.competitorUrl && new URL(parsed.data.url).origin === new URL(parsed.data.competitorUrl).origin) {
      return res.status(400).json({ error: 'El sitio principal y el competidor deben pertenecer a dominios distintos.' });
    }
    const config = MODULE_CATEGORIES[parsed.data.module];

    // Financial figures are accepted only from an active, verified account session.
    let userFinancialData: Record<string, any> | null = null;
    if (parsed.data.module === '07') {
      const userId = res.locals.analysisUser as string | undefined;
      if (!userId) return res.status(401).json({ error: 'Inicia sesión para analizar tus datos financieros autorizados.' });
      if (parsed.data.financialPayload) {
        userFinancialData = parsed.data.financialPayload;
        await pool!.query(`INSERT INTO authorized_business_data(user_id,kind,payload,source,retrieved_at) VALUES($1,'financial',$2::jsonb,'Datos aportados en este análisis',NOW()) ON CONFLICT(user_id,kind) DO UPDATE SET payload=EXCLUDED.payload,source=EXCLUDED.source,retrieved_at=NOW()`, [userId, JSON.stringify(userFinancialData)]);
      } else {
        const saved = await pool!.query("SELECT payload FROM authorized_business_data WHERE user_id=$1 AND kind='financial'", [userId]);
        if (saved.rows[0]?.payload) userFinancialData = financialPayloadSchema.parse(saved.rows[0].payload);
      }
    }

    // Module 04 & 05: Google Places Reputation / Competitor lookup
    let placesData: Array<Record<string, any>> | null = null;
    if ((parsed.data.module === '04' || parsed.data.module === '05') && process.env.GOOGLE_PLACES_API_KEY) {
      const searchTarget = parsed.data.placeName || full.company;
      if (searchTarget) {
        try {
          placesData = await searchGooglePlaces(searchTarget, parsed.data.placeLocation || '', process.env.GOOGLE_PLACES_API_KEY);
        } catch {
          placesData = null;
        }
      }
    }

    // Module 05: compare equivalent observable signals without treating missing samples as absence.
    if (parsed.data.module === '05' && parsed.data.competitorUrl) {
      const comp = await analyzeUrl(parsed.data.competitorUrl, req);
      const comparisonFindings = [
        {
          id: 'comp-overall',
          category: 'Comparativa',
          title: `Puntuación global: ${full.company} (${full.score}/100) vs ${comp.company} (${comp.score}/100)`,
          status: full.score === comp.score ? 'found' : 'missing',
          classification: 'observed_signal',
          detail: full.score === comp.score
            ? 'Los dos sitios obtuvieron puntuaciones iguales en la muestra técnica consultada.'
            : `Diferencia observada de ${Math.abs(full.score - comp.score)} puntos en la cobertura técnica muestreada; no mide desempeño comercial.`,},{
          evidence: `${parsed.data.url} (${full.score}/100) vs ${parsed.data.competitorUrl} (${comp.score}/100)`,
          recommendation: full.score < comp.score ? `Prioriza cerrar las señales que ${comp.company} ya tiene implementadas.` : 'Mantén la ventaja técnica y refuerza conversión y reseñas.',
          url: parsed.data.url,
        },
        ...full.findings.slice(0, 12).map((mine: any, idx: number) => {
          const theirs = comp.findings.find((finding: any) => finding.title === mine.title);
          const iHave = mine.status === 'found';
          const theyHave = theirs?.status === 'found';
          const comparable = Boolean(theirs);
          return {
            id: `comp-diff-${idx}`,
            category: mine.category || 'Comparativa',
            title: mine.title,
            status: !comparable ? 'limited' : iHave === theyHave ? 'found' : 'missing',
            detail: !comparable
              ? `No se encontró una señal equivalente en la muestra de ${comp.company}; no puede inferirse que esté ausente.`
              : iHave === theyHave
                ? (iHave ? 'La señal se detectó en ambos sitios consultados.' : 'La señal no se detectó en las páginas consultadas de ninguno de los sitios.')
                : (iHave ? `La señal se detectó en ${full.company}, pero no en las páginas consultadas de ${comp.company}.` : `La señal se detectó en ${comp.company}, pero no en las páginas consultadas de ${full.company}.`),
            evidence: `${full.company}: ${iHave ? 'Detectada' : 'No detectada'} · ${comp.company}: ${comparable ? (theyHave ? 'Detectada' : 'No detectada') : 'Sin señal comparable'}`,
            recommendation: comparable && !iHave && theyHave ? mine.recommendation : 'Revisa manualmente esta señal en ambos sitios antes de priorizar cambios.',
            url: parsed.data.url,
          };
        }),
      ];
      const comparableFindings = comparisonFindings.filter((finding: any) => finding.status !== 'limited');
      const compScore = comparableFindings.length ? Math.round((comparableFindings.filter((finding: any) => finding.status === 'found').length / comparableFindings.length) * 100) : 0;
      return res.json({
        ...full,
        score: compScore,
        places: placesData,
        findings: comparisonFindings,
        executive: {
          headline: `Comparativa real: ${full.company} (${full.score}/100) vs ${comp.company} (${comp.score}/100).`,
          categories: [
            { name: full.company, score: full.score, found: full.findings.filter((f: any) => f.status === 'found').length, total: full.findings.length },
            { name: comp.company, score: comp.score, found: comp.findings.filter((f: any) => f.status === 'found').length, total: comp.findings.length },
          ],
          priorities: comparisonFindings.filter((f: any) => f.status === 'missing').slice(0, 5).map((f: any, i: number) => ({
            rank: i + 1, title: f.title, recommendation: f.recommendation, category: f.category,
          })),
          opportunities: [],
          evidenceLevel: 'Comparativa directa HTML/Chromium de 2 dominios públicos',
        },
        coverage: `Módulo 05: comparativa en vivo entre ${full.company} y ${comp.company}.`,
      });
    }

    // Module 09: Growth Scenarios Simulator with optional monthlyVisitors & avgTicket
    if (parsed.data.module === '09' && (parsed.data.monthlyVisitors !== undefined || parsed.data.avgTicket !== undefined)) {
      const visitors = parsed.data.monthlyVisitors ?? 1000;
      const ticket = parsed.data.avgTicket ?? 100;
      const missingConversion = full.findings.filter((f: any) => f.category === 'Conversión' && f.status === 'missing').length;
      const conservativeLeads = Math.round(visitors * 0.015);
      const baseLeads = Math.round(visitors * 0.025);
      const optimisticLeads = Math.round(visitors * 0.04);
      const scenarioFindings = [
        {
          id: 'growth-conservative',
          category: 'Escenario Conservador',
          title: `Conservador (1.5% conv.): ~${conservativeLeads} leads/mes (${(conservativeLeads * ticket).toLocaleString('es-ES')} € potencial bruto)`,
          status: 'found',
          detail: `Hipótesis con ${visitors.toLocaleString('es-ES')} visitas/mes y ticket medio de ${ticket.toLocaleString('es-ES')} €.`,
          evidence: 'Simulación matemática sobre parámetros introducidos por el usuario.',
          recommendation: 'Asegurar formulario visible, WhatsApp y CTA claro arriba del pliegue.',
          url: parsed.data.url,
        },
        {
          id: 'growth-base',
          category: 'Escenario Base',
          title: `Base tras corregir ${missingConversion} brecha(s) (2.5% conv.): ~${baseLeads} leads/mes (${(baseLeads * ticket).toLocaleString('es-ES')} €)`,
          status: missingConversion === 0 ? 'found' : 'missing',
          detail: `Corrigiendo las señales de conversión faltantes se reduce la fricción de captación.`,
          evidence: `${missingConversion} señal(es) de conversión faltantes detectadas en el HTML.`,
          recommendation: 'Implementar captación multicanal + medición en GA4.',
          url: parsed.data.url,
        },
        {
          id: 'growth-optimistic',
          category: 'Escenario Optimista',
          title: `Optimista con SEO + IA (4.0% conv.): ~${optimisticLeads} leads/mes (${(optimisticLeads * ticket).toLocaleString('es-ES')} €)`,
          status: 'missing',
          detail: 'Requiere optimización SEO técnica, velocidad móvil y seguimiento automatizado con IA.',
          evidence: 'Proyección condicional (no garantizada).',
          recommendation: 'Activar solución de respuesta rápida y automatización de seguimiento.',
          url: parsed.data.url,
        },
      ];
      return res.json({
        ...full,
        score: full.score,
        findings: scenarioFindings,
        executive: {
          headline: `Simulación de escenarios sobre ${visitors.toLocaleString('es-ES')} visitas/mes y ticket ${ticket.toLocaleString('es-ES')} €.`,
          categories: [
            { name: 'Conservador (1.5%)', score: 40, found: 1, total: 1 },
            { name: 'Base (2.5%)', score: 65, found: 1, total: 1 },
            { name: 'Optimista (4.0%)', score: 90, found: 1, total: 1 },
          ],
          priorities: scenarioFindings.map((f, i) => ({ rank: i + 1, title: f.title, recommendation: f.recommendation, category: f.category })),
          opportunities: [],
          evidenceLevel: 'Simulación explícita basada en supuestos declarados por el usuario',
        },
        coverage: 'Módulo 09: simulación de escenarios de crecimiento con supuestos explícitos.',
      });
    }

    // Try Gemini Hybrid AI Engine (also handles Module 07 deterministic financial guard)
    const aiResult = await runModuleDiagnosisWithGemini({
      moduleNumber: parsed.data.module,
      moduleTitle: config.title,
      url: parsed.data.url,
      company: full.company,
      lang: parsed.data.lang,
      baseFindings: full.findings,
      baseLimitations: full.limitations,
      financialData: userFinancialData,
      placesData,
    });

    if (aiResult) {
      const grouped: Record<string, { found: number; total: number }> = {};
      for (const finding of aiResult.findings) {
        const name = finding.category || 'General';
        grouped[name] ||= { found: 0, total: 0 };
        grouped[name].total++;
        if (finding.status === 'found') grouped[name].found++;
      }
      const categories = Object.entries(grouped)
        .map(([name, value]) => ({ name, score: Math.round((value.found / value.total) * 100), found: value.found, total: value.total }))
        .sort((a, b) => a.score - b.score);

      return res.json({
        ...full,
        score: aiResult.score,
        findings: aiResult.findings,
        aiPowered: aiResult.aiPowered,
        model: aiResult.model,
        executive: {
          headline: aiResult.headline,
          categories,
          priorities: aiResult.priorities,
          opportunities: aiResult.priorities.map((p) => ({ category: p.category, score: 0, message: p.recommendation })),
          evidenceLevel: aiResult.evidenceLevel,
        },
        coverage: `Módulo ${parsed.data.module} (${aiResult.model}): ${aiResult.findings.length} hallazgos analizados.`,
        limitations: aiResult.limitations,
      });
    }

    // Deterministic fallback when GEMINI_API_KEY is not configured
    if (parsed.data.module === '12') {
      const contactFound = full.findings.filter((f: any) => f.category === 'Conversión' && f.status === 'found').length;
      const readinessScore = Math.min(100, contactFound * 25 + 25);
      return res.json({
        ...full,
        score: readinessScore,
        aiPowered: false,
        executive: {
          headline: 'Evaluación de preparación para Asistente de Voz e IA conversacional.',
          categories: [{ name: 'Conversión y Voz', score: readinessScore, found: contactFound, total: 4 }],
          priorities: [{ rank: 1, title: 'Asistente IA Web y Voz activo', recommendation: 'Usa el botón "HABLAR CON BUSINESS X-RAY AI" para consultar este diagnóstico por voz o chat.', category: 'Voz y IA' }],
          opportunities: [{ category: 'Voz y IA', score: readinessScore, message: 'Conecta un proveedor SIP/telefonía solo cuando necesites llamadas entrantes automatizadas.' }],
          evidenceLevel: 'Señales de contacto web + Asistente IA integrado',
        },
        findings: full.findings.filter((f: any) => f.category === 'Conversión' || f.category === 'Acciones'),
        coverage: 'Módulo 12: evaluación de canales de contacto y asistente conversacional web.',
        limitations: [...full.limitations, 'Este resultado solo inspecciona canales de contacto detectables en HTML. El asistente web no presta servicio de telefonía; las llamadas requieren un proveedor externo.']
      });
    }

    let findings = config.categories ? full.findings.filter((finding: any) => config.categories!.includes(finding.category)) : full.findings;
    if (parsed.data.module === '09') findings = findings.filter((finding: any) => finding.status === 'missing').slice(0, 12);
    if (parsed.data.module === '10') findings = findings.filter((finding: any) => finding.status === 'missing').slice(0, 8);
    const verifiedFindings = findings.filter((finding: any) => finding.status !== 'limited');
    const score = verifiedFindings.length ? Math.round(verifiedFindings.filter((finding: any) => finding.status === 'found').length / verifiedFindings.length * 100) : 0;
    const grouped: Record<string, { found: number; total: number }> = {};
    for (const finding of verifiedFindings) { const name = finding.category || 'General'; grouped[name] ||= { found: 0, total: 0 }; grouped[name].total++; if (finding.status === 'found') grouped[name].found++; }
    const categories = Object.entries(grouped).map(([name, value]) => ({ name, score: Math.round(value.found / value.total * 100), found: value.found, total: value.total })).sort((a, b) => a.score - b.score);
    const priorities = findings.filter((finding: any) => finding.status === 'missing').slice(0, 6).map((finding: any, index: number) => ({ rank: index + 1, title: finding.title, recommendation: finding.recommendation, category: finding.category }));
    const limitations = [...full.limitations, `El módulo ${parsed.data.module} solo filtra señales públicas muestreadas; no evalúa integralmente esta área empresarial.`];
    res.json({ ...full, score, findings, limitations, executive: { headline: `${config.title}. Revisión limitada a evidencia observable del módulo ${parsed.data.module}.`, categories, priorities, opportunities: priorities.map((priority: any) => ({ category: priority.category, score: 0, message: priority.recommendation })), evidenceLevel: 'Public HTML / module-filtered evidence' }, coverage: `Módulo ${parsed.data.module}: ${findings.length} señales relacionadas de hasta 5 páginas públicas.` });
  } catch (error) { res.status((error as any)?.status || 502).json({ error: (error as Error).message || 'No se pudo ejecutar el módulo.' }); }
});

app.get('/api/ai/conversation', requireUser, async (req, res) => {
  const reportId = typeof req.query.reportId === 'string' ? req.query.reportId : '';
  if (reportId && !z.string().uuid().safeParse(reportId).success) return res.status(400).json({ error: 'Informe no válido.' });
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    const { rows } = reportId
      ? await pool!.query('SELECT role,message,created_at FROM ai_chat_messages WHERE user_id=$1 AND report_id=$2::uuid ORDER BY created_at ASC LIMIT 100', [userId, reportId])
      : await pool!.query('SELECT role,message,created_at FROM ai_chat_messages WHERE user_id=$1 AND report_id IS NULL ORDER BY created_at ASC LIMIT 100', [userId]);
    res.json({ messages: rows.map((row) => ({ role: row.role, text: row.message })) });
  } catch {
    res.status(500).json({ error: 'No se pudo cargar el historial del asistente.' });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  if (!(await distributedLimit(req, res, 'ai_chat', 25, 60))) return;
  const parsed = z.object({
    message: z.string().trim().min(1).max(2000),
    lang: z.enum(['es', 'de', 'en']).optional().default('es'),
    report: z.object({
      id: z.string().optional(),
      company: z.string().optional(),
      url: z.string().optional(),
      score: z.number().optional(),
      findings: z.array(z.any()).optional(),
      executive: z.any().optional(),
      limitations: z.array(z.string()).optional(),
    }).nullable().optional(),
    history: z.array(z.object({
      role: z.enum(['user', 'assistant']),
      text: z.string().trim().min(1).max(4000),
    })).max(10).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Mensaje no válido.' });
  if (parsed.data.report?.url) {
    try {
      const reportUrl = new URL(parsed.data.report.url);
      if (reportUrl.protocol !== 'https:') return res.status(400).json({ error: 'La URL del informe debe ser HTTPS.' });
    } catch { return res.status(400).json({ error: 'La URL del informe no es válida.' }); }
  }
  const result = await chatWithGeminiAssistant({
    message: parsed.data.message,
    lang: parsed.data.lang,
    report: parsed.data.report,
    history: parsed.data.history,
  });
  if (pool && req.cookies?.session) {
    try {
      const claims = jwt.verify(req.cookies.session, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sub: string; sid: string };
      const active = await pool.query('SELECT 1 FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.expires_at>NOW() AND u.email_verified=TRUE', [claims.sid, claims.sub]);
      if (active.rows.length) {
        const reportId = parsed.data.report?.id || null;
        await pool.query(
          `INSERT INTO ai_chat_messages(user_id,report_id,role,message)
           VALUES($1,$2,'user',$3),($1,$2,'assistant',$4)`,
          [claims.sub, reportId, parsed.data.message.slice(0, 4000), result.reply.slice(0, 4000)],
        );
      }
    } catch {
      // Chat remains usable if optional persistence fails.
    }
  }
  res.json(result);
});

app.post('/api/leads/consultation', async (req, res) => {
  if (!(await distributedLimit(req, res, 'consultation_lead', 10, 300))) return;
  const parsed = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().email().max(254),
    phone: z.string().trim().max(40).optional().default(''),
    company: z.string().trim().max(200).optional().default(''),
    website: z.string().trim().max(2048).optional().default(''),
    score: z.number().int().min(0).max(100).optional().default(0),
    selectedImprovements: z.array(z.string().max(200)).max(20).optional().default([]),
    notes: z.string().trim().max(2000).optional().default(''),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Revisa tu nombre y correo electrónico.' });

  const lead = parsed.data;
  if (!pool && !(process.env.RESEND_API_KEY && process.env.CONSULTATION_TO_EMAIL)) {
    return res.status(503).json({ error: 'El formulario de contacto no tiene un canal de almacenamiento o notificación configurado.' });
  }
  if (!process.env.RESEND_API_KEY || !process.env.CONSULTATION_TO_EMAIL) {
    return res.status(503).json({ error: 'El envío de consultas no está configurado. Inténtalo más tarde.' });
  }
  try {
    if (pool) {
      await pool.query(
        `INSERT INTO consultation_requests(name,email,phone,company,website,score,selected_improvements,notes)
         VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8)`,
        [lead.name, lead.email, lead.phone, lead.company, lead.website, lead.score, JSON.stringify(lead.selectedImprovements), lead.notes]
      );
    }
    const notifyTo = process.env.CONSULTATION_TO_EMAIL;
    if (process.env.RESEND_API_KEY && notifyTo) {
      const subjectLabel = (lead.company || lead.website || 'Consulta').replace(/[\r\n]+/g, ' ').slice(0, 160);
      await sendTransactionalEmail(
        notifyTo,
        `Nueva solicitud de mejora: ${subjectLabel} (${lead.score}/100)`,
        `<p><strong>Cliente:</strong> ${escapeHtml(lead.name)} (${escapeHtml(lead.email)}${lead.phone ? ` · ${escapeHtml(lead.phone)}` : ''})</p>
         <p><strong>Empresa:</strong> ${escapeHtml(lead.company || '-')}</p>
         <p><strong>Web:</strong> ${escapeHtml(lead.website || '-')} · <strong>Score:</strong> ${lead.score}/100</p>
         <p><strong>Mejoras seleccionadas:</strong> ${escapeHtml(lead.selectedImprovements.join(', ') || 'General')}</p>
         <p><strong>Notas:</strong> ${escapeHtml(lead.notes || '-')}</p>`
      );
    }
    res.status(201).json({ ok: true });
  } catch {
    res.status(500).json({ error: 'No se pudo registrar la solicitud.' });
  }
});
app.get('/api/reviews', async (_req, res) => {
  if (!pool) return res.json({ reviews: [] });
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS service_reviews (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      approved BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const { rows } = await pool.query(
      'SELECT name,rating,comment,created_at FROM service_reviews WHERE approved=TRUE ORDER BY created_at DESC LIMIT 20',
    );
    res.json({ reviews: rows });
  } catch {
    res.status(500).json({ error: 'No se pudieron cargar las opiniones.' });
  }
});
app.post('/api/reviews', async (req, res) => {
  if (!(await distributedLimit(req, res, 'service_review', 5, 300))) return;
  const parsed = z.object({
    name: z.string().trim().min(2).max(80),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(10).max(1000),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Introduce tu nombre y una opinión de al menos 10 caracteres.' });
  if (!pool) return res.status(503).json({ error: 'El servicio de opiniones no está disponible.' });
  try {
    await pool.query(
      `INSERT INTO service_reviews(name,rating,comment,approved)
       VALUES($1,$2,$3,FALSE)`,
      [parsed.data.name, parsed.data.rating, parsed.data.comment],
    );
    res.status(201).json({ ok: true, message: 'Opinión recibida. Se publicará después de revisión.' });
  } catch {
    res.status(500).json({ error: 'No se pudo registrar la opinión.' });
  }
});
app.post('/api/analyze', async (req, res) => {
  if (!(await distributedLimit(req, res, 'analyze', 8, 60))) return;
  const token = req.cookies?.session;
  if (token) {
    try { const user = jwt.verify(token, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sub: string; sid: string }; const active = await pool?.query('SELECT 1 FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.expires_at>NOW() AND u.email_verified=TRUE', [user.sid, user.sub]); if (!active?.rows.length) throw Object.assign(new Error('Revoked session'), { name: 'JsonWebTokenError' }); if (!ready(res) || !(await enforceAnalysisQuota(user.sub, res))) return; res.locals.analysisUser = user.sub; }
    catch (error) { if ((error as Error).name !== 'JsonWebTokenError' && (error as Error).name !== 'TokenExpiredError') return res.status(500).json({ error: 'No se pudo comprobar el límite del plan.' }); }
  }
  if (!res.locals.analysisReservation && !(await enforceGuestAnalysisQuota(req, res))) return;
  const original = res.end.bind(res); const chunks: Buffer[] = [];
  res.end = ((chunk?: any, ...args: any[]) => {
    if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const result = original(chunk, ...args);
    const userId = res.locals.analysisUser; let report: any = null;
    try { if (chunks.length) report = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { report = null; }
    const reservation = res.locals.analysisReservation as { id: string; userId?: string; bucketKey?: string; periodStart: string } | undefined;
    if (reservation) void finalizeAnalysisReservation(reservation, res.statusCode === 200 && Boolean(report?.id)).catch(() => console.error('Analysis quota finalization failed'));
    if (userId && res.statusCode === 200 && report?.id) void (async () => {
      const client = await pool!.connect();
      try {
        await client.query('BEGIN');
        const business = await client.query(`INSERT INTO businesses(user_id,name,website) VALUES($1,$2,$3) ON CONFLICT(user_id,website) DO UPDATE SET name=EXCLUDED.name RETURNING id`, [userId, report.company, new URL(report.url).origin]);
        await client.query(`INSERT INTO reports(id,business_id,user_id,status,payload,source_status,created_at,completed_at) VALUES($1,$2,$3,'completed',$4::jsonb,$5::jsonb,$6,NOW()) ON CONFLICT(id) DO NOTHING`, [report.id, business.rows[0].id, userId, JSON.stringify(report), JSON.stringify({ url: 'observed-public-website', checkedAt: report.createdAt }), report.createdAt]);
        await client.query('COMMIT');
      } catch { await client.query('ROLLBACK').catch(() => undefined); console.error('Analyzed report persistence failed'); }
      finally { client.release(); }
    })();
    return result;
  }) as typeof res.end;
  const parsedInput = z.object({
    url: z.string().url().max(2048).refine((value) => /^https:\/\//.test(value)),
    lang: z.enum(['es', 'de', 'en']).optional().default('es'),
  }).safeParse(req.body);
  if (!parsedInput.success) {
    await analyzeRequest(req, res);
    return;
  }
  try {
    const full = await analyzeUrl(parsedInput.data.url, req);
    let placesData: Array<Record<string, any>> | null = null;
    if (process.env.GOOGLE_PLACES_API_KEY && full.company) {
      try {
        placesData = await searchGooglePlaces(full.company, '', process.env.GOOGLE_PLACES_API_KEY);
      } catch {
        placesData = null;
      }
    }
    const aiResult = await runModuleDiagnosisWithGemini({
      moduleNumber: '11',
      moduleTitle: 'Diagnóstico Ejecutivo 360°',
      url: parsedInput.data.url,
      company: full.company,
      lang: parsedInput.data.lang,
      baseFindings: full.findings,
      baseLimitations: full.limitations,
      placesData,
    });
    if (aiResult) {
      const grouped: Record<string, { found: number; total: number }> = {};
      for (const finding of aiResult.findings) {
        const name = finding.category || 'General';
        grouped[name] ||= { found: 0, total: 0 };
        grouped[name].total++;
        if (finding.status === 'found') grouped[name].found++;
      }
      const categories = Object.entries(grouped)
        .map(([name, value]) => ({ name, score: Math.round((value.found / value.total) * 100), found: value.found, total: value.total }))
        .sort((a, b) => a.score - b.score);

      res.json({
        ...full,
        score: aiResult.score,
        findings: aiResult.findings,
        aiPowered: aiResult.aiPowered,
        model: aiResult.model,
        places: placesData,
        executive: {
          headline: aiResult.headline,
          categories,
          priorities: aiResult.priorities,
          opportunities: aiResult.priorities.map((p) => ({ category: p.category, score: 0, message: p.recommendation })),
          evidenceLevel: aiResult.evidenceLevel,
        },
        coverage: `Informe ejecutivo: ${aiResult.findings.length} hallazgos IA anclados a señales públicas muestreadas.`,
        limitations: [...aiResult.limitations, 'No es una auditoría 360° del negocio; la puntuación corresponde solo a las señales incluidas y la salida generativa puede ser inexacta.'],
      });
      return;
    }
    res.json({ ...full, aiPowered: false, places: placesData, limitations: [...full.limitations, 'No se generó síntesis de Gemini en esta solicitud; el resultado contiene solo señales públicas observadas.'] });
  } catch (error) {
    res.status((error as any)?.status || 502).json({ error: (error as Error).message || 'No se pudo analizar la página.' });
  }
});

const PLANS = {
  free: { name: 'Prueba gratis', price: 0, currency: 'EUR', interval: 'month', limit: 2, features: ['2 análisis al mes', 'Informe público básico', 'Exportación JSON'] },
  pro: { name: 'Pro', price: 19.99, currency: 'EUR', interval: 'month', limit: 30, priceEnv: 'STRIPE_PRICE_PRO', features: ['30 análisis al mes', '12 módulos con alcance limitado', 'Historial y exportación'] },
  business: { name: 'Business', price: 49.99, currency: 'EUR', interval: 'month', limit: 300, priceEnv: 'STRIPE_PRICE_BUSINESS', features: ['300 análisis al mes', 'Todos los módulos de revisión', 'Google, Places y Gemini según disponibilidad'] },
  enterprise: { name: 'Enterprise', price: 99.99, currency: 'EUR', interval: 'month', limit: 1000000, priceEnv: 'STRIPE_PRICE_ENTERPRISE', features: ['Análisis sin límite práctico', 'Todos los módulos', 'Asistencia personalizada'] },
};

app.get('/api/admin/overview', requireUser, async (_req, res) => {
  if (!ready(res)) return;
  const user = res.locals.user as { sub: string; email: string };
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!adminEmails.includes(user.email.toLowerCase())) {
    return res.status(403).json({ error: 'Acceso restringido a administradores.' });
  }
  try {
    await pool!.query(`CREATE TABLE IF NOT EXISTS consultation_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL, email TEXT NOT NULL,
      phone TEXT, company TEXT, website TEXT, score INTEGER,
      selected_improvements JSONB NOT NULL DEFAULT '[]'::jsonb, notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const [countsRes, usersRes, reportsRes, leadsRes] = await Promise.all([
      pool!.query(`SELECT
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM reports) AS reports,
        (SELECT COUNT(*)::int FROM businesses) AS businesses,
        (SELECT COUNT(*)::int FROM subscriptions WHERE plan <> 'free') AS paid_subscriptions,
        (SELECT COUNT(*)::int FROM consultation_requests) AS consultation_leads`),
      pool!.query(`SELECT u.id, u.email, u.name, u.company_name, u.email_verified, COALESCE(s.plan, 'free') AS plan, u.created_at
        FROM users u LEFT JOIN subscriptions s ON s.user_id = u.id
        ORDER BY u.created_at DESC LIMIT 30`),
      pool!.query(`SELECT r.id, r.user_id, u.email AS user_email, r.payload->>'company' AS company, r.payload->>'url' AS url, (r.payload->>'score')::int AS score, r.created_at
        FROM reports r LEFT JOIN users u ON u.id = r.user_id
        ORDER BY r.created_at DESC LIMIT 30`),
      pool!.query(`SELECT id, name, email, phone, company, website, score, selected_improvements, notes, created_at
        FROM consultation_requests ORDER BY created_at DESC LIMIT 30`),
    ]);
    res.json({
      counts: countsRes.rows[0],
      users: usersRes.rows,
      reports: reportsRes.rows,
      leads: leadsRes.rows,
    });
  } catch {
    res.status(500).json({ error: 'No se pudo consultar la base de datos de administración.' });
  }
});
app.get('/api/billing/plans', (_req, res) => res.json({ market: 'España y mercado hispanohablante piloto', currency: 'EUR', available: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PRO && process.env.STRIPE_PRICE_BUSINESS && process.env.STRIPE_PRICE_ENTERPRISE), plans: PLANS }));
app.post('/api/billing/checkout', requireUser, async (req, res) => {
  const parsed = z.enum(['pro', 'business', 'enterprise']).safeParse(req.body?.plan);
  if (!parsed.success) return res.status(400).json({ error: 'Plan no válido.' });
  const priceId = parsed.data === 'pro'
    ? process.env.STRIPE_PRICE_PRO
    : parsed.data === 'business'
      ? process.env.STRIPE_PRICE_BUSINESS
      : process.env.STRIPE_PRICE_ENTERPRISE;
  if (!priceId || !process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'El pago no está configurado. Faltan las claves y los precios de Stripe.' });
  if (!ready(res)) return;
  const user = res.locals.user as { sub: string; email: string };
  try {
    let customer = (await pool!.query('SELECT stripe_customer_id FROM billing_customers WHERE user_id=$1', [user.sub])).rows[0]?.stripe_customer_id;
    if (!customer) {
      const created = await stripeRequest(process.env.STRIPE_SECRET_KEY!, '/customers', 'POST', new URLSearchParams({ email: user.email, 'metadata[userId]': user.sub })); customer = created.id;
      await pool!.query('INSERT INTO billing_customers(user_id,stripe_customer_id) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET stripe_customer_id=EXCLUDED.stripe_customer_id', [user.sub, customer]);
    }
    const session = await stripeRequest(process.env.STRIPE_SECRET_KEY!, '/checkout/sessions', 'POST', new URLSearchParams({ mode: 'subscription', customer, 'line_items[0][price]': priceId, 'line_items[0][quantity]': '1', success_url: `${APP_URL}/?billing=success`, cancel_url: `${APP_URL}/?billing=cancel`, client_reference_id: user.sub, 'metadata[userId]': user.sub, 'subscription_data[metadata][userId]': user.sub, 'billing_address_collection': 'required', 'automatic_tax[enabled]': 'true', 'allow_promotion_codes': 'true' }));
    res.json({ url: session.url });
  } catch (error) { console.error('Checkout creation failed', error instanceof Error ? error.message : 'unknown error'); res.status(502).json({ error: error instanceof Error ? error.message : 'No se pudo abrir el pago.' }); }
});
app.post('/api/billing/portal', requireUser, async (_req, res) => {
  const user = res.locals.user as { sub: string };
  if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'La facturación no está configurada.' });
  try {
    const customer = (await pool!.query('SELECT stripe_customer_id FROM billing_customers WHERE user_id=$1', [user.sub])).rows[0]?.stripe_customer_id;
    if (!customer) return res.status(404).json({ error: 'Todavía no hay una suscripción para administrar.' });
    const session = await stripeRequest(process.env.STRIPE_SECRET_KEY!, '/billing_portal/sessions', 'POST', new URLSearchParams({ customer, return_url: `${APP_URL}/?billing=return` })); res.json({ url: session.url });
  } catch { res.status(502).json({ error: 'No se pudo abrir el portal de facturación.' }); }
});
app.get('/api/billing/status', requireUser, async (_req, res) => {
  const user = res.locals.user as { sub: string };
  try { const { rows } = await pool!.query('SELECT plan,status,current_period_end,cancel_at_period_end FROM subscriptions WHERE user_id=$1', [user.sub]); res.json({ subscription: rows[0] || { plan: 'free', status: 'free' } }); }
  catch { res.status(500).json({ error: 'No se pudo consultar la suscripción.' }); }
});

app.post('/api/providers/places/search', async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(160), location: z.string().trim().min(2).max(160) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Indica el nombre del negocio y la ciudad o el país.' });
  if (!process.env.GOOGLE_PLACES_API_KEY) return res.status(503).json({ error: 'La búsqueda pública necesita una clave de Google Places API (New).' });
  const token = req.cookies?.session;
  if (token) {
    try {
      const session = jwt.verify(token, sessionSecret, { issuer: 'business-x-ray', audience: 'business-x-ray-web' }) as { sub: string; sid: string };
      const active = await pool?.query('SELECT 1 FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.user_id=$2 AND s.expires_at>NOW() AND u.email_verified=TRUE', [session.sid, session.sub]);
      if (active?.rows.length) {
        const userRow = (await pool!.query('SELECT email FROM users WHERE id=$1', [session.sub])).rows[0];
        const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
        const isAdmin = adminEmails.includes(String(userRow?.email || '').toLowerCase());
        const paid = await pool!.query("SELECT 1 FROM subscriptions WHERE user_id=$1 AND plan IN ('pro','business','enterprise') AND status IN ('active','trialing')", [session.sub]);
        if (!isAdmin && !paid.rows.length) return res.status(403).json({ error: 'Google Places forma parte de los planes Pro, Business y Enterprise.' });
      }
    } catch (error) {
      if ((error as Error).name !== 'JsonWebTokenError' && (error as Error).name !== 'TokenExpiredError') return res.status(503).json({ error: 'No se pudo comprobar el plan para esta búsqueda.' });
    }
  }
  if (!(await distributedLimit(req, res, 'places', 10, 60))) return;
  try {
    const places = await searchGooglePlaces(parsed.data.name, parsed.data.location!, process.env.GOOGLE_PLACES_API_KEY); res.json({ provider: 'Google Places API (New)', retrievedAt: new Date().toISOString(), places });
  } catch (error) { res.status(502).json({ error: error instanceof Error ? error.message : 'No se pudo consultar Google Places.' }); }
});

app.get('/api/integrations/google/start', requireUser, requirePaidPlan, (_req, res) => {
  if (!process.env.TOKEN_ENCRYPTION_KEY) return res.status(503).json({ error: 'El cifrado seguro de tokens de Google no está configurado.' });
  try {
    const oauth = createGoogleOAuthClient(); const state = randomBytes(32).toString('base64url');
    res.cookie('google_oauth_state', state, { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/api/integrations/google', maxAge: 10 * 60 * 1000 });
    res.redirect(oauth.generateAuthUrl({ access_type: 'offline', prompt: 'consent', state, include_granted_scopes: true, scope: ['https://www.googleapis.com/auth/analytics.readonly', 'https://www.googleapis.com/auth/webmasters.readonly'] }));
  } catch { res.status(503).json({ error: 'Google OAuth no está configurado.' }); }
});
app.get('/api/integrations/google/callback', requireUser, async (req, res) => {
  try {
    const state = String(req.query.state || ''); const code = String(req.query.code || '');
    if (!code || !state || state !== req.cookies?.google_oauth_state) return res.status(400).send('No se pudo verificar la autorización de Google.');
    res.clearCookie('google_oauth_state', { path: '/api/integrations/google' });
    const userId = (res.locals.user as { sub: string }).sub;
    const userRow = (await pool!.query('SELECT email FROM users WHERE id=$1', [userId])).rows[0];
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
    const isAdmin = adminEmails.includes(String(userRow?.email || '').toLowerCase());
    const { rows: planRows } = await pool!.query("SELECT 1 FROM subscriptions WHERE user_id=$1 AND plan IN ('pro','business','enterprise') AND status IN ('active','trialing')", [userId]);
    if (!isAdmin && !planRows.length) return res.status(403).send('Se requiere una suscripción Pro, Business o Enterprise activa.');
    const oauth = createGoogleOAuthClient(); const { tokens } = await oauth.getToken(code);
    const old = (await pool!.query("SELECT refresh_token_ciphertext FROM integrations WHERE user_id=$1 AND provider='google'", [userId])).rows[0];
    const refresh = tokens.refresh_token || (old ? decryptRefreshToken(old.refresh_token_ciphertext) : null);
    if (!refresh) return res.redirect(`${APP_URL}/?google=reauthorize`);
    const ciphertext = encryptRefreshToken(refresh);
    await pool!.query(`INSERT INTO integrations(user_id,provider,refresh_token_ciphertext,scopes,connected_at) VALUES($1,'google',$2,$3,NOW()) ON CONFLICT(user_id,provider) DO UPDATE SET refresh_token_ciphertext=EXCLUDED.refresh_token_ciphertext,scopes=EXCLUDED.scopes,connected_at=NOW()`, [userId, ciphertext, tokens.scope || '']);
    res.redirect(`${APP_URL}/?google=connected`);
  } catch (error) { console.error('Google OAuth callback failed', error instanceof Error ? error.message : 'unknown error'); res.redirect(`${APP_URL}/?google=error`); }
});
app.get('/api/integrations/google/status', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try { const { rows } = await pool!.query("SELECT scopes,connected_at FROM integrations WHERE user_id=$1 AND provider='google'", [userId]); res.json({ connected: Boolean(rows.length), available: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.TOKEN_ENCRYPTION_KEY), connectedAt: rows[0]?.connected_at, scopes: rows[0]?.scopes?.split(' ') || [] }); }
  catch { res.status(500).json({ error: 'No se pudo comprobar la conexión.' }); }
});
app.delete('/api/integrations/google', requireUser, async (_req, res) => {
  const userId = (res.locals.user as { sub: string }).sub;
  try {
    const oauth = await getGoogleClient(userId); const token = oauth?.credentials.refresh_token;
    if (token) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token }) }).catch(() => undefined);
    await pool!.query("DELETE FROM integrations WHERE user_id=$1 AND provider='google'", [userId]); res.status(204).end();
  } catch { res.status(500).json({ error: 'No se pudo desconectar Google.' }); }
});
app.post('/api/business/authorized-data', requireUser, async (req, res) => {
  const parsed = z.object({ kind: z.enum(['financial','sales','conversion','operations']), payload: z.record(z.string(), z.unknown()).refine((value) => Object.keys(value).length <= 200), source: z.string().trim().min(2).max(300) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Tipo de dato, contenido o fuente no válidos.' });
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    await pool!.query(`INSERT INTO authorized_business_data(user_id,kind,payload,source,retrieved_at) VALUES($1,$2,$3::jsonb,$4,NOW()) ON CONFLICT(user_id,kind) DO UPDATE SET payload=EXCLUDED.payload,source=EXCLUDED.source,retrieved_at=NOW()`, [userId, parsed.data.kind, JSON.stringify(parsed.data.payload), parsed.data.source]);
    res.status(201).json({ saved: true, kind: parsed.data.kind, retrievedAt: new Date().toISOString(), source: parsed.data.source });
  } catch { res.status(500).json({ error: 'No se pudieron guardar los datos autorizados.' }); }
});
app.get('/api/business/authorized-data', requireUser, async (_req, res) => {
  try {
    const userId = (res.locals.user as { sub: string }).sub;
    const { rows } = await pool!.query('SELECT kind,payload,source,retrieved_at FROM authorized_business_data WHERE user_id=$1 ORDER BY retrieved_at DESC', [userId]);
    res.json({ data: rows });
  } catch { res.status(500).json({ error: 'No se pudieron consultar los datos autorizados.' }); }
});
app.get('/api/integrations/google/gsc/sites', requireUser, requirePaidPlan, async (_req, res) => {
  try { const oauth = await getGoogleClient((res.locals.user as { sub: string }).sub); if (!oauth) return res.status(409).json({ error: 'Conecta primero una cuenta Google.' }); const data = await google.searchconsole({ version: 'v1', auth: oauth }).sites.list(); res.json({ sites: data.data.siteEntry || [] }); }
  catch { res.status(502).json({ error: 'No se pudieron cargar las propiedades de Search Console.' }); }
});
app.post('/api/integrations/google/gsc/query', requireUser, requirePaidPlan, async (req, res) => {
  const parsed = z.object({ siteUrl: z.string().max(500).refine((value) => value.startsWith('sc-domain:') || /^https:\/\//.test(value)), startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), dimensions: z.array(z.enum(['query', 'page', 'country', 'device', 'date'])).max(2).default(['query']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Propiedad, rango de fechas y dimensiones no válidos.' });
  const startDate = new Date(`${parsed.data.startDate}T00:00:00Z`);
  const endDate = new Date(`${parsed.data.endDate}T00:00:00Z`);
  if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime()) || startDate.toISOString().slice(0, 10) !== parsed.data.startDate || endDate.toISOString().slice(0, 10) !== parsed.data.endDate || startDate > endDate || (endDate.getTime() - startDate.getTime()) / 86_400_000 > 500) return res.status(400).json({ error: 'El intervalo de Search Console debe ser válido y no superar 500 días.' });
  if (parsed.data.siteUrl.startsWith('sc-domain:') && !/^sc-domain:[A-Za-z0-9.-]+$/.test(parsed.data.siteUrl)) return res.status(400).json({ error: 'El identificador de dominio de Search Console no es válido.' });
  if (parsed.data.siteUrl.startsWith('https://')) { try { const siteUrl = new URL(parsed.data.siteUrl); if (siteUrl.username || siteUrl.password) return res.status(400).json({ error: 'La propiedad HTTPS no es válida.' }); } catch { return res.status(400).json({ error: 'La propiedad HTTPS no es válida.' }); } }
  try { const oauth = await getGoogleClient((res.locals.user as { sub: string }).sub); if (!oauth) return res.status(409).json({ error: 'Conecta primero una cuenta Google.' }); const { siteUrl, ...body } = parsed.data; const result = await google.searchconsole({ version: 'v1', auth: oauth }).searchanalytics.query({ siteUrl, requestBody: body }); res.json({ rows: result.data.rows || [], retrievedAt: new Date().toISOString(), source: 'Google Search Console' }); }
  catch { res.status(502).json({ error: 'No se pudieron consultar los datos de Search Console.' }); }
});
app.get('/api/integrations/google/ga/accounts', requireUser, requirePaidPlan, async (_req, res) => {
  try { const oauth = await getGoogleClient((res.locals.user as { sub: string }).sub); if (!oauth) return res.status(409).json({ error: 'Conecta primero una cuenta Google.' }); const result = await google.analyticsadmin({ version: 'v1beta', auth: oauth }).accountSummaries.list({ pageSize: 100 }); res.json({ accounts: result.data.accountSummaries || [] }); }
  catch { res.status(502).json({ error: 'No se pudieron cargar las propiedades de Analytics.' }); }
});
app.post('/api/integrations/google/ga/report', requireUser, requirePaidPlan, async (req, res) => {
  const parsed = z.object({ propertyId: z.string().regex(/^properties\/\d+$/), startDate: z.string().max(30), endDate: z.string().max(30), dimensions: z.array(z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,60}$/)).max(4).default(['date']), metrics: z.array(z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,60}$/)).min(1).max(5).default(['activeUsers']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Propiedad y periodo de Analytics no válidos.' });
  const datePattern = /^(\d{4}-\d{2}-\d{2}|today|yesterday|\d+daysAgo)$/;
  if (!datePattern.test(parsed.data.startDate) || !datePattern.test(parsed.data.endDate)) return res.status(400).json({ error: 'Las fechas de Analytics no tienen un formato admitido.' });
  try { const oauth = await getGoogleClient((res.locals.user as { sub: string }).sub); if (!oauth) return res.status(409).json({ error: 'Conecta primero una cuenta Google.' }); const result = await google.analyticsdata({ version: 'v1beta', auth: oauth }).properties.runReport({ property: parsed.data.propertyId, requestBody: { dateRanges: [{ startDate: parsed.data.startDate, endDate: parsed.data.endDate }], dimensions: parsed.data.dimensions.map((name) => ({ name })), metrics: parsed.data.metrics.map((name) => ({ name })), limit: '1000' } }); res.json({ report: result.data, retrievedAt: new Date().toISOString(), source: 'Google Analytics 4' }); }
  catch { res.status(502).json({ error: 'No se pudo consultar Google Analytics.' }); }
});

function legalPage(title: string, paragraphs: string[]) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — Business X-Ray</title><style>body{margin:0;font-family:Arial,sans-serif;background:#f7f9fc;color:#191c1e}main{max-width:760px;margin:48px auto;padding:32px;background:#fff;border:1px solid #c5c6ce;border-radius:12px}h1{color:#0f213e}p{line-height:1.7;color:#44474d}a{color:#2459e8}</style></head><body><main><h1>${title}</h1>${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}<p><a href="/">Volver a Business X-Ray</a></p></main></body></html>`;
}

app.get('/privacidad', (_req, res) => {
  res.type('html').send(legalPage('Política de privacidad', [
    'Business X-Ray procesa URL públicas, datos de cuenta y datos autorizados únicamente para proporcionar análisis, informes, historial y integraciones solicitadas.',
    'Las sesiones usan cookies HTTP-only. Los tokens de Google se almacenan cifrados y pueden revocarse desde Ajustes o eliminando la cuenta.',
    'Los datos financieros y las integraciones privadas requieren autorización del usuario. Las solicitudes de contacto se conservan para responder y gestionar soporte.',
    'Para ejercer exportación, eliminación o privacidad, contacta con joelvalere23@gmail.com.',
  ]));
});

app.get('/terminos', (_req, res) => {
  res.type('html').send(legalPage('Términos del servicio', [
    'Business X-Ray ofrece análisis de señales públicas y herramientas de información empresarial. Los resultados no constituyen auditoría financiera, jurídica, contable ni garantía de resultados.',
    'El usuario debe usar solamente datos y cuentas sobre los que tenga autorización. Las fuentes externas pueden cambiar o limitar la disponibilidad.',
    'Los planes y precios pueden estar sujetos a servicios externos y a la configuración vigente de Stripe.',
    'Para soporte o consultas legales contacta con joelvalere23@gmail.com.',
  ]));
});

app.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) return next(error);
  console.error('Unhandled API error', error instanceof Error ? error.name : 'unknown');
  res.status(500).json({ error: 'Error interno del servidor.' });
});

if (!process.env.VERCEL) app.listen(PORT, () => console.log(`Business X-Ray API listening on http://localhost:${PORT}`));
export default app;
