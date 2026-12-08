import jwt from 'jsonwebtoken';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'bon-prix-algeria-dev-secret-change-me';
}

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      isPrimaryAdmin: Boolean(user.is_primary_admin),
      fullName: user.full_name,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, getJwtSecret());
    } catch {
      req.user = null;
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.user = jwt.verify(header.slice(7), getJwtSecret());
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}

export function requireActiveAdmin(db) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      const { rows } = await db.query(
        'SELECT id, full_name, email, phone, role, is_primary_admin FROM users WHERE id = $1 LIMIT 1',
        [Number(req.user.id)]
      );
      if (rows.length === 0 || rows[0].role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      req.adminUser = rows[0];
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export function requirePrimaryAdmin(req, res, next) {
  if (!req.adminUser || req.adminUser.role !== 'admin' || !req.adminUser.is_primary_admin) {
    return res.status(403).json({
      error: 'Seul l’administrateur principal peut gérer les comptes administrateurs.',
    });
  }
  return next();
}
