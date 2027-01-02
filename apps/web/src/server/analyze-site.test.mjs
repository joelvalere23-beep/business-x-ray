import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeUrl, isPublicAddress } from './analyze-site.mjs';

test('blocks reserved and private IPv4/IPv6 ranges while allowing public addresses', () => {
  for (const address of ['0.0.0.0', '10.0.0.1', '127.0.0.1', '169.254.10.1', '172.16.0.1', '192.0.0.1', '192.0.2.10', '198.51.100.8', '203.0.113.7', '224.0.0.1', '::', '::1', 'fc00::1', 'fe80::1', '2001:db8::1', '::ffff:127.0.0.1', '[::1]', '[::ffff:127.0.0.1]']) {
    assert.equal(isPublicAddress(address), false, `${address} must not be public`);
  }
  for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) {
    assert.equal(isPublicAddress(address), true, `${address} should be public`);
  }
});

test('rejects HTTP URLs', async () => {
  await assert.rejects(() => analyzeUrl('http://example.com'), (error) => error.status === 400);
});

test('rejects private IP URLs', async () => {
  await assert.rejects(() => analyzeUrl('https://127.0.0.1'), (error) => error.status === 400);
});

test('analyzes a public HTTPS page and returns traceable, conservative coverage findings', async () => {
  const report = await analyzeUrl('https://example.com/');
  assert.equal(report.url, 'https://example.com/');
  assert.equal(report.id.length, 36);
  assert.ok(report.findings.length > 0);
  assert.ok(report.limitations.length >= 3);
  assert.ok(report.pages.includes(report.url));
  assert.ok(report.findings.every((finding) => report.pages.includes(finding.url) || finding.url.startsWith('https://example.com') || finding.url.startsWith('https://www.googleapis.com/')));
  assert.ok(Boolean(report.executive));
  assert.ok(report.executive.categories.length > 0);
  assert.ok(report.sources);
  if (!report.sources.pageSpeed) assert.equal(report.findings.find((finding) => finding.id === 'pagespeed-unavailable')?.status, 'limited');
  assert.match(report.limitations[0], /no es una medida de salud/i);
  assert.ok(report.findings.some((finding) => finding.status === 'limited'));
  assert.ok(report.executive.categories.every((category) => category.total > 0));
});
