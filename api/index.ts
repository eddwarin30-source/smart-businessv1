import type { Request, Response } from 'express';
import app from '../server.ts';
import { isPostgresEnabled } from '../server/db.ts';
import { store } from '../server/store.ts';

export default async function handler(req: Request, res: Response) {
  try {
    await store.init();
    if (isPostgresEnabled()) {
      await store.refreshFromPostgres();
    }
    await new Promise<void>((resolve) => {
      res.on('finish', () => resolve());
      res.on('close', () => resolve());
      app(req, res);
    });
    if (isPostgresEnabled()) {
      await store.flush();
    }
  } catch (err) {
    console.error('Vercel handler error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  }
}
