# WARINYA — Smart Business & Customer Management

แพลตฟอร์มดิจิทัล 5 เสาหลักธุรกิจ (**Accounting**, **Tax Advisory**, **Legal Services**, **Academy**, **Digital & Website Solutions**) พร้อม AI Receptionist และระบบคัดกรองคำขอแบบ Human-in-the-Loop (วารินทร์ญา By อ.อิ๊ด)

## Features

- **5 Business Pillars & Knowledge Base:** หน้าเว็บแสดงรายละเอียดบริการและคลังความรู้ที่เผยแพร่แล้ว
- **AI Receptionist & Triage:** ผู้ช่วยต้อนรับ AI พร้อม **Mock AI Fallback** เมื่อไม่ได้ตั้งค่า `GEMINI_API_KEY`
- **PDPA & Security:** Redact ข้อมูลส่วนบุคคลก่อนส่งให้ AI (`minimizeForAI`), บังคับรับทราบ PDPA, `idempotency_key` ป้องกันส่งซ้ำ, Contact Masking สำหรับสิทธิ์ `STAFF`, และ Audit Log สำหรับ `OWNER`
- **Admin Console (`/admin`):** ตรวจสอบคำขอ, Human-in-the-Loop Review (พร้อม Optimistic Locking), จัดการ Follow-up Tasks, Knowledge Base, AI Benchmark (20 เคส) และส่งออก CSV (`/api/v1/admin/export`)
- **Dual Storage:** รองรับ **PostgreSQL** (`DATABASE_URL`) และ **JSON File** (`.data/warinya-mvp.json` หรือ `DATA_DIR`)

## Prerequisites

- Node.js 22+

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
   *(On Windows PowerShell if script execution is restricted, use `npm.cmd install`)*

2. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   - Leave `GEMINI_API_KEY=` blank to run in **Mock AI Mode** for offline/UI testing.
   - Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-2.5-flash`) to use the live Gemini API.
   - Set `ADMIN_PASSCODE` for `/admin` (or leave blank to configure on first run in `/admin`).
   - Optionally set `DATABASE_URL` to persist data to PostgreSQL.

3. Start development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (and `http://localhost:3000/admin` for Admin Console).

## Deploy on Railway (with PostgreSQL)

1. Create a new Railway project from this GitHub repo (`railway.json` is preconfigured).
2. Add a **PostgreSQL** database in Railway and link `DATABASE_URL` to the app service.
3. Set `NODE_ENV=production`, `ADMIN_PASSCODE`, and optionally `GEMINI_API_KEY` / `GEMINI_MODEL`.
4. Generate a public domain under **Settings → Networking** and verify `/health`.

## Verification & Production Build

```bash
npm run lint    # TypeScript check
npm test        # Unit & API integration tests
npm run build   # Build client (dist/) and server bundle (dist/server.mjs)
npm start       # Run production server (node dist/server.mjs)
```
