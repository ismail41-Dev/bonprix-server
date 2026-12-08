import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { requireAuth, signToken, getJwtSecret } from '../middleware/auth.js';
import { isValidAlgerianPhone, normalizeAlgerianPhone } from '../utils/algeria.js';

const usedFacebookTickets = new Set();

function getAppBaseUrl() {
  const raw = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
  return raw.replace(/\/+$/, '');
}

function getFacebookRedirectUri() {
  return `${getAppBaseUrl()}/auth/facebook/callback`;
}

function getFacebookCredentials() {
  const clientId = (process.env.FACEBOOK_APP_ID || '').trim();
  const clientSecret = (process.env.FACEBOOK_APP_SECRET || '').trim();
  return { clientId, clientSecret };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getFirebaseProjectId() {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID;
  }
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  try {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (parsed?.projectId && parsed.projectId !== 'remixed-project-id') {
      return parsed.projectId;
    }
  } catch {
    // Config absent or unreadable
  }
  return null;
}

async function defaultVerifyGoogleIdToken(idToken) {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error('Google Sign-In is not configured on the server');
  }
  const firebaseApp = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(firebaseApp).verifyIdToken(idToken);
}

export function createAuthRouter(db, { verifyGoogleIdToken = defaultVerifyGoogleIdToken } = {}) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const { fullName, email, phone, password, wilayaCode, commune, address } = req.body;

      if (!fullName || fullName.trim().length < 2) {
        return res.status(400).json({ error: 'Full name is required' });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Valid email is required' });
      }
      if (!isValidAlgerianPhone(phone)) {
        return res.status(400).json({ error: 'Valid Algerian mobile phone required (05/06/07...)' });
      }
      if (!password || password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPhone = normalizeAlgerianPhone(phone);

      const { rows: existing } = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [
        normalizedEmail,
      ]);
      if (existing.length > 0) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const { rows: inserted } = await db.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
         VALUES ($1, $2, $3, $4, 'customer', $5, $6, $7)
         RETURNING id`,
        [
          fullName.trim(),
          normalizedEmail,
          normalizedPhone,
          passwordHash,
          wilayaCode || null,
          commune || null,
          address || null,
        ]
      );

      const user = {
        id: inserted[0].id,
        full_name: fullName.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        role: 'customer',
        is_primary_admin: false,
        wilaya_code: wilayaCode || null,
        commune: commune || null,
        address: address || null,
      };

      const token = signToken(user);
      return res.status(201).json({ token, user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const { rows } = await db.query(
        `SELECT id, full_name, email, phone, password_hash, role, is_primary_admin, wilaya_code, commune, address
         FROM users WHERE email = $1 LIMIT 1`,
        [email.trim().toLowerCase()]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const userRow = rows[0];
      const ok = await bcrypt.compare(password, userRow.password_hash);
      if (!ok) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const { password_hash: _ignored, ...safeUser } = userRow;
      const token = signToken(safeUser);
      return res.json({ token, user: safeUser });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/google', async (req, res, next) => {
    try {
      const { idToken } = req.body || {};
      if (typeof idToken !== 'string' || !idToken.trim()) {
        return res.status(400).json({ error: 'Google ID token is required' });
      }

      let decoded;
      try {
        decoded = await verifyGoogleIdToken(idToken.trim());
      } catch {
        return res.status(401).json({ error: 'Invalid or expired Google credentials' });
      }

      if (!decoded?.email || decoded.email_verified !== true) {
        return res.status(401).json({ error: 'A verified Google email address is required' });
      }

      const normalizedEmail = decoded.email.trim().toLowerCase();
      const { rows: existing } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address
         FROM users WHERE email = $1 LIMIT 1`,
        [normalizedEmail]
      );

      if (existing.length > 0) {
        const { password_hash: _ignored, ...safeUser } = existing[0];
        const token = signToken(safeUser);
        return res.json({ token, user: safeUser, isNew: false });
      }

      const fallbackName = normalizedEmail.split('@')[0] || 'Client Google';
      const fullName = String(decoded.name || fallbackName).trim().slice(0, 120) || fallbackName;
      const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

      const { rows: inserted } = await db.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
         VALUES ($1, $2, $3, $4, 'customer', $5, $6, $7)
         RETURNING id`,
        [fullName, normalizedEmail, '', randomPasswordHash, null, null, null]
      );

      const user = {
        id: inserted[0].id,
        full_name: fullName,
        email: normalizedEmail,
        phone: '',
        role: 'customer',
        is_primary_admin: false,
        wilaya_code: null,
        commune: null,
        address: null,
      };

      const token = signToken(user);
      return res.status(201).json({ token, user, isNew: true });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/facebook/url', (_req, res) => {
    const { clientId, clientSecret } = getFacebookCredentials();
    if (!clientId || !clientSecret) {
      return res.status(503).json({
        error:
          'Connexion Facebook non configurée : ajoutez FACEBOOK_APP_ID et FACEBOOK_APP_SECRET dans les paramètres Secrets.',
      });
    }

    const state = jwt.sign(
      { purpose: 'fb_oauth_state', nonce: crypto.randomBytes(16).toString('hex') },
      getJwtSecret(),
      { expiresIn: '5m' }
    );

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getFacebookRedirectUri(),
      state,
      scope: 'email,public_profile',
      response_type: 'code',
    });

    return res.json({
      url: `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`,
    });
  });

  router.post('/facebook/exchange', async (req, res, next) => {
    try {
      const { ticket } = req.body || {};
      if (typeof ticket !== 'string' || !ticket.trim()) {
        return res.status(400).json({ error: 'Facebook auth ticket is required' });
      }

      let payload;
      try {
        payload = jwt.verify(ticket.trim(), getJwtSecret());
      } catch {
        return res.status(401).json({ error: 'Invalid or expired Facebook auth ticket' });
      }

      if (payload?.purpose !== 'fb_ticket' || !payload?.userId || !payload?.jti) {
        return res.status(401).json({ error: 'Invalid Facebook auth ticket' });
      }
      if (usedFacebookTickets.has(payload.jti)) {
        return res.status(401).json({ error: 'Facebook auth ticket already used' });
      }
      usedFacebookTickets.add(payload.jti);
      if (usedFacebookTickets.size > 1000) {
        usedFacebookTickets.clear();
        usedFacebookTickets.add(payload.jti);
      }

      const { rows } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address
         FROM users WHERE id = $1 LIMIT 1`,
        [Number(payload.userId)]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const safeUser = rows[0];
      const token = signToken(safeUser);
      return res.json({ token, user: safeUser, isNew: Boolean(payload.isNew) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address, created_at
         FROM users WHERE id = $1 LIMIT 1`,
        [req.user.id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.json({ user: rows[0] });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

function renderPopupResultHtml(messagePayload) {
  const serialized = JSON.stringify(messagePayload).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="fr">
  <head><meta charset="utf-8"><title>Connexion Facebook</title></head>
  <body style="font-family:sans-serif;text-align:center;padding:32px;color:#1e1d1b;">
    <p>Authentification terminée. Cette fenêtre va se fermer automatiquement...</p>
    <script>
      (function () {
        var data = ${serialized};
        if (window.opener) {
          window.opener.postMessage(data, '*');
          window.close();
        } else {
          window.location.href = '/account';
        }
      })();
    </script>
  </body>
</html>`;
}

async function defaultExchangeFacebookCode(code) {
  const { clientId, clientSecret } = getFacebookCredentials();
  if (!clientId || !clientSecret) {
    throw new Error('Facebook OAuth credentials not configured');
  }

  const tokenParams = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: getFacebookRedirectUri(),
    code,
  });

  const tokenRes = await fetch(
    `https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`
  );
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData?.error?.message || 'Failed to exchange Facebook code');
  }

  const profileRes = await fetch('https://graph.facebook.com/v21.0/me?fields=id,name,email', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json().catch(() => ({}));
  if (!profileRes.ok || !profile.id) {
    throw new Error(profile?.error?.message || 'Failed to fetch Facebook profile');
  }
  return profile;
}

