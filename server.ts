import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiApp } from './server/src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localEnvPath = path.resolve(__dirname, '.env.local');
const baseEnvPath = path.resolve(__dirname, '.env');

if (process.env.NODE_ENV !== 'production') {
  if (fs.existsSync(localEnvPath)) {
    dotenv.config({ path: localEnvPath, override: true });
  }
  if (fs.existsSync(baseEnvPath)) {
    dotenv.config({ path: baseEnvPath });
  }
} else {
  if (fs.existsSync(baseEnvPath)) {
    dotenv.config({ path: baseEnvPath, override: false });
  }
  if (fs.existsSync(localEnvPath)) {
    dotenv.config({ path: localEnvPath, override: false });
  }
}

async function startServer(): Promise<void> {
  const app = createApiApp();
  const httpServer = http.createServer(app);
  httpServer.requestTimeout = 90000;
  httpServer.headersTimeout = 65000;

  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || '3000');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    const vite = await createViteServer({
      plugins: enableHmr
        ? []
        : [
            {
              name: 'lifebridge-disable-vite-ws-client',
              apply: 'serve',
              enforce: 'post',
              transform(code, id) {
                const cleanId = id.split('?')[0].replace(/\\/g, '/');
                if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
                  return {
                    code: code.replace(
                      'transport.connect(createHMRHandler(handleMessage));',
                      '/* Vite HMR WebSocket disabled in proxied preview */',
                    ),
                    map: null,
                  };
                }
                return null;
              },
            },
          ],
      server: {
        middlewareMode: true,
        hmr: enableHmr ? true : false,
        ws: enableHmr ? { server: httpServer } : false,
        watch: enableHmr ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath, { index: false }));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          next();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(
      `LifeBridge AI server listening on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`,
    );
  });
}

startServer().catch((err) => {
  console.error(
    'Failed to start LifeBridge AI server:',
    err instanceof Error ? err.message : 'Unknown error',
  );
  process.exit(1);
});
