-- Yasmine Beauté — Algerian Cosmetics E-Commerce PostgreSQL Schema
-- Requires PostgreSQL 14+ (UTF-8 for French, Arabic & English)

CREATE TABLE IF NOT EXISTS wilayas (
  code CHAR(2) PRIMARY KEY,
  name_fr VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  home_fee_dzd INTEGER NOT NULL DEFAULT 700 CHECK (home_fee_dzd >= 0),
  stopdesk_fee_dzd INTEGER NOT NULL DEFAULT 450 CHECK (stopdesk_fee_dzd >= 0),
  estimated_days VARCHAR(20) NOT NULL DEFAULT '2-4 jours',
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(24) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  wilaya_code CHAR(2) REFERENCES wilayas(code) ON DELETE SET NULL,
  commune VARCHAR(120),
  address VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_primary_admin ON users (is_primary_admin) WHERE is_primary_admin = TRUE;

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_fr VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  description_fr VARCHAR(255),
  image_url VARCHAR(255),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  audience VARCHAR(30) NOT NULL DEFAULT 'woman' CHECK (audience IN ('woman', 'man', 'kids-babys', 'unisex')),
  slug VARCHAR(140) NOT NULL UNIQUE,
  sku VARCHAR(50) NOT NULL UNIQUE,
  brand VARCHAR(100) NOT NULL DEFAULT 'Yasmine Beauté',
  name_fr VARCHAR(160) NOT NULL,
  name_ar VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NOT NULL,
  subtitle_fr VARCHAR(220),
  subtitle_ar VARCHAR(220),
  subtitle_en VARCHAR(220),
  description_fr TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  ingredients TEXT,
  skin_type VARCHAR(100),
  volume_label VARCHAR(50),
  price_dzd INTEGER NOT NULL CHECK (price_dzd >= 0),
  purchase_price_dzd INTEGER NOT NULL DEFAULT 0 CHECK (purchase_price_dzd >= 0),
  compare_at_dzd INTEGER CHECK (compare_at_dzd IS NULL OR compare_at_dzd >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url VARCHAR(255) NOT NULL,
  gallery_json JSONB,
  shades_json JSONB,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 4.80,
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_audience ON products (audience);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products (brand);
CREATE INDEX IF NOT EXISTS idx_products_active_featured ON products (is_active, is_featured);

CREATE TABLE IF NOT EXISTS promo_codes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percent', 'fixed', 'free_shipping')),
  discount_value INTEGER NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  min_order_dzd INTEGER NOT NULL DEFAULT 0 CHECK (min_order_dzd >= 0),
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(32) NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(24) NOT NULL,
  customer_email VARCHAR(160),
  wilaya_code CHAR(2) NOT NULL REFERENCES wilayas(code) ON DELETE RESTRICT,
  commune VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  delivery_type VARCHAR(20) NOT NULL DEFAULT 'home' CHECK (delivery_type IN ('home', 'stopdesk')),
  payment_method VARCHAR(20) NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('cod', 'baridimob', 'cib')),
  payment_reference VARCHAR(100),
  subtotal_dzd INTEGER NOT NULL CHECK (subtotal_dzd >= 0),
  shipping_fee_dzd INTEGER NOT NULL CHECK (shipping_fee_dzd >= 0),
  discount_dzd INTEGER NOT NULL DEFAULT 0 CHECK (discount_dzd >= 0),
  total_dzd INTEGER NOT NULL CHECK (total_dzd >= 0),
  promo_code VARCHAR(40),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_wilaya ON orders (wilaya_code);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(160) NOT NULL,
  shade VARCHAR(80),
  unit_price_dzd INTEGER NOT NULL CHECK (unit_price_dzd >= 0),
  unit_purchase_price_dzd INTEGER NOT NULL DEFAULT 0 CHECK (unit_purchase_price_dzd >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_dzd INTEGER NOT NULL CHECK (line_total_dzd >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(100) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews (product_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