export function createFacebookCallbackHandler(
  db,
  { exchangeFacebookCode = defaultExchangeFacebookCode } = {}
) {
  return async (req, res) => {
    try {
      const { code, state, error } = req.query || {};
      if (error) {
        return res.status(200).send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_CANCELLED' }));
      }
      if (typeof code !== 'string' || typeof state !== 'string' || !code || !state) {
        return res
          .status(400)
          .send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_ERROR', error: 'Invalid callback parameters' }));
      }

      let decodedState;
      try {
        decodedState = jwt.verify(state, getJwtSecret());
      } catch {
        return res
          .status(401)
          .send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_ERROR', error: 'Invalid or expired state' }));
      }

      if (decodedState?.purpose !== 'fb_oauth_state') {
        return res
          .status(401)
          .send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_ERROR', error: 'Invalid OAuth state' }));
      }

      const profile = await exchangeFacebookCode(code);
      const normalizedEmail = profile.email
        ? String(profile.email).trim().toLowerCase()
        : `fb-${String(profile.id).replace(/[^a-zA-Z0-9_-]/g, '')}@facebook.bonprix.dz`;

      const { rows: existing } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address
         FROM users WHERE email = $1 LIMIT 1`,
        [normalizedEmail]
      );

      let userId;
      let isNew = false;

      if (existing.length > 0) {
        userId = existing[0].id;
      } else {
        const fallbackName = normalizedEmail.split('@')[0] || 'Client Facebook';
        const fullName = String(profile.name || fallbackName).trim().slice(0, 120) || fallbackName;
        const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

        const { rows: inserted } = await db.query(
          `INSERT INTO users (full_name, email, phone, password_hash, role, wilaya_code, commune, address)
           VALUES ($1, $2, $3, $4, 'customer', $5, $6, $7)
           RETURNING id`,
          [fullName, normalizedEmail, '', randomPasswordHash, null, null, null]
        );
        userId = inserted[0].id;
        isNew = true;
      }

      const ticket = jwt.sign(
        { purpose: 'fb_ticket', userId, isNew, jti: crypto.randomUUID() },
        getJwtSecret(),
        { expiresIn: '2m' }
      );

      return res.status(200).send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_SUCCESS', ticket }));
    } catch (err) {
      console.error('[Facebook OAuth Error]', err);
      return res
        .status(500)
        .send(renderPopupResultHtml({ type: 'FACEBOOK_AUTH_ERROR', error: 'Facebook authentication failed' }));
    }
  };
}
