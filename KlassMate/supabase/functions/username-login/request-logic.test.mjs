import assert from 'node:assert/strict';
import test from 'node:test';

import { clientIp, isSupportedAuthMethod, preflightResponse } from './request-logic.ts';

test('OPTIONS preflight succeeds with CORS headers before auth middleware', () => {
  const response = preflightResponse('OPTIONS');
  assert.ok(response);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
  assert.equal(response.headers.get('access-control-allow-headers'), 'authorization, x-client-info, apikey, content-type');
});

test('POST is the only supported authentication method', () => {
  assert.equal(isSupportedAuthMethod('POST'), true);
  assert.equal(isSupportedAuthMethod('GET'), false);
  assert.equal(isSupportedAuthMethod('PUT'), false);
  assert.equal(preflightResponse('GET'), null);
});

test('client IP prefers Supabase edge headers and avoids forwarded spoof prefixes', () => {
  assert.equal(clientIp(new Request('https://example.test', { headers: { 'cf-connecting-ip': '203.0.113.9', 'x-real-ip': '198.51.100.5' } })), '203.0.113.9');
  assert.equal(clientIp(new Request('https://example.test', { headers: { 'x-real-ip': '198.51.100.5' } })), '198.51.100.5');
  assert.equal(clientIp(new Request('https://example.test', { headers: { 'x-forwarded-for': '192.0.2.10, 198.51.100.7' } })), '198.51.100.7');
  assert.equal(clientIp(new Request('https://example.test')), 'unknown');
});
