import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runSqlFile(client, filename) {
  const sql = (await fs.readFile(path.join(__dirname, filename), 'utf8')).replace(/^\uFEFF/, '');
  await client.query(sql);
}

/**
 * Idempotent boot-time initialization for a provisioned (empty) database:
 * applies schema.sql and seed.sql only when the tables do not exist yet.
 * Never touches existing users (no admin deletion, no demo-user upsert).
 * Returns true when the schema was applied, false when it already existed.
 */
export async function ensureDatabaseInitialized(connectionString) {
  const sslEnabled =
    process.env.PGSSLMODE === 'require' ||
    process.env.PGSSL === 'true' ||
    (typeof connectionString === 'string' && /sslmode=require/i.test(connectionString));
  const clientConfig = connectionString
    ? {
        connectionString,
        connectionTimeoutMillis: 10000,
        ...(sslEnabled ? { ssl: { rejectUnauthorized: false } } : {}),
      }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || '',
        database: process.env.PGDATABASE || 'yasmine_beaute',
        connectionTimeoutMillis: 10000,
        ...(sslEnabled ? { ssl: { rejectUnauthorized: false } } : {}),
      };
  const client = new Client(clientConfig);
  await client.connect();

  try {
    const { rows } = await client.query("SELECT to_regclass('public.wilayas') AS existing");
    if (rows[0]?.existing) {
      return false;
    }

    console.log('[Server] Empty PostgreSQL database detected — running schema.sql...');
    await runSqlFile(client, 'schema.sql');

    await client.query(`
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL;
      CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);
      ALTER TABLE products ADD COLUMN IF NOT EXISTS audience VARCHAR(30) NOT NULL DEFAULT 'woman';
      CREATE INDEX IF NOT EXISTS idx_products_audience ON products (audience);
      CREATE INDEX IF NOT EXISTS idx_products_brand ON products (brand);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_primary_admin ON users (is_primary_admin) WHERE is_primary_admin = TRUE;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS purchase_price_dzd INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_purchase_price_dzd INTEGER NOT NULL DEFAULT 0;
    `);

    console.log('[Server] Running seed.sql (58 wilayas, categories, products, promo codes)...');
    await runSqlFile(client, 'seed.sql');

    return true;
  } finally {
    await client.end();
  }
}

async function initDatabase() {
  const sslEnabled =
    process.env.PGSSLMODE === 'require' || process.env.PGSSL === 'true';

  const clientConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ...(sslEnabled ? { ssl: { rejectUnauthorized: false } } : {}),
      }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || '',
        database: process.env.PGDATABASE || 'yasmine_beaute',
        ...(sslEnabled ? { ssl: { rejectUnauthorized: false } } : {}),
      };

  console.log(
    `Connecting to PostgreSQL at ${clientConfig.host || 'DATABASE_URL'}:${clientConfig.port || 5432}...`
  );
  const client = new Client(clientConfig);
  await client.connect();

  try {
    const schemaSql = (await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8')).replace(
      /^\uFEFF/,
      ''
    );
    console.log('Running schema.sql...');
    await client.query(schemaSql);

    await client.query(`
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL;
      CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);
      ALTER TABLE products ADD COLUMN IF NOT EXISTS audience VARCHAR(30) NOT NULL DEFAULT 'woman';
      CREATE INDEX IF NOT EXISTS idx_products_audience ON products (audience);
      CREATE INDEX IF NOT EXISTS idx_products_brand ON products (brand);
    `);

    const seedSql = (await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8')).replace(
      /^\uFEFF/,
      ''
    );
    console.log('Running seed.sql (58 wilayas, categories, products, promo codes)...');
    await client.query(seedSql);

    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_primary_admin ON users (is_primary_admin) WHERE is_primary_admin = TRUE;
      DELETE FROM users WHERE role = 'admin' OR is_primary_admin = TRUE;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS purchase_price_dzd INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_purchase_price_dzd INTEGER NOT NULL DEFAULT 0;
    `);

    const clientHash = await bcrypt.hash('Client123!', 10);

    await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_primary_admin, wilaya_code, commune, address)
       VALUES ($1, $2, $3, $4, 'customer', FALSE, '16', 'Bab Ezzouar', 'Cité 05 Juillet, Bt B')
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, role = 'customer', is_primary_admin = FALSE`,
      ['Amina Benali', 'amina@example.dz', '0661987654', clientHash]
    );

    console.log('PostgreSQL database initialized successfully!');
    console.log('Admins: 0 seeded (claim the first Primary Admin account at /admin)');
    console.log('Demo Client: amina@example.dz / Client123!');
  } finally {
    await client.end();
  }
}

// Only run the full env-configured reset when executed directly (npm run db:init).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  dotenv.config();
  initDatabase().catch((err) => {
    console.error('Failed to initialize PostgreSQL database:', err.message);
    process.exit(1);
  });
}
