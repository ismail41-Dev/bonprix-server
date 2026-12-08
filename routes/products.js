import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { ensureAppSchema } from '../db/ensureSchema.js';

function parseJsonField(val) {
  if (!val) return null;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  }
  return val;
}

function formatProduct(row) {
  const { purchase_price_dzd: _wholesaleHidden, ...publicRow } = row;
  return {
    ...publicRow,
    shades: parseJsonField(row.shades_json),
    gallery: parseJsonField(row.gallery_json),
  };
}

export function createProductsRouter(db) {
  const router = Router();

  function ensureCatalogSchema() {
    return ensureAppSchema(db);
  }

  router.get('/categories', async (req, res, next) => {
    try {
      await ensureCatalogSchema();
      const { audience } = req.query;
      const params = [];
      let audienceCondition = '';

      if (audience === 'woman' || audience === 'man') {
        params.push(audience);
        audienceCondition = `AND (p.audience = $1 OR p.audience = 'unisex')`;
      } else if (audience === 'kids-babys') {
        params.push('kids-babys');
        audienceCondition = `AND p.audience = $1`;
      }

      const { rows } = await db.query(
        `SELECT c.*,
                parent.slug AS parent_slug,
                parent.name_fr AS parent_name_fr,
                parent.name_ar AS parent_name_ar,
                parent.name_en AS parent_name_en,
                (
                  SELECT COUNT(p.id)::int
                  FROM products p
                  JOIN categories pc ON pc.id = p.category_id
                  WHERE p.is_active = TRUE
                    ${audienceCondition}
                    AND (pc.id = c.id OR pc.parent_id = c.id)
                ) AS product_count
         FROM categories c
         LEFT JOIN categories parent ON parent.id = c.parent_id
         ORDER BY c.sort_order ASC, c.id ASC`,
        params
      );
      res.json({ categories: rows });
    } catch (err) {
      next(err);
    }
  });

  router.get('/brands', async (req, res, next) => {
    try {
      await ensureCatalogSchema();
      const { audience, category } = req.query;
      const conditions = ["p.is_active = TRUE", "p.brand IS NOT NULL", "TRIM(p.brand) != ''"];
      const params = [];
      const addParam = (val) => {
        params.push(val);
        return `$${params.length}`;
      };

      if (audience === 'woman' || audience === 'man') {
        conditions.push(`(p.audience = ${addParam(audience)} OR p.audience = 'unisex')`);
      } else if (audience === 'kids-babys') {
        conditions.push(`p.audience = ${addParam('kids-babys')}`);
      }

      if (category && category !== 'all') {
        const catRef = addParam(category);
        conditions.push(`(c.slug = ${catRef} OR parent_cat.slug = ${catRef})`);
      }

      const { rows } = await db.query(
        `SELECT p.brand AS name, COUNT(p.id)::int AS product_count
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent_cat ON parent_cat.id = c.parent_id
         WHERE ${conditions.join(' AND ')}
         GROUP BY p.brand
         ORDER BY product_count DESC, p.brand ASC`,
        params
      );
      res.json({ brands: rows });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      await ensureCatalogSchema();
      const { audience, category, brand, search, featured, bestseller, sort, minPrice, maxPrice } =
        req.query;

      const conditions = ['p.is_active = TRUE'];
      const params = [];
      const addParam = (val) => {
        params.push(val);
        return `$${params.length}`;
      };

      if (audience === 'woman' || audience === 'man') {
        conditions.push(`(p.audience = ${addParam(audience)} OR p.audience = 'unisex')`);
      } else if (audience === 'kids-babys') {
        conditions.push(`p.audience = ${addParam('kids-babys')}`);
      }

      if (category && category !== 'all') {
        const catRef = addParam(category);
        conditions.push(`(c.slug = ${catRef} OR parent_cat.slug = ${catRef})`);
      }

      if (brand && brand !== 'all') {
        conditions.push(`LOWER(p.brand) = LOWER(${addParam(String(brand).trim())})`);
      }

      if (featured === '1' || featured === 'true') {
        conditions.push('p.is_featured = TRUE');
      }

      if (bestseller === '1' || bestseller === 'true') {
        conditions.push('p.is_bestseller = TRUE');
      }

      if (minPrice) {
        conditions.push(`p.price_dzd >= ${addParam(Number(minPrice))}`);
      }

      if (maxPrice) {
        conditions.push(`p.price_dzd <= ${addParam(Number(maxPrice))}`);
      }

      if (search && search.trim()) {
        const pRef = addParam(`%${search.trim()}%`);
        conditions.push(
          `(p.name_fr ILIKE ${pRef} OR p.name_ar ILIKE ${pRef} OR p.name_en ILIKE ${pRef} OR p.brand ILIKE ${pRef} OR p.ingredients ILIKE ${pRef})`
        );
      }

      const sortMap = {
        price_asc: 'p.price_dzd ASC',
        price_desc: 'p.price_dzd DESC',
        rating: 'p.rating_avg DESC, p.review_count DESC',
        newest: 'p.created_at DESC',
        featured: 'p.is_featured DESC, p.is_bestseller DESC, p.id ASC',
      };
      const orderBy = sortMap[sort] || sortMap.featured;

      const { rows } = await db.query(
        `SELECT p.*, c.slug AS category_slug, c.name_fr AS category_name_fr,
                c.name_ar AS category_name_ar, c.name_en AS category_name_en,
                parent_cat.slug AS parent_category_slug,
                parent_cat.name_fr AS parent_category_name_fr,
                parent_cat.name_ar AS parent_category_name_ar,
                parent_cat.name_en AS parent_category_name_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent_cat ON parent_cat.id = c.parent_id
         WHERE ${conditions.join(' AND ')}
         ORDER BY ${orderBy}`,
        params
      );

      res.json({ products: rows.map(formatProduct) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:slug', async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT p.*, c.slug AS category_slug, c.name_fr AS category_name_fr,
                c.name_ar AS category_name_ar, c.name_en AS category_name_en,
                parent_cat.slug AS parent_category_slug,
                parent_cat.name_fr AS parent_category_name_fr,
                parent_cat.name_ar AS parent_category_name_ar,
                parent_cat.name_en AS parent_category_name_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN categories parent_cat ON parent_cat.id = c.parent_id
         WHERE p.slug = $1 AND p.is_active = TRUE
         LIMIT 1`,
        [req.params.slug]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const product = formatProduct(rows[0]);
      const { rows: reviews } = await db.query(
        `SELECT id, author_name, rating, comment, is_verified, created_at
         FROM reviews
         WHERE product_id = $1
         ORDER BY created_at DESC`,
        [product.id]
      );

      return res.json({ product, reviews });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:slug/reviews', optionalAuth, async (req, res, next) => {
    const client = await db.connect();
    try {
      const { authorName, rating, comment } = req.body;
      const numericRating = Number(rating);

      if (!authorName || authorName.trim().length < 2) {
        return res.status(400).json({ error: 'Author name is required' });
      }
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5' });
      }
      if (!comment || comment.trim().length < 5) {
        return res.status(400).json({ error: 'Review comment is too short' });
      }

      await client.query('BEGIN');
      const { rows: products } = await client.query(
        'SELECT id FROM products WHERE slug = $1 AND is_active = TRUE LIMIT 1',
        [req.params.slug]
      );
      if (products.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Product not found' });
      }

      const productId = products[0].id;
      await client.query(
        `INSERT INTO reviews (product_id, user_id, author_name, rating, comment, is_verified)
         VALUES ($1, $2, $3, $4, $5, TRUE)`,
        [productId, req.user?.id || null, authorName.trim(), numericRating, comment.trim()]
      );

      const { rows: stats } = await client.query(
        'SELECT ROUND(AVG(rating)::numeric, 2)::float AS avg_rating, COUNT(*)::int AS cnt FROM reviews WHERE product_id = $1',
        [productId]
      );
      await client.query(
        'UPDATE products SET rating_avg = $1, review_count = $2 WHERE id = $3',
        [stats[0].avg_rating || 5, stats[0].cnt, productId]
      );

      await client.query('COMMIT');
      return res.status(201).json({ message: 'Review added', stats: stats[0] });
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  });

  return router;
}
