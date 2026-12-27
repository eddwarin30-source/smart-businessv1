# WARINYA — Smart Business & Customer Management

แพลตฟอร์มดิจิทัล 5 เสาหลักธุรกิจ (Accounting, Tax Advisory, Legal Services, Academy, Digital & Website Solutions) พร้อม AI Receptionist และระบบคัดกรองคำขอแบบ Human-in-the-Loop (วารินทร์ญา By อ.อิ๊ด)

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

3. Start development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (and `http://localhost:3000/admin` for Admin Console).

## Verification & Production Build

```bash
npm run lint    # TypeScript check
npm test        # Unit tests (PDPA redaction, auth hashing, Mock AI)
npm run build   # Build client (dist/) and server bundle (dist/server.mjs)
npm start       # Run production server (node dist/server.mjs)
```
