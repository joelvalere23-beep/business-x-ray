import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { createCipheriv, randomBytes } from 'node:crypto';
import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  console.log('DATABASE_URL is not configured. Persistent account and report features remain disabled.');
  process.exit(0);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: true },
});

try {
  const sql = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
  // Securely migrate legacy plaintext Google refresh tokens before the schema removes that column.
  const legacyColumn = await pool.query("SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='google_refresh_token'");
  if (legacyColumn.rowCount) {
    const legacy = await pool.query('SELECT id,google_refresh_token FROM users WHERE google_refresh_token IS NOT NULL');
    if (legacy.rows.length) {
      const keyText = process.env.TOKEN_ENCRYPTION_KEY || '';
      const key = Buffer.from(keyText, 'base64');
      if (key.length !== 32) throw new Error('Legacy Google tokens exist. Set TOKEN_ENCRYPTION_KEY (32 bytes, base64) before database initialization.');
      await pool.query(`CREATE TABLE IF NOT EXISTS integrations (user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, provider TEXT NOT NULL, refresh_token_ciphertext TEXT NOT NULL, scopes TEXT NOT NULL DEFAULT '', connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(user_id,provider))`);
      for (const row of legacy.rows) {
        const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key, iv);
        const ciphertext = Buffer.concat([cipher.update(row.google_refresh_token, 'utf8'), cipher.final()]);
        const packed = `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${ciphertext.toString('base64url')}`;
        await pool.query("INSERT INTO integrations(user_id,provider,refresh_token_ciphertext) VALUES($1,'google',$2) ON CONFLICT(user_id,provider) DO NOTHING", [row.id, packed]);
      }
    }
  }
  await pool.query(sql);
  console.log('Database schema initialized successfully.');
} finally {
  await pool.end();
}
