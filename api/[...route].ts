import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/src/app.js';

// Disable Vercel's default body parser so Express json/urlencoded and Multer multipart streams work identically
export const config = {
  api: {
    bodyParser: false,
  },
};

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  app(req as never, res as never);
}
