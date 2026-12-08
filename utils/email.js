import nodemailer from 'nodemailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDzdAmount(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('fr-FR')} DA`;
}

export function normalizeRecipientList(to) {
  const rawList = Array.isArray(to) ? to : String(to || '').split(',');
  const seen = new Set();
  const valid = [];

  for (const item of rawList) {
    const email = String(item || '').trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email) || seen.has(email)) continue;
    seen.add(email);
    valid.push(email);
  }

  return valid;
}

export function buildNewOrderAdminEmail(orderData) {
  const {
    orderNumber,
    customerName,
    customerPhone,
    customerEmail,
    wilayaCode,
    wilayaName,
    commune,
    address,
    deliveryType,
    subtotalDzd,
    shippingFeeDzd,
    discountDzd,
    totalDzd,
    promoCode,
    notes,
    items = [],
  } = orderData;

  const subject = `[BON PRIX] Nouvelle commande ${orderNumber} — ${formatDzdAmount(totalDzd)}`;
  const deliveryLabel = deliveryType === 'stopdesk' ? 'Point Relais (Stop-Desk)' : 'Livraison à domicile';

  const textLines = [
    `Nouvelle commande reçue sur BON PRIX`,
    `========================================`,
    `Numéro de commande : ${orderNumber}`,
    `Total à encaisser (COD) : ${formatDzdAmount(totalDzd)}`,
    ``,
    `Client :`,
    `- Nom : ${customerName}`,
    `- Téléphone : ${customerPhone}`,
    `- Email : ${customerEmail || 'Non renseigné'}`,
    `- Wilaya : ${wilayaCode} - ${wilayaName}`,
    `- Commune : ${commune}`,
    `- Adresse : ${address}`,
    `- Mode de livraison : ${deliveryLabel}`,
    notes ? `- Notes : ${notes}` : null,
    ``,
    `Produits commandés :`,
    ...items.map(
      (item) =>
        `- ${item.productName}${item.shade ? ` (${item.shade})` : ''} × ${item.quantity} — ${formatDzdAmount(item.lineTotalDzd)}`
    ),
    ``,
    `Sous-total : ${formatDzdAmount(subtotalDzd)}`,
    `Frais de livraison : ${formatDzdAmount(shippingFeeDzd)}`,
    discountDzd > 0
      ? `Remise${promoCode ? ` (${promoCode})` : ''} : -${formatDzdAmount(discountDzd)}`
      : null,
    `Total : ${formatDzdAmount(totalDzd)}`,
  ].filter((line) => line !== null);

  const itemsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5dccf; color: #1e1d1b;">
          <strong>${escapeHtml(item.productName)}</strong>
          ${item.shade ? `<br/><span style="font-size: 12px; color: #6e675f;">Teinte : ${escapeHtml(item.shade)}</span>` : ''}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5dccf; text-align: center; color: #1e1d1b;">
          ${Number(item.quantity || 0)}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5dccf; text-align: right; color: #1e1d1b;">
          ${escapeHtml(formatDzdAmount(item.unitPriceDzd))}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #e5dccf; text-align: right; font-weight: 600; color: #1b3b2b;">
          ${escapeHtml(formatDzdAmount(item.lineTotalDzd))}
        </td>
      </tr>`
    )
    .join('');

  const html = `
  <div style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #faf7f2; padding: 24px; color: #1e1d1b;">
    <div style="max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e5dccf; border-radius: 12px; overflow: hidden;">
      <div style="background: #1b3b2b; color: #faf7f2; padding: 20px 24px;">
        <div style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #c59b5f;">BON PRIX • Notification Admin</div>
        <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 700;">Nouvelle commande ${escapeHtml(orderNumber)}</h1>
      </div>

      <div style="padding: 24px;">
        <div style="background: #f6efe3; border: 1px solid #e5dccf; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px;">
          <div style="font-size: 13px; color: #6e675f;">Montant total à payer à la livraison</div>
          <div style="font-size: 24px; font-weight: 700; color: #1b3b2b; margin-top: 2px;">${escapeHtml(formatDzdAmount(totalDzd))}</div>
        </div>

        <h2 style="font-size: 16px; color: #1b3b2b; margin: 0 0 10px;">Coordonnées du client</h2>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 22px; font-size: 14px;">
          <tr><td style="padding: 5px 0; color: #6e675f; width: 150px;">Client</td><td style="padding: 5px 0;"><strong>${escapeHtml(customerName)}</strong></td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Téléphone</td><td style="padding: 5px 0;"><strong>${escapeHtml(customerPhone)}</strong></td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Email</td><td style="padding: 5px 0;">${escapeHtml(customerEmail || 'Non renseigné')}</td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Wilaya</td><td style="padding: 5px 0;">${escapeHtml(wilayaCode)} - ${escapeHtml(wilayaName)}</td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Commune</td><td style="padding: 5px 0;">${escapeHtml(commune)}</td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Adresse</td><td style="padding: 5px 0;">${escapeHtml(address)}</td></tr>
          <tr><td style="padding: 5px 0; color: #6e675f;">Livraison</td><td style="padding: 5px 0;">${escapeHtml(deliveryLabel)}</td></tr>
          ${notes ? `<tr><td style="padding: 5px 0; color: #6e675f;">Notes</td><td style="padding: 5px 0;">${escapeHtml(notes)}</td></tr>` : ''}
        </table>

        <h2 style="font-size: 16px; color: #1b3b2b; margin: 0 0 10px;">Articles commandés</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 18px;">
          <thead>
            <tr style="background: #f2ebe1; color: #1b3b2b;">
              <th style="padding: 10px 12px; text-align: left;">Produit</th>
              <th style="padding: 10px 12px; text-align: center;">Qté</th>
              <th style="padding: 10px 12px; text-align: right;">P.U.</th>
              <th style="padding: 10px 12px; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="border-top: 1px solid #e5dccf; padding-top: 12px; font-size: 14px; text-align: right;">
          <div style="margin-bottom: 4px; color: #6e675f;">Sous-total : <strong>${escapeHtml(formatDzdAmount(subtotalDzd))}</strong></div>
          <div style="margin-bottom: 4px; color: #6e675f;">Livraison : <strong>${escapeHtml(formatDzdAmount(shippingFeeDzd))}</strong></div>
          ${
            discountDzd > 0
              ? `<div style="margin-bottom: 4px; color: #b85a3a;">Remise${promoCode ? ` (${escapeHtml(promoCode)})` : ''} : <strong>-${escapeHtml(formatDzdAmount(discountDzd))}</strong></div>`
              : ''
          }
          <div style="font-size: 17px; color: #1b3b2b; margin-top: 8px;">Total : <strong>${escapeHtml(formatDzdAmount(totalDzd))}</strong></div>
        </div>
      </div>
    </div>
  </div>`;

  return {
    subject,
    text: textLines.join('\n'),
    html,
  };
}

function getSmtpConfig() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  let host = (process.env.SMTP_HOST || '').trim();

  if (!host && user.toLowerCase().endsWith('@gmail.com')) {
    host = 'smtp.gmail.com';
  }

  const secure = process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465;
  const port = Number(process.env.SMTP_PORT || (secure ? 465 : 587));
  const from = (process.env.SMTP_FROM || (user ? `BON PRIX <${user}>` : '')).trim();

  if (!host || !user || !pass) {
    return null;
  }

  return { host, port, secure, auth: { user, pass }, from };
}

export function isEmailConfigured() {
  return Boolean(getSmtpConfig() || (process.env.RESEND_API_KEY || '').trim());
}

export function buildAdminPasswordResetEmail({ fullName, code, expiresMinutes = 15 }) {
  const safeName = escapeHtml(fullName || 'Administrateur Principal');
  const safeCode = escapeHtml(code);
  const subject = `[BON PRIX] Code de réinitialisation Administrateur Principal : ${code}`;

  const text = [
    `Bonjour ${fullName || 'Administrateur Principal'},`,
    '',
    `Vous avez demandé la réinitialisation du mot de passe de votre compte Administrateur Principal BON PRIX.`,
    `Votre code de vérification (valable ${expiresMinutes} minutes) :`,
    '',
    `    ${code}`,
    '',
    `Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.`,
  ].join('\n');

  const html = `
  <div style="font-family: 'Helvetica Neue', Arial, sans-serif; background: #faf7f2; padding: 24px; color: #1e1d1b;">
    <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e5dccf; border-radius: 12px; overflow: hidden;">
      <div style="background: #1b3b2b; color: #faf7f2; padding: 20px 24px;">
        <div style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #c59b5f;">BON PRIX • Sécurité Administrateur</div>
        <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">Code de vérification par email</h1>
      </div>
      <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 12px;">Bonjour <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 18px; color: #4a453f;">
          Utilisez le code ci-dessous pour vérifier votre identité et définir un nouveau mot de passe pour l’espace <strong>Administrateur Principal</strong> :
        </p>
        <div style="background: #f6efe3; border: 1px solid #c59b5f; border-radius: 10px; padding: 16px; text-align: center; margin-bottom: 18px;">
          <div style="font-size: 30px; font-weight: 800; letter-spacing: 0.28em; color: #1b3b2b; font-family: monospace;">${safeCode}</div>
          <div style="font-size: 12px; color: #6e675f; margin-top: 6px;">Ce code expire dans ${Number(expiresMinutes)} minutes</div>
        </div>
        <p style="margin: 0; font-size: 12px; color: #6e675f;">
          Si vous n’êtes pas à l’origine de cette demande, ne partagez jamais ce code et ignorez cet email.
        </p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

const DEFAULT_RESEND_FROM = 'BON PRIX <onboarding@resend.dev>';

function parseResendTestingEmail(errMessage) {
  const match = String(errMessage || '').match(
    /You can only send testing emails to your own email address \(([^)\s]+@[^)\s]+)\)/i
  );
  return match ? match[1].trim().toLowerCase() : null;
}

