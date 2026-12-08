import pg from 'pg';
import { createMockPool } from './mockPool.js';

const { Pool } = pg;

let pool = null;
let mockFallback = null;

function shouldUseSsl(connectionString) {
  if (process.env.PGSSLMODE === 'require' || process.env.PGSSL === 'true') {
    return true;
  }
  return typeof connectionString === 'string' && /sslmode=require/i.test(connectionString);
}

function getMockPool() {
  if (!mockFallback) {
    console.warn('[Server] PostgreSQL not configured — using seeded in-memory fallback database');
    mockFallback = createMockPool();
  }
  return mockFallback;
}

export function getPool() {
  if (mockFallback) return mockFallback;

  if (!pool) {
    const connectionString = process.env.DATABASE_URL || null;

    try {
      if (connectionString) {
        const useSsl = shouldUseSsl(connectionString);
        pool = new Pool({
          connectionString,
          max: 10,
          connectionTimeoutMillis: 15000,
          ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        });
      } else if (process.env.PGHOST) {
        const useSsl = shouldUseSsl(null);
        pool = new Pool({
          host: process.env.PGHOST,
          port: Number(process.env.PGPORT || 5432),
          user: process.env.PGUSER || 'postgres',
          password: process.env.PGPASSWORD || '',
          database: process.env.PGDATABASE || 'yasmine_beaute',
          max: 10,
          connectionTimeoutMillis: 15000,
          ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        });
      } else {
        return getMockPool();
      }

      pool.on('error', (err) => {
        console.error('Unexpected error on idle PostgreSQL client:', err);
      });
    } catch (err) {
      console.warn('[Server] PostgreSQL unavailable:', err?.message || err);
      return getMockPool();
    }
  }
  return pool;
}

export async function checkDbHealth(db = getPool()) {
  const { rows } = await db.query('SELECT 1 AS ok');
  return rows?.[0]?.ok === 1;
}
