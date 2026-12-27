import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'warinya-api-test-'));
process.env.DATA_DIR = tempDataDir;
process.env.VERCEL = '1'; // prevent server.ts from calling app.listen() on import
process.env.ADMIN_PASSCODE = 'test-passcode-999';
delete process.env.GEMINI_API_KEY;

let server: http.Server;
let baseUrl = '';

async function requestJson(
  urlPath: string,
  options?: { method?: string; body?: unknown; token?: string },
): Promise<{ status: number; data: Record<string, unknown> }> {
  const headers: Record<string, string> = {};
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method: options?.method ?? 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, data };
}

describe('WARINYA API Integration Tests', () => {
  before(async () => {
    const mod = await import('../server.ts');
    const app = mod.default;
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  });

  it('serves /health and /api/v1/services', async () => {
    const health = await requestJson('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const services = await requestJson('/api/v1/services');
    assert.equal(services.status, 200);
    assert.equal(Array.isArray(services.data.pillars), true);
    assert.equal((services.data.pillars as unknown[]).length, 5);
  });

  it('enforces PDPA acceptance and idempotency on POST /api/v1/requests', async () => {
    const noPdpa = await requestJson('/api/v1/requests', {
      method: 'POST',
      body: {
        name: 'ผู้ทดสอบ',
        contact_type: 'LINE',
        contact_value: '@testline',
        selected_category: 'TAX',
        original_detail: 'ต้องการวางแผนภาษีนิติบุคคลประจำปี',
        privacy_accepted: false,
        idempotency_key: 'idem-key-0001',
      },
    });
    assert.equal(noPdpa.status, 400);

    const validPayload = {
      name: 'ผู้ทดสอบ',
      contact_type: 'LINE',
      contact_value: '@testline',
      selected_category: 'TAX',
      original_detail: 'ต้องการวางแผนภาษีนิติบุคคลประจำปี',
      privacy_accepted: true,
      idempotency_key: 'idem-key-0001',
    };
    const created = await requestJson('/api/v1/requests', { method: 'POST', body: validPayload });
    assert.equal(created.status, 201);
    assert.equal(created.data.duplicate, false);
    assert.match(String(created.data.ref_code), /^WR-\d{4}-\d{5}$/);

    const dup = await requestJson('/api/v1/requests', { method: 'POST', body: validPayload });
    assert.equal(dup.status, 200);
    assert.equal(dup.data.duplicate, true);
    assert.equal(dup.data.ref_code, created.data.ref_code);
  });

  it('enforces auth and RBAC on admin endpoints', async () => {
    const unauth = await requestJson('/api/v1/admin/dashboard');
    assert.equal(unauth.status, 401);

    const staffLogin = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: { name: 'Staff', role: 'STAFF', password: 'test-passcode-999' },
    });
    assert.equal(staffLogin.status, 200);
    const staffToken = String(staffLogin.data.token);

    const staffAudit = await requestJson('/api/v1/admin/audit', { token: staffToken });
    assert.equal(staffAudit.status, 403);

    const ownerLogin = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: { name: 'Owner', role: 'OWNER', password: 'test-passcode-999' },
    });
    assert.equal(ownerLogin.status, 200);
    const ownerToken = String(ownerLogin.data.token);

    const ownerAudit = await requestJson('/api/v1/admin/audit', { token: ownerToken });
    assert.equal(ownerAudit.status, 200);
    assert.equal(Array.isArray(ownerAudit.data.items), true);
  });
});
