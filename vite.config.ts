import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Dev-server middleware that appends each Power Age calculation to a local JSONL
// log file so you can read a running history of results.
const LOG_FILE = path.resolve(__dirname, 'power-age-log.jsonl');

function powerAgeLogger() {
  return {
    name: 'power-age-logger',
    configureServer(server) {
      server.middlewares.use('/api/log-power-age', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
          try {
            const data = JSON.parse(body || '{}');
            const record = { ts: new Date().toISOString(), ...data };
            fs.appendFileSync(LOG_FILE, JSON.stringify(record) + '\n');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 400;
            res.end('Bad Request');
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), powerAgeLogger()],
});