function isResendUnverifiedDomainError(errMessage) {
  return /domain is not verified/i.test(String(errMessage || ''));
}

async function postResendEmail({ resendApiKey, from, to, subject, text, html, fetchImpl }) {
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      text,
      html,
    }),
  });

  if (res.ok) {
    const data = await res.json().catch(() => ({}));
    return { ok: true, data };
  }

  const errBody = await res.text().catch(() => '');
  let errMessage = errBody;
  try {
    const parsed = JSON.parse(errBody);
    if (parsed?.message) {
      errMessage = parsed.message;
    }
  } catch {
    // Non-JSON error response
  }

  return { ok: false, status: res.status, errBody, errMessage };
}

async function sendWithResend({ resendApiKey, recipients, subject, text, html, fetchImpl = fetch }) {
  const configuredFrom = (process.env.SMTP_FROM || DEFAULT_RESEND_FROM).trim();
  let activeFrom = configuredFrom;
  let attempt = await postResendEmail({
    resendApiKey,
    from: activeFrom,
    to: recipients,
    subject,
    text,
    html,
    fetchImpl,
  });

  if (attempt.ok) {
    return {
      sent: true,
      provider: 'resend',
      messageId: attempt.data.id || null,
      recipients,
    };
  }

  if (attempt.status === 403) {
    if (activeFrom !== DEFAULT_RESEND_FROM && isResendUnverifiedDomainError(attempt.errMessage)) {
      activeFrom = DEFAULT_RESEND_FROM;
      attempt = await postResendEmail({
        resendApiKey,
        from: activeFrom,
        to: recipients,
        subject,
        text,
        html,
        fetchImpl,
      });

      if (attempt.ok) {
        console.warn(
          `[Mailer] Configured SMTP_FROM domain is unverified in Resend; sent via ${DEFAULT_RESEND_FROM}`
        );
        return {
          sent: true,
          provider: 'resend',
          messageId: attempt.data.id || null,
          recipients,
        };
      }
    }

    const allowedTestingEmail = parseResendTestingEmail(attempt.errMessage);
    if (allowedTestingEmail) {
      if (recipients.includes(allowedTestingEmail)) {
        const filteredAttempt = await postResendEmail({
          resendApiKey,
          from: activeFrom,
          to: [allowedTestingEmail],
          subject,
          text,
          html,
          fetchImpl,
        });

        if (filteredAttempt.ok) {
          const skippedRecipients = recipients.filter((email) => email !== allowedTestingEmail);
          console.warn(
            `[Mailer] Resend testing mode: delivered to ${allowedTestingEmail}; skipped unverified recipient(s): ${skippedRecipients.join(', ')}`
          );
          return {
            sent: true,
            provider: 'resend',
            messageId: filteredAttempt.data.id || null,
            recipients: [allowedTestingEmail],
            skippedRecipients,
            testingModeRestricted: true,
          };
        }

        attempt = filteredAttempt;
      } else {
        console.warn(
          `[Mailer] Resend testing mode: only ${allowedTestingEmail} can receive emails until a domain is verified at resend.com/domains — skipping delivery to: ${recipients.join(', ')}`
        );
        return {
          sent: false,
          provider: 'resend',
          reason: 'resend_testing_restriction',
          allowedTestingEmail,
          recipients,
        };
      }
    }

    if (attempt.status === 403 && isResendUnverifiedDomainError(attempt.errMessage)) {
      console.warn(
        `[Mailer] Resend domain not verified (${attempt.errMessage}) — skipping delivery to: ${recipients.join(', ')}`
      );
      return {
        sent: false,
        provider: 'resend',
        reason: 'resend_domain_unverified',
        error: attempt.errMessage,
        recipients,
      };
    }
  }

  throw new Error(`Resend API error (${attempt.status}): ${attempt.errBody}`);
}

