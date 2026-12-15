import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeUrl } from './analyze-site.mjs';

test('rejects HTTP URLs', async () => {
  await assert.rejects(() => analyzeUrl('http://example.com'), (error) => error.status === 400);
});

test('rejects private IP URLs', async () => {
  await assert.rejects(() => analyzeUrl('https://127.0.0.1'), (error) => error.status === 400);
});

test('analyzes a public HTTPS page and returns traceable findings', async () => {
  const report = await analyzeUrl('https://example.com/');
  assert.equal(report.url, 'https://example.com/');
  assert.equal(report.id.length, 36);
  assert.ok(report.findings.length > 0);
  assert.ok(report.limitations.length >= 3);
  assert.ok(report.pages.includes(report.url));
  assert.ok(report.findings.every((finding) => report.pages.includes(finding.url) || finding.url.startsWith('https://example.com/')));
  assert.ok(Boolean(report.executive));
  assert.ok(report.executive.categories.length > 0);
  assert.ok(report.sources);
});
