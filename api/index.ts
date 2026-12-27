import type { Request, Response } from 'express';
import app from '../server.ts';
import { store } from '../server/store.ts';

export default async function handler(req: Request, res: Response) {
  await store.init();
  return app(req, res);
}