export async function sendEmail({ to, subject, text, html }, { fetchImpl = fetch } = {}) {
  const recipients = normalizeRecipientList(to);
  if (recipients.length === 0) {
    return { sent: false, reason: 'no_recipients', recipients: [] };
  }

  const smtpConfig = getSmtpConfig();
  if (smtpConfig) {
    const transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: smtpConfig.auth,
    });

    const info = await transporter.sendMail({
      from: smtpConfig.from,
      to: recipients.join(', '),
      subject,
      text,
      html,
    });

    return {
      sent: true,
      provider: 'smtp',
      messageId: info.messageId,
      recipients,
    };
  }

  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    return sendWithResend({
      resendApiKey,
      recipients,
      subject,
      text,
      html,
      fetchImpl,
    });
  }

  console.warn(
    `[Mailer] SMTP/Resend not configured — skipping admin email for ${recipients.length} recipient(s): ${recipients.join(', ')}`
  );
  return {
    sent: false,
    reason: 'not_configured',
    recipients,
  };
}

export async function notifyAdminsOfNewOrder({ dbClient, orderData, mailer = sendEmail }) {
  const { rows: adminRows } = await dbClient.query(
    "SELECT id, full_name, email FROM users WHERE role = 'admin' AND email IS NOT NULL"
  );

  const envExtraAdmins = (process.env.ADMIN_NOTIFICATION_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  const recipients = normalizeRecipientList([
    ...adminRows.map((row) => row.email),
    ...envExtraAdmins,
  ]);

  if (recipients.length === 0) {
    return { sent: false, reason: 'no_admin_emails', recipients: [] };
  }

  const { subject, text, html } = buildNewOrderAdminEmail(orderData);
  return mailer({
    to: recipients,
    subject,
    text,
    html,
  });
}
