import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { minimizeForAI, runReceptionistChat, runTriageAgent } from '../server/gemini.ts';
import { hashPassword, maskContact, normalizeContact, verifyPassword } from '../server/store.ts';
import { BENCHMARK_CASES_V2 } from '../shared/types.ts';

describe('PDPA & Security Helpers', () => {
  it('redacts Thai ID, phone, and email before sending to AI', () => {
    const raw = 'ติดต่อ 081-234-5678 อีเมล user@example.com เลขบัตร 1100500123456';
    const clean = minimizeForAI(raw);
    assert.equal(clean.includes('081-234-5678'), false);
    assert.equal(clean.includes('user@example.com'), false);
    assert.equal(clean.includes('1100500123456'), false);
  });

  it('normalizes and masks contact values', () => {
    assert.equal(normalizeContact(' 081-234-5678 '), '0812345678');
    assert.equal(maskContact('warinya@example.com'), 'wa***@example.com');
    assert.equal(maskContact('0812345678'), '08****78');
  });

  it('hashes and verifies admin passwords securely', () => {
    const { hash, salt } = hashPassword('MySecurePass123');
    assert.equal(verifyPassword('MySecurePass123', hash, salt), true);
    assert.equal(verifyPassword('WrongPass', hash, salt), false);
  });
});

describe('Mock AI Fallback (without GEMINI_API_KEY)', () => {
  let prevKey: string | undefined;

  before(() => {
    prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
  });

  after(() => {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('classifies key benchmark pillars and enforces human_review_required', async () => {
    const accounting = await runTriageAgent(BENCHMARK_CASES_V2[0].text, 'UNSURE');
    assert.equal(accounting.primary_category, 'ACCOUNTING');
    assert.equal(accounting.human_review_required, true);

    const tax = await runTriageAgent('วางแผนภาษีจากกำไรสะสมและเงินปันผล', 'UNSURE');
    assert.equal(tax.primary_category, 'TAX');

    const legal = await runTriageAgent('ต้องการร่างสัญญาจ้างพัฒนาเว็บไซต์', 'UNSURE');
    assert.equal(legal.primary_category, 'LEGAL');

    const academy = await runTriageAgent('ต้องการเรียนทำเว็บไซต์ด้วย AI', 'UNSURE');
    assert.equal(academy.primary_category, 'ACADEMY');
  });

  it('returns polite receptionist reply and draft suggestion', async () => {
    const res = await runReceptionistChat(
      [{ role: 'user', text: 'ขายออนไลน์ ยอดโอนไม่ตรงยอดขาย ควรเริ่มบริการไหน' }],
      [],
    );
    assert.ok(res.reply.length > 10);
    assert.ok(res.draft !== null);
    assert.equal(res.draft?.selected_category, 'ACCOUNTING');
  });
});
