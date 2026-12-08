const REQUIRED_COLUMNS = {
  categories: ['parent_id'],
  products: ['audience', 'purchase_price_dzd'],
  users: [
    'is_primary_admin',
    'created_by',
    'reset_code_hash',
    'reset_code_expires_at',
    'reset_code_attempts',
  ],
  order_items: ['unit_purchase_price_dzd'],
};

const schemaPromises = new WeakMap();

async function runSchemaCheck(db) {
  try {
    const { rows } = await db.query(
      `SELECT table_name, column_name
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name IN ('categories', 'products', 'users', 'order_items')`
    );

    if (!Array.isArray(rows) || rows.length === 0) {
      return;
    }

    const existingByTable = new Map();
    for (const row of rows) {
      if (!existingByTable.has(row.table_name)) {
        existingByTable.set(row.table_name, new Set());
      }
      existingByTable.get(row.table_name).add(row.column_name);
    }

    const missing = [];
    for (const [table, cols] of Object.entries(REQUIRED_COLUMNS)) {
      const existing = existingByTable.get(table);
      if (!existing) continue;
      for (const col of cols) {
        if (!existing.has(col)) {
          missing.push(`${table}.${col}`);
        }
      }
    }

    if (missing.length === 0) {
      return;
    }

    // Serialize any actual DDL across serverless/multi-process workers via advisory lock
    const missingSet = new Set(missing);
    const statements = [];
    if (missingSet.has('categories.parent_id')) {
      statements.push(
        'ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL'
      );
    }
    if (missingSet.has('products.audience')) {
      statements.push(
        "ALTER TABLE products ADD COLUMN IF NOT EXISTS audience VARCHAR(30) NOT NULL DEFAULT 'woman'"
      );
    }
    if (missingSet.has('products.purchase_price_dzd')) {
      statements.push(
        'ALTER TABLE products ADD COLUMN IF NOT EXISTS purchase_price_dzd INTEGER NOT NULL DEFAULT 0'
      );
    }
    if (missingSet.has('users.is_primary_admin')) {
      statements.push(
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE',
        'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_primary_admin ON users (is_primary_admin) WHERE is_primary_admin = TRUE'
      );
    }
    if (missingSet.has('users.created_by')) {
      statements.push(
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL'
      );
    }
    if (missingSet.has('users.reset_code_hash')) {
      statements.push('ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_code_hash TEXT');
    }
    if (missingSet.has('users.reset_code_expires_at')) {
      statements.push(
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_code_expires_at TIMESTAMPTZ'
      );
    }
    if (missingSet.has('users.reset_code_attempts')) {
      statements.push(
        'ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_code_attempts INTEGER NOT NULL DEFAULT 0'
      );
    }
    if (missingSet.has('order_items.unit_purchase_price_dzd')) {
      statements.push(
        'ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_purchase_price_dzd INTEGER NOT NULL DEFAULT 0'
      );
    }

    if (typeof db.connect === 'function') {
      const client = await db.connect();
      try {
        await client.query('SELECT pg_advisory_lock(8842101)');
        for (const sql of statements) {
          await client.query(sql);
        }
      } finally {
        await client.query('SELECT pg_advisory_unlock(8842101)').catch(() => {});
        client.release();
      }
    } else {
      for (const sql of statements) {
        await db.query(sql);
      }
    }
  } catch {
    // Non-fatal if DB permissions restrict DDL or minimal mock DB is used in tests
  }
}

export function ensureAppSchema(db) {
  if (!db || db.isMock) {
    return Promise.resolve();
  }
  let promise = schemaPromises.get(db);
  if (!promise) {
    promise = runSchemaCheck(db);
    schemaPromises.set(db, promise);
  }
  return promise;
}
