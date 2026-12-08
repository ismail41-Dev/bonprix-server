import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { ensureDatabaseInitialized } from './db/init.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const portArg = process.argv.find((arg) => arg.startsWith('--port='));
const port = Number(
  (portArg ? portArg.slice('--port='.length) : null) || process.env.PORT || 4000
);

if (process.env.DATABASE_URL || process.env.PGHOST) {
  try {
    const initialized = await ensureDatabaseInitialized(process.env.DATABASE_URL || null);
    if (initialized) {
      console.log('[Server] Fresh PostgreSQL database initialized with schema and seed data');
    }
  } catch (err) {
    console.error('[Server] Database initialization failed:', err?.message || err);
  }
}

const app = createApp();

app.listen(port, '0.0.0.0', () => {
  console.log(`BON PRIX server running on http://localhost:${port}`);
});
