import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  requireActiveAdmin,
  requireAuth,
  requirePrimaryAdmin,
  signToken,
} from '../middleware/auth.js';
import { isValidAlgerianPhone, normalizeAlgerianPhone } from '../utils/algeria.js';
import {
  buildAdminPasswordResetEmail,
  isEmailConfigured,
  sendEmail,
} from '../utils/email.js';
import { ensureAppSchema } from '../db/ensureSchema.js';

export function createAdminRouter(db, { mailer = sendEmail } = {}) {
  const router = Router();

  function ensureAdminSchema() {
    return ensureAppSchema(db);
  }

  router.get('/bootstrap-status', async (_req, res, next) => {
    try {
      await ensureAdminSchema();
      const {
        rows: [row],
      } = await db.query("SELECT COUNT(*)::int AS admin_count FROM users WHERE role = 'admin'");
      const adminCount = Number(row?.admin_count || 0);
      return res.json({
        needsBootstrap: adminCount === 0,
        adminCount,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/bootstrap', async (req, res, next) => {
    const { fullName, email, phone, password, wilayaCode } = req.body || {};

    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ error: 'Le nom complet est requis (min. 2 caractères).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ error: 'Adresse email valide requise.' });
    }
    if (!isValidAlgerianPhone(phone)) {
      return res
        .status(400)
        .json({ error: 'Numéro de téléphone algérien valide requis (05 / 06 / 07...).' });
    }
    if (!password || String(password).length < 8) {
      return res
        .status(400)
        .json({ error: 'Le mot de passe administrateur doit contenir au moins 8 caractères.' });
    }

    await ensureAdminSchema();
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const { rows: existingAdmins } = await client.query(
        "SELECT id FROM users WHERE role = 'admin' LIMIT 1 FOR UPDATE"
      );
      if (existingAdmins.length > 0) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          error:
            'Un administrateur principal existe déjà. L’initialisation est définitivement verrouillée.',
        });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const normalizedPhone = normalizeAlgerianPhone(phone);

      const { rows: duplicateEmail } = await client.query(
        'SELECT id FROM users WHERE email = $1 LIMIT 1',
        [normalizedEmail]
      );
      if (duplicateEmail.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error:
            'Cet email est déjà utilisé par un compte client. Veuillez utiliser un email dédié pour l’administrateur principal.',
        });
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const { rows: createdRows } = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, is_primary_admin, created_by, wilaya_code, commune, address)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, full_name, email, phone, role, is_primary_admin, wilaya_code, created_by, created_at`,
        [
          String(fullName).trim(),
          normalizedEmail,
          normalizedPhone,
          passwordHash,
          'admin',
          true,
          null,
          wilayaCode || null,
          null,
          null,
        ]
      );

      await client.query('COMMIT');
      const user = createdRows[0];
      const token = signToken(user);
      return res.status(201).json({ token, user });
    } catch (err) {
      await client.query('ROLLBACK');
      if (err?.code === '23505') {
        return res.status(409).json({
          error: 'Un administrateur principal ou cet email existe déjà.',
        });
      }
      return next(err);
    } finally {
      client.release();
    }
  });

  router.post('/forgot-password', async (req, res, next) => {
    try {
      const { email } = req.body || {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Adresse email valide requise.' });
      }

      if (mailer === sendEmail && !isEmailConfigured()) {
        return res.status(503).json({
          error:
            'L’envoi d’email n’est pas configuré sur le serveur (ajoutez RESEND_API_KEY ou les identifiants SMTP dans Secrets).',
        });
      }

      await ensureAdminSchema();

      const { rows } = await db.query(
        `SELECT id, full_name, email
         FROM users
         WHERE email = $1 AND role = 'admin' AND is_primary_admin = TRUE
         LIMIT 1`,
        [normalizedEmail]
      );

      const genericMessage =
        'Si cette adresse correspond au compte Administrateur Principal, un code de vérification à 6 chiffres vient d’être envoyé par email.';

      if (rows.length === 0) {
        return res.json({ message: genericMessage });
      }

      const primaryAdmin = rows[0];
      const code = String(crypto.randomInt(100000, 1000000));
      const codeHash = await bcrypt.hash(code, 10);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await db.query(
        `UPDATE users
         SET reset_code_hash = $1, reset_code_expires_at = $2, reset_code_attempts = 0
         WHERE id = $3`,
        [codeHash, expiresAt.toISOString(), primaryAdmin.id]
      );

      const emailPayload = buildAdminPasswordResetEmail({
        fullName: primaryAdmin.full_name,
        code,
        expiresMinutes: 15,
      });

      const sendResult = await mailer({
        to: [primaryAdmin.email],
        ...emailPayload,
      });

      if (sendResult && sendResult.sent === false) {
        await db.query(
          'UPDATE users SET reset_code_hash = NULL, reset_code_expires_at = NULL, reset_code_attempts = 0 WHERE id = $1',
          [primaryAdmin.id]
        );
        let errorMessage = 'Impossible d’envoyer l’email de vérification pour le moment.';
        if (sendResult.reason === 'resend_testing_restriction') {
          errorMessage = `Resend est en mode test : les emails ne peuvent être envoyés qu’à ${sendResult.allowedTestingEmail || 'l’adresse du compte Resend'} tant qu’un domaine n’est pas vérifié sur resend.com/domains.`;
        } else if (sendResult.reason === 'resend_domain_unverified') {
          errorMessage =
            'Le domaine configuré dans SMTP_FROM n’est pas vérifié sur Resend. Vérifiez votre domaine sur resend.com/domains ou configurez SMTP.';
        }
        return res.status(503).json({
          error: errorMessage,
        });
      }

      return res.json({ message: genericMessage });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/reset-password', async (req, res, next) => {
    try {
      const { email, code, newPassword } = req.body || {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const trimmedCode = typeof code === 'string' ? code.trim() : '';

      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Adresse email valide requise.' });
      }
      if (!/^\d{6}$/.test(trimmedCode)) {
        return res.status(400).json({ error: 'Le code de vérification doit contenir 6 chiffres.' });
      }
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res
          .status(400)
          .json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
      }
      if (newPassword.length > 128) {
        return res
          .status(400)
          .json({ error: 'Le nouveau mot de passe ne doit pas dépasser 128 caractères.' });
      }

      await ensureAdminSchema();

      const { rows } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address,
                reset_code_hash, reset_code_expires_at, reset_code_attempts
         FROM users
         WHERE email = $1 AND role = 'admin' AND is_primary_admin = TRUE
         LIMIT 1`,
        [normalizedEmail]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: 'Code de vérification invalide ou expiré.' });
      }

      const admin = rows[0];
      if (!admin.reset_code_hash || !admin.reset_code_expires_at) {
        return res.status(401).json({ error: 'Code de vérification invalide ou expiré.' });
      }

      if (new Date(admin.reset_code_expires_at).getTime() <= Date.now()) {
        await db.query(
          'UPDATE users SET reset_code_hash = NULL, reset_code_expires_at = NULL, reset_code_attempts = 0 WHERE id = $1',
          [admin.id]
        );
        return res.status(401).json({
          error: 'Ce code de vérification a expiré. Veuillez en demander un nouveau.',
        });
      }

      const currentAttempts = Number(admin.reset_code_attempts || 0);
      if (currentAttempts >= 5) {
        await db.query(
          'UPDATE users SET reset_code_hash = NULL, reset_code_expires_at = NULL WHERE id = $1',
          [admin.id]
        );
        return res.status(429).json({
          error: 'Trop de tentatives incorrectes. Veuillez demander un nouveau code par email.',
        });
      }

      const validCode = await bcrypt.compare(trimmedCode, admin.reset_code_hash);
      if (!validCode) {
        const nextAttempts = currentAttempts + 1;
        if (nextAttempts >= 5) {
          await db.query(
            'UPDATE users SET reset_code_attempts = $1, reset_code_hash = NULL, reset_code_expires_at = NULL WHERE id = $2',
            [nextAttempts, admin.id]
          );
          return res.status(429).json({
            error: 'Trop de tentatives incorrectes. Veuillez demander un nouveau code par email.',
          });
        }
        await db.query('UPDATE users SET reset_code_attempts = $1 WHERE id = $2', [
          nextAttempts,
          admin.id,
        ]);
        return res.status(401).json({ error: 'Code de vérification invalide ou expiré.' });
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await db.query(
        `UPDATE users
         SET password_hash = $1, reset_code_hash = NULL, reset_code_expires_at = NULL, reset_code_attempts = 0
         WHERE id = $2`,
        [newHash, admin.id]
      );

      const safeUser = {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        is_primary_admin: Boolean(admin.is_primary_admin),
        wilaya_code: admin.wilaya_code ?? null,
        commune: admin.commune ?? null,
        address: admin.address ?? null,
      };
      const token = signToken(safeUser);

      return res.json({
        message: 'Nouveau mot de passe Administrateur Principal activé avec succès !',
        token,
        user: safeUser,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.use(requireAuth, requireActiveAdmin(db));

  router.get('/admins', async (req, res, next) => {
    try {
      const { rows: admins } = await db.query(
        `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_primary_admin, u.wilaya_code,
                u.commune, u.address, u.created_by, creator.full_name AS created_by_name, u.created_at
         FROM users u
         LEFT JOIN users creator ON creator.id = u.created_by
         WHERE u.role = 'admin'
         ORDER BY u.is_primary_admin DESC, u.created_at ASC`
      );
      return res.json({
        admins,
        canManageAdmins: Boolean(req.adminUser?.is_primary_admin),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/admins', requirePrimaryAdmin, async (req, res, next) => {
    try {
      const { fullName, email, phone, password, wilayaCode } = req.body || {};

      if (!fullName || String(fullName).trim().length < 2) {
        return res.status(400).json({ error: 'Le nom complet est requis (min. 2 caractères).' });
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        return res.status(400).json({ error: 'Adresse email valide requise.' });
      }
      if (!isValidAlgerianPhone(phone)) {
        return res
          .status(400)
          .json({ error: 'Numéro de téléphone algérien valide requis (05 / 06 / 07...).' });
      }
      if (!password || String(password).length < 8) {
        return res
          .status(400)
          .json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const normalizedPhone = normalizeAlgerianPhone(phone);

      const { rows: existing } = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [
        normalizedEmail,
      ]);
      if (existing.length > 0) {
        return res.status(409).json({
          error: 'Un compte avec cet email existe déjà. Utilisez l’option de promotion si c’est un client.',
        });
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const { rows: inserted } = await db.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, is_primary_admin, created_by, wilaya_code, commune, address)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, full_name, email, phone, role, is_primary_admin, wilaya_code, created_by, created_at`,
        [
          String(fullName).trim(),
          normalizedEmail,
          normalizedPhone,
          passwordHash,
          'admin',
          false,
          req.adminUser.id,
          wilayaCode || null,
          null,
          null,
        ]
      );

      return res.status(201).json({
        admin: {
          ...inserted[0],
          created_by_name: req.adminUser.full_name,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/admins/promote', requirePrimaryAdmin, async (req, res, next) => {
    try {
      const { email } = req.body || {};
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        return res.status(400).json({ error: 'Adresse email valide requise.' });
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const { rows: found } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, created_by, created_at
         FROM users WHERE email = $1 LIMIT 1`,
        [normalizedEmail]
      );
      if (found.length === 0) {
        return res.status(404).json({ error: 'Aucun utilisateur trouvé avec cet email.' });
      }
      if (found[0].role === 'admin') {
        return res.status(409).json({ error: 'Cet utilisateur est déjà administrateur.' });
      }

      const { rows: updated } = await db.query(
        `UPDATE users SET role = 'admin', is_primary_admin = FALSE, created_by = $1 WHERE id = $2
         RETURNING id, full_name, email, phone, role, is_primary_admin, wilaya_code, created_by, created_at`,
        [req.adminUser.id, found[0].id]
      );

      return res.json({
        admin: {
          ...updated[0],
          created_by_name: req.adminUser.full_name,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/admins/:id', async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Identifiant administrateur invalide.' });
      }

      const { rows: found } = await db.query(
        `SELECT id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address, created_by, created_at
         FROM users WHERE id = $1 LIMIT 1`,
        [targetId]
      );
      if (found.length === 0 || found[0].role !== 'admin') {
        return res.status(404).json({ error: 'Administrateur introuvable.' });
      }

      const targetAdmin = found[0];
      const isSelf = targetId === Number(req.adminUser.id);
      const isCallerPrimary = Boolean(req.adminUser.is_primary_admin);

      if (!isSelf && !isCallerPrimary) {
        return res.status(403).json({
          error: 'Seul l’administrateur principal peut modifier les données d’un autre administrateur.',
        });
      }
      if (!isSelf && targetAdmin.is_primary_admin) {
        return res.status(403).json({
          error: 'Impossible de modifier les données de cet administrateur principal.',
        });
      }

      const body = req.body || {};
      const nextFullName =
        body.fullName !== undefined ? String(body.fullName).trim() : String(targetAdmin.full_name || '').trim();
      const nextEmail =
        body.email !== undefined
          ? String(body.email).trim().toLowerCase()
          : String(targetAdmin.email || '').trim().toLowerCase();

      if (!nextFullName || nextFullName.length < 2 || nextFullName.length > 120) {
        return res
          .status(400)
          .json({ error: 'Le nom complet est requis (entre 2 et 120 caractères).' });
      }
      if (!nextEmail || nextEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        return res.status(400).json({ error: 'Adresse email valide requise.' });
      }

      let nextPhone = targetAdmin.phone || '';
      if (body.phone !== undefined) {
        const rawPhone = String(body.phone || '').trim();
        if (rawPhone) {
          if (!isValidAlgerianPhone(rawPhone)) {
            return res
              .status(400)
              .json({ error: 'Numéro de téléphone algérien valide requis (05 / 06 / 07...).' });
          }
          nextPhone = normalizeAlgerianPhone(rawPhone);
        } else {
          nextPhone = '';
        }
      }

      let nextWilaya = targetAdmin.wilaya_code ?? null;
      if (body.wilayaCode !== undefined) {
        const rawWilaya = String(body.wilayaCode || '').trim();
        if (!rawWilaya) {
          nextWilaya = null;
        } else {
          const normalizedWilaya = rawWilaya.padStart(2, '0');
          if (!/^\d{2}$/.test(normalizedWilaya)) {
            return res.status(400).json({ error: 'Code wilaya invalide.' });
          }
          nextWilaya = normalizedWilaya;
        }
      }

      const nextCommune =
        body.commune !== undefined
          ? String(body.commune || '').trim().slice(0, 120) || null
          : targetAdmin.commune ?? null;
      const nextAddress =
        body.address !== undefined
          ? String(body.address || '').trim().slice(0, 255) || null
          : targetAdmin.address ?? null;

      const { rows: emailConflicts } = await db.query(
        'SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2 LIMIT 1',
        [nextEmail, targetId]
      );
      if (emailConflicts.length > 0) {
        return res.status(409).json({
          error: 'Cette adresse email est déjà utilisée par un autre compte.',
        });
      }

      const { rows: updatedRows } = await db.query(
        `UPDATE users
         SET full_name = $1, email = $2, phone = $3, wilaya_code = $4, commune = $5, address = $6
         WHERE id = $7
         RETURNING id, full_name, email, phone, role, is_primary_admin, wilaya_code, commune, address, created_by, created_at`,
        [nextFullName, nextEmail, nextPhone, nextWilaya, nextCommune, nextAddress, targetId]
      );

      const updatedAdmin = updatedRows[0];
      return res.json({
        message: isSelf
          ? 'Vos informations administrateur ont été mises à jour.'
          : 'Les informations de l’administrateur ont été mises à jour.',
        admin: updatedAdmin,
        ...(isSelf ? { token: signToken(updatedAdmin), user: updatedAdmin } : {}),
      });
    } catch (err) {
      if (err?.code === '23505') {
        return res.status(409).json({
          error: 'Cette adresse email est déjà utilisée par un autre compte.',
        });
      }
      return next(err);
    }
  });

  router.patch('/admins/:id/password', requirePrimaryAdmin, async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Identifiant administrateur invalide.' });
      }

      const { currentPassword, newPassword } = req.body || {};
      if (typeof newPassword !== 'string' || newPassword.length < 8) {
        return res
          .status(400)
          .json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
      }
      if (newPassword.length > 128) {
        return res
          .status(400)
          .json({ error: 'Le nouveau mot de passe ne doit pas dépasser 128 caractères.' });
      }

      const { rows: found } = await db.query(
        'SELECT id, password_hash, role, is_primary_admin FROM users WHERE id = $1 LIMIT 1',
        [targetId]
      );
      if (found.length === 0 || found[0].role !== 'admin') {
        return res.status(404).json({ error: 'Administrateur introuvable.' });
      }

      const targetAdmin = found[0];
      const isSelf = targetId === Number(req.adminUser.id);

      if (!isSelf && targetAdmin.is_primary_admin) {
        return res.status(403).json({
          error: 'Impossible de modifier le mot de passe de cet administrateur principal.',
        });
      }

      if (isSelf) {
        if (typeof currentPassword !== 'string' || !currentPassword) {
          return res.status(400).json({ error: 'Le mot de passe actuel est requis.' });
        }
        const validCurrent =
          Boolean(targetAdmin.password_hash) &&
          (await bcrypt.compare(currentPassword, targetAdmin.password_hash));
        if (!validCurrent) {
          return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
        }
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, targetId]);

      return res.json({
        message: isSelf
          ? 'Votre mot de passe administrateur a été mis à jour.'
          : 'Le mot de passe de l’administrateur a été mis à jour.',
        id: targetId,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/admins/:id/revoke', requirePrimaryAdmin, async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Identifiant administrateur invalide.' });
      }
      if (targetId === Number(req.adminUser.id)) {
        return res.status(400).json({
          error: 'Vous ne pouvez pas révoquer vos propres droits d’administrateur principal.',
        });
      }

      const { rows: found } = await db.query(
        'SELECT id, role, is_primary_admin FROM users WHERE id = $1 LIMIT 1',
        [targetId]
      );
      if (found.length === 0 || found[0].role !== 'admin') {
        return res.status(404).json({ error: 'Administrateur introuvable.' });
      }
      if (found[0].is_primary_admin) {
        return res.status(403).json({
          error: 'Impossible de révoquer les droits de l’administrateur principal.',
        });
      }

      await db.query(
        "UPDATE users SET role = 'customer', is_primary_admin = FALSE, created_by = NULL WHERE id = $1",
        [targetId]
      );
      return res.json({ message: 'Privilèges administrateur révoqués', id: targetId });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/admins/:id', requirePrimaryAdmin, async (req, res, next) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Identifiant administrateur invalide.' });
      }
      if (targetId === Number(req.adminUser.id)) {
        return res.status(400).json({
          error: 'Vous ne pouvez pas supprimer votre propre compte administrateur principal.',
        });
      }

      const { rows: found } = await db.query(
        'SELECT id, role, is_primary_admin FROM users WHERE id = $1 LIMIT 1',
        [targetId]
      );
      if (found.length === 0 || found[0].role !== 'admin') {
        return res.status(404).json({ error: 'Administrateur introuvable.' });
      }
      if (found[0].is_primary_admin) {
        return res.status(403).json({
          error: 'Impossible de supprimer l’administrateur principal.',
        });
      }

      await db.query(
        "DELETE FROM users WHERE id = $1 AND role = 'admin' AND is_primary_admin = FALSE",
        [targetId]
      );
      return res.json({ message: 'Administrateur supprimé', id: targetId });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/dashboard', async (_req, res, next) => {
    try {
      await ensureAdminSchema();
      const {
        rows: [summary],
      } = await db.query(
        `SELECT
           COUNT(*)::int AS total_orders,
           COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_dzd ELSE 0 END), 0)::int AS total_revenue_dzd,
           COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending_orders,
           COALESCE(SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END), 0)::int AS delivered_orders
         FROM orders`
      );

      const {
        rows: [salesMargin],
      } = await db.query(
        `SELECT
           COALESCE(SUM(oi.line_total_dzd), 0)::int AS sold_retail_dzd,
           COALESCE(SUM(oi.unit_purchase_price_dzd * oi.quantity), 0)::int AS sold_purchase_dzd,
           COALESCE(SUM((oi.unit_price_dzd - oi.unit_purchase_price_dzd) * oi.quantity), 0)::int AS realized_profit_dzd
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status != 'cancelled'`
      );

      const {
        rows: [inventoryMargin],
      } = await db.query(
        `SELECT
           COALESCE(SUM(price_dzd * stock), 0)::int AS inventory_retail_dzd,
           COALESCE(SUM(purchase_price_dzd * stock), 0)::int AS inventory_purchase_dzd,
           COALESCE(SUM((price_dzd - purchase_price_dzd) * stock), 0)::int AS inventory_profit_dzd,
           COALESCE(ROUND(AVG(price_dzd - purchase_price_dzd)), 0)::int AS avg_unit_margin_dzd
         FROM products
         WHERE is_active = TRUE`
      );

      const { rows: lowStock } = await db.query(
        'SELECT id, sku, name_fr, stock, price_dzd FROM products WHERE is_active = TRUE AND stock <= 15 ORDER BY stock ASC LIMIT 10'
      );

      const { rows: topWilayas } = await db.query(
        `SELECT w.code, w.name_fr, COUNT(o.id)::int AS orders_count, COALESCE(SUM(o.total_dzd), 0)::int AS revenue_dzd
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         WHERE o.status != 'cancelled'
         GROUP BY w.code, w.name_fr
         ORDER BY orders_count DESC
         LIMIT 5`
      );

      const { rows: productSales } = await db.query(
        `SELECT
           p.id,
           p.sku,
           p.name_fr,
           p.name_ar,
           p.name_en,
           p.brand,
           p.audience,
           p.image_url,
           p.price_dzd,
           p.purchase_price_dzd,
           p.stock,
           p.is_active,
           COALESCE(c.name_fr, '') AS category_name_fr,
           COALESCE(c.name_ar, '') AS category_name_ar,
           COALESCE(c.name_en, '') AS category_name_en,
           COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN oi.quantity ELSE 0 END), 0)::int AS units_sold,
           COALESCE(COUNT(DISTINCT CASE WHEN o.id IS NOT NULL THEN o.id END), 0)::int AS orders_count,
           COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN oi.line_total_dzd ELSE 0 END), 0)::int AS revenue_dzd,
           COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN (oi.unit_price_dzd - oi.unit_purchase_price_dzd) * oi.quantity ELSE 0 END), 0)::int AS profit_dzd
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
         GROUP BY p.id, c.name_fr, c.name_ar, c.name_en
         ORDER BY units_sold DESC, revenue_dzd DESC, orders_count DESC, p.id ASC`
      );

      res.json({
        summary: {
          ...summary,
          ...(salesMargin || {
            sold_retail_dzd: 0,
            sold_purchase_dzd: 0,
            realized_profit_dzd: 0,
          }),
          ...(inventoryMargin || {
            inventory_retail_dzd: 0,
            inventory_purchase_dzd: 0,
            inventory_profit_dzd: 0,
            avg_unit_margin_dzd: 0,
          }),
        },
        lowStock,
        topWilayas,
        productSales,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/orders', async (req, res, next) => {
    try {
      const { status } = req.query;
      const params = [];
      let where = '';
      if (status && status !== 'all') {
        where = 'WHERE o.status = $1';
        params.push(status);
      }

      const { rows: orders } = await db.query(
        `SELECT o.*, w.name_fr AS wilaya_name_fr
         FROM orders o
         JOIN wilayas w ON w.code = o.wilaya_code
         ${where}
         ORDER BY o.created_at DESC
         LIMIT 100`,
        params
      );

      if (orders.length > 0) {
        const orderIds = orders.map((o) => o.id);
        const { rows: items } = await db.query(
          'SELECT * FROM order_items WHERE order_id = ANY($1::int[])',
          [orderIds]
        );
        const byOrder = new Map();
        for (const item of items) {
          if (!byOrder.has(item.order_id)) byOrder.set(item.order_id, []);
          byOrder.get(item.order_id).push(item);
        }
        for (const o of orders) {
          o.items = byOrder.get(o.id) || [];
        }
      }

      res.json({ orders });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/orders/:id/status', async (req, res, next) => {
    const { status } = req.body;
    const allowed = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT id, status FROM orders WHERE id = $1 FOR UPDATE', [
        req.params.id,
      ]);
      if (rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found' });
      }

      const prevStatus = rows[0].status;
      if (prevStatus !== 'cancelled' && status === 'cancelled') {
        const { rows: items } = await client.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL',
          [req.params.id]
        );
        for (const item of items) {
          await client.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [
            item.quantity,
            item.product_id,
          ]);
        }
      }

      await client.query('UPDATE orders SET status = $1 WHERE id = $2', [status, req.params.id]);
      await client.query('COMMIT');
      return res.json({ message: 'Status updated', status });
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  });

  router.get('/products', async (_req, res, next) => {
    try {
      await ensureAdminSchema();
      const { rows: products } = await db.query(
        `SELECT p.*, c.name_fr AS category_name_fr, c.name_ar AS category_name_ar, c.name_en AS category_name_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.id DESC`
      );
      res.json({ products });
    } catch (err) {
      next(err);
    }
  });

  const ALLOWED_AUDIENCES = new Set(['woman', 'man', 'kids-babys', 'unisex']);

  router.post('/products', async (req, res, next) => {
    try {
      await ensureAdminSchema();
      const {
        categoryId,
        slug,
        sku,
        brand = 'Yasmine Beauté',
        audience = 'woman',
        nameFr,
        nameAr,
        nameEn,
        subtitleFr = '',
        subtitleAr = '',
        subtitleEn = '',
        descriptionFr,
        descriptionAr = '',
        descriptionEn = '',
        ingredients = '',
        skinType = 'Tous types de peaux',
        volumeLabel = '50 ml',
        priceDzd,
        purchasePriceDzd = 0,
        compareAtDzd = null,
        stock = 20,
        imageUrl = '/images/skincare-serum.jpg',
        shades = null,
        isFeatured = false,
        isBestseller = false,
      } = req.body;

      if (!categoryId || !nameFr || priceDzd === undefined || priceDzd === '') {
        return res.status(400).json({ error: 'Category, French name, and price in DZD are required' });
      }
      if (!Number.isFinite(Number(priceDzd)) || Number(priceDzd) < 0) {
        return res.status(400).json({ error: 'Selling price must be a non-negative number' });
      }
      if (!Number.isFinite(Number(purchasePriceDzd)) || Number(purchasePriceDzd) < 0) {
        return res.status(400).json({ error: 'Purchase price must be a non-negative number' });
      }
      const normalizedAudience = ALLOWED_AUDIENCES.has(audience) ? audience : 'woman';

      const finalSlug =
        slug ||
        `${nameFr
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
      const finalSku = sku || `YB-${Date.now().toString().slice(-6)}`;

      const { rows } = await db.query(
        `INSERT INTO products (
           category_id, slug, sku, brand, audience, name_fr, name_ar, name_en,
           subtitle_fr, subtitle_ar, subtitle_en, description_fr, description_ar, description_en,
           ingredients, skin_type, volume_label, price_dzd, purchase_price_dzd, compare_at_dzd,
           stock, image_url, shades_json, is_featured, is_bestseller, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23::jsonb, $24, $25, TRUE)
         RETURNING id`,
        [
          Number(categoryId),
          finalSlug,
          finalSku,
          brand,
          normalizedAudience,
          nameFr.trim(),
          (nameAr || nameFr).trim(),
          (nameEn || nameFr).trim(),
          subtitleFr,
          subtitleAr || subtitleFr,
          subtitleEn || subtitleFr,
          descriptionFr || nameFr,
          descriptionAr || descriptionFr || nameFr,
          descriptionEn || descriptionFr || nameFr,
          ingredients,
          skinType,
          volumeLabel,
          Math.round(Number(priceDzd)),
          Math.round(Number(purchasePriceDzd || 0)),
          compareAtDzd ? Number(compareAtDzd) : null,
          Number(stock),
          imageUrl,
          shades ? JSON.stringify(shades) : null,
          Boolean(isFeatured),
          Boolean(isBestseller),
        ]
      );

      return res.status(201).json({ id: rows[0].id, slug: finalSlug });
    } catch (err) {
      return next(err);
    }
  });

  router.put('/products/:id', async (req, res, next) => {
    try {
      await ensureAdminSchema();
      const {
        categoryId,
        sku,
        brand,
        audience,
        nameFr,
        nameAr,
        nameEn,
        subtitleFr,
        subtitleAr,
        subtitleEn,
        descriptionFr,
        descriptionAr,
        descriptionEn,
        ingredients,
        skinType,
        volumeLabel,
        priceDzd,
        purchasePriceDzd,
        compareAtDzd,
        stock,
        imageUrl,
        isActive,
        isFeatured,
        isBestseller,
      } = req.body;

      if (purchasePriceDzd !== undefined && (!Number.isFinite(Number(purchasePriceDzd)) || Number(purchasePriceDzd) < 0)) {
        return res.status(400).json({ error: 'Purchase price must be a non-negative number' });
      }
      if (audience !== undefined && !ALLOWED_AUDIENCES.has(audience)) {
        return res.status(400).json({ error: 'Invalid audience category' });
      }

      const hasCompareAt = compareAtDzd !== undefined;
      const compareAtVal =
        compareAtDzd === null || compareAtDzd === '' ? null : Number(compareAtDzd);

      const result = await db.query(
        `UPDATE products
         SET category_id = COALESCE($1::int, category_id),
             sku = COALESCE($2::text, sku),
             brand = COALESCE($3::text, brand),
             name_fr = COALESCE($4::text, name_fr),
             name_ar = COALESCE($5::text, name_ar),
             name_en = COALESCE($6::text, name_en),
             subtitle_fr = COALESCE($7::text, subtitle_fr),
             description_fr = COALESCE($8::text, description_fr),
             description_ar = COALESCE($9::text, description_ar),
             description_en = COALESCE($10::text, description_en),
             ingredients = COALESCE($11::text, ingredients),
             skin_type = COALESCE($12::text, skin_type),
             volume_label = COALESCE($13::text, volume_label),
             price_dzd = COALESCE($14::int, price_dzd),
             compare_at_dzd = CASE WHEN $15::boolean THEN $16::int ELSE compare_at_dzd END,
             stock = COALESCE($17::int, stock),
             image_url = COALESCE($18::text, image_url),
             is_active = COALESCE($19::boolean, is_active),
             is_featured = COALESCE($20::boolean, is_featured),
             is_bestseller = COALESCE($21::boolean, is_bestseller),
             purchase_price_dzd = COALESCE($22::int, purchase_price_dzd),
             audience = COALESCE($23::text, audience),
             subtitle_ar = COALESCE($24::text, subtitle_ar),
             subtitle_en = COALESCE($25::text, subtitle_en)
         WHERE id = $26::int`,
        [
          categoryId !== undefined ? Number(categoryId) : null,
          sku !== undefined ? String(sku).trim() : null,
          brand !== undefined ? String(brand).trim() : null,
          nameFr !== undefined ? String(nameFr).trim() : null,
          nameAr !== undefined ? String(nameAr).trim() : null,
          nameEn !== undefined ? String(nameEn).trim() : null,
          subtitleFr !== undefined ? subtitleFr : null,
          descriptionFr !== undefined ? descriptionFr : null,
          descriptionAr !== undefined ? descriptionAr : null,
          descriptionEn !== undefined ? descriptionEn : null,
          ingredients !== undefined ? ingredients : null,
          skinType !== undefined ? skinType : null,
          volumeLabel !== undefined ? volumeLabel : null,
          priceDzd !== undefined ? Number(priceDzd) : null,
          hasCompareAt,
          hasCompareAt ? compareAtVal : null,
          stock !== undefined ? Number(stock) : null,
          imageUrl !== undefined ? imageUrl : null,
          isActive !== undefined ? Boolean(isActive) : null,
          isFeatured !== undefined ? Boolean(isFeatured) : null,
          isBestseller !== undefined ? Boolean(isBestseller) : null,
          purchasePriceDzd !== undefined ? Math.round(Number(purchasePriceDzd)) : null,
          audience !== undefined ? audience : null,
          subtitleAr !== undefined ? subtitleAr : null,
          subtitleEn !== undefined ? subtitleEn : null,
          Number(req.params.id),
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json({ message: 'Product updated' });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/products/:id', async (req, res, next) => {
    try {
      const result = await db.query('DELETE FROM products WHERE id = $1::int', [
        Number(req.params.id),
      ]);
      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json({ message: 'Product removed', id: Number(req.params.id) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/wilayas', async (_req, res, next) => {
    try {
      const { rows } = await db.query(
        `SELECT code, name_fr, name_ar, name_en, home_fee_dzd, stopdesk_fee_dzd, estimated_days, is_active
         FROM wilayas
         ORDER BY code ASC`
      );
      return res.json({ wilayas: rows });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/wilayas/:code', async (req, res, next) => {
    try {
      const { homeFeeDzd, stopdeskFeeDzd, estimatedDays, isActive } = req.body || {};

      if (homeFeeDzd !== undefined && (!Number.isFinite(Number(homeFeeDzd)) || Number(homeFeeDzd) < 0)) {
        return res.status(400).json({ error: 'Les frais à domicile doivent être un montant positif.' });
      }
      if (
        stopdeskFeeDzd !== undefined &&
        (!Number.isFinite(Number(stopdeskFeeDzd)) || Number(stopdeskFeeDzd) < 0)
      ) {
        return res.status(400).json({ error: 'Les frais Stop-Desk doivent être un montant positif.' });
      }
      if (estimatedDays !== undefined && !String(estimatedDays).trim()) {
        return res.status(400).json({ error: 'Le délai estimé est requis.' });
      }

      const result = await db.query(
        `UPDATE wilayas
         SET home_fee_dzd = COALESCE($1::int, home_fee_dzd),
             stopdesk_fee_dzd = COALESCE($2::int, stopdesk_fee_dzd),
             estimated_days = COALESCE($3::text, estimated_days),
             is_active = COALESCE($4::boolean, is_active)
         WHERE code = $5::char(2)`,
        [
          homeFeeDzd !== undefined ? Math.round(Number(homeFeeDzd)) : null,
          stopdeskFeeDzd !== undefined ? Math.round(Number(stopdeskFeeDzd)) : null,
          estimatedDays !== undefined ? String(estimatedDays).trim().slice(0, 20) : null,
          isActive !== undefined ? Boolean(isActive) : null,
          String(req.params.code).padStart(2, '0'),
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ error: 'Wilaya introuvable' });
      }
      return res.json({ message: 'Wilaya shipping updated' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
