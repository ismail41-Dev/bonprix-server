import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';
import { createMockPool } from '../db/mockPool.js';
import { signToken } from '../middleware/auth.js';
import {
  calculateOrderTotals,
  isValidAlgerianPhone,
  normalizeAlgerianPhone,
} from '../utils/algeria.js';
import { sendEmail } from '../utils/email.js';

test('Algerian mobile phone validation and normalization', () => {
  assert.equal(normalizeAlgerianPhone('+213 550 12 34 56'), '0550123456');
  assert.equal(normalizeAlgerianPhone('00213-661-98-76-54'), '0661987654');
  assert.equal(isValidAlgerianPhone('0550123456'), true);
  assert.equal(isValidAlgerianPhone('0661987654'), true);
  assert.equal(isValidAlgerianPhone('0770112233'), true);
  assert.equal(isValidAlgerianPhone('+213770112233'), true);
  assert.equal(isValidAlgerianPhone('021123456'), false);
  assert.equal(isValidAlgerianPhone('12345'), false);
});

test('Order totals calculation for Algeria home & stop-desk delivery + promos', () => {
  const wilayaAlger = { code: '16', home_fee_dzd: 400, stopdesk_fee_dzd: 250 };
  const items = [
    { unitPriceDzd: 4200, quantity: 1 },
    { unitPriceDzd: 1850, quantity: 2 },
  ]; // subtotal = 7900 DA

  const homeTotal = calculateOrderTotals({ items, wilaya: wilayaAlger, deliveryType: 'home' });
  assert.deepEqual(homeTotal, {
    subtotalDzd: 7900,
    shippingFeeDzd: 400,
    discountDzd: 0,
    totalDzd: 8300,
  });

  const stopdeskWithPercentPromo = calculateOrderTotals({
    items,
    wilaya: wilayaAlger,
    deliveryType: 'stopdesk',
    promo: { discount_type: 'percent', discount_value: 10, min_order_dzd: 2000 },
  });
  assert.deepEqual(stopdeskWithPercentPromo, {
    subtotalDzd: 7900,
    shippingFeeDzd: 250,
    discountDzd: 790,
    totalDzd: 7360,
  });

  const freeShippingPromo = calculateOrderTotals({
    items,
    wilaya: wilayaAlger,
    deliveryType: 'home',
    promo: { discount_type: 'free_shipping', discount_value: 0, min_order_dzd: 4000 },
  });
  assert.equal(freeShippingPromo.shippingFeeDzd, 0);
  assert.equal(freeShippingPromo.totalDzd, 7900);
});

async function withTestServer(mockDb, fn) {
  const app = createApp({ db: mockDb });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /api/wilayas and /api/products return seeded PostgreSQL-backed shapes', async () => {
  const mockDb = {
    async query(sql) {
      if (sql.includes('SELECT 1 AS ok')) return { rows: [{ ok: 1 }], rowCount: 1 };
      if (sql.includes('FROM wilayas')) {
        return {
          rows: [
            {
              code: '16',
              name_fr: 'Alger',
              name_ar: 'الجزائر',
              name_en: 'Algiers',
              home_fee_dzd: 400,
              stopdesk_fee_dzd: 250,
              estimated_days: '24h-48h',
            },
          ],
          rowCount: 1,
        };
      }
      if (sql.includes('FROM products p')) {
        return {
          rows: [
            {
              id: 1,
              slug: 'elixir-figue-de-barbarie-or',
              name_fr: 'Élixir Précieux Figue de Barbarie',
              price_dzd: 4200,
              stock: 38,
              shades_json: null,
              gallery_json: null,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 0 };
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.database, 'postgresql');

    const wilayasRes = await fetch(`${baseUrl}/api/wilayas`);
    assert.equal(wilayasRes.status, 200);
    const { wilayas } = await wilayasRes.json();
    assert.equal(wilayas[0].code, '16');

    const prodRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(prodRes.status, 200);
    const { products } = await prodRes.json();
    assert.equal(products[0].price_dzd, 4200);
  });
});

test('POST /api/orders validates Algerian phone and executes transactional order insert', async () => {
  const executedQueries = [];
  const mockClient = {
    release() {},
    async query(sql, params) {
      const firstLine = sql.trim().split('\n')[0];
      executedQueries.push(firstLine);
      if (sql.includes('FROM wilayas')) {
        return {
          rows: [{ code: '31', name_fr: 'Oran', home_fee_dzd: 600, stopdesk_fee_dzd: 350, estimated_days: '1-2 jours' }],
          rowCount: 1,
        };
      }
      if (sql.includes('FROM products WHERE id = $1 FOR UPDATE')) {
        return {
          rows: [{ id: 1, name_fr: 'Élixir Précieux', price_dzd: 4200, stock: 10, is_active: true }],
          rowCount: 1,
        };
      }
      if (sql.includes('INSERT INTO orders')) {
        assert.equal(params[3], '0550112233');
        assert.equal(params[11], 8400);
        assert.equal(params[12], 350);
        assert.equal(params[14], 8750);
        return { rows: [{ id: 99 }], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    },
  };

  const mockDb = {
    async connect() {
      return mockClient;
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Amina Benali',
        customerPhone: '+213 550 11 22 33',
        wilayaCode: '31',
        commune: 'Bir El Djir',
        address: 'Résidence Les Oliviers',
        items: [{ productId: 1, quantity: 2 }],
      }),
    });
    assert.equal(unauthRes.status, 401);

    const customerToken = signToken({
      id: 2,
      email: 'amina@example.dz',
      role: 'customer',
      full_name: 'Amina Benali',
    });

    const badRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        customerName: 'Amina',
        customerPhone: '123',
        wilayaCode: '31',
        commune: 'Es Senia',
        address: 'Rue 1',
        items: [{ productId: 1, quantity: 2 }],
      }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        customerName: 'Amina Benali',
        customerPhone: '+213 550 11 22 33',
        wilayaCode: '31',
        commune: 'Bir El Djir',
        address: 'Résidence Les Oliviers',
        deliveryType: 'stopdesk',
        paymentMethod: 'cod',
        items: [{ productId: 1, quantity: 2 }],
      }),
    });
    assert.equal(okRes.status, 201);
    const data = await okRes.json();
    assert.equal(data.order.totalDzd, 8750);
    assert.equal(data.order.shippingFeeDzd, 350);
    assert.ok(executedQueries.includes('BEGIN'));
    assert.ok(executedQueries.includes('COMMIT'));
  });
});

test('DELETE /api/admin/products/:id requires admin and removes product', async () => {
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('FROM users WHERE id = $1')) {
        return {
          rows: [{ id: 1, full_name: 'Owner', email: 'owner@bonprix.dz', role: 'admin', is_primary_admin: true }],
          rowCount: 1,
        };
      }
      if (sql.includes('DELETE FROM products WHERE id = $1::int')) {
        return { rows: [], rowCount: Number(params[0]) === 12 ? 1 : 0 };
      }
      return { rows: [], rowCount: 0 };
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/admin/products/12`, { method: 'DELETE' });
    assert.equal(unauthRes.status, 401);

    const adminToken = signToken({
      id: 1,
      email: 'owner@bonprix.dz',
      role: 'admin',
      is_primary_admin: true,
      full_name: 'Owner',
    });

    const delRes = await fetch(`${baseUrl}/api/admin/products/12`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
    const body = await delRes.json();
    assert.equal(body.id, 12);

    const missingRes = await fetch(`${baseUrl}/api/admin/products/999`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(missingRes.status, 404);
  });
});

test('PUT /api/admin/products/:id updates product fields and preserves omitted compareAt', async () => {
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('FROM users WHERE id = $1')) {
        return {
          rows: [{ id: 1, full_name: 'Owner', email: 'owner@bonprix.dz', role: 'admin', is_primary_admin: true }],
          rowCount: 1,
        };
      }
      if (sql.includes('UPDATE products')) {
        const id = Number(params[params.length - 1]);
        if (id === 1) {
          assert.equal(params[3], 'Nouveau Nom');
          assert.equal(params[13], 3500);
          return { rows: [], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 0 };
    },
  };

  await withTestServer(mockDb, async (baseUrl) => {
    const adminToken = signToken({
      id: 1,
      email: 'owner@bonprix.dz',
      role: 'admin',
      is_primary_admin: true,
      full_name: 'Owner',
    });

    const okRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nameFr: 'Nouveau Nom', priceDzd: 3500 }),
    });
    assert.equal(okRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/api/admin/products/999`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nameFr: 'X', priceDzd: 1000 }),
    });
    assert.equal(missingRes.status, 404);
  });
});

test('POST /api/auth/google verifies ID token and creates or signs in user', async () => {
  const users = [];
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('FROM users WHERE email = $1')) {
        const found = users.find((u) => u.email === params[0]);
        return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
      }
      if (sql.startsWith('INSERT INTO users')) {
        const [full_name, email, phone, password_hash] = params;
        const created = {
          id: users.length + 1,
          full_name,
          email,
          phone,
          password_hash,
          role: 'customer',
          wilaya_code: null,
          commune: null,
          address: null,
        };
        users.push(created);
        return { rows: [{ id: created.id }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
  };

  const app = createApp({
    db: mockDb,
    async verifyGoogleIdToken(token) {
      if (token === 'valid-new') {
        return { email: 'Sara.Alger@gmail.com', email_verified: true, name: 'Sara K.' };
      }
      if (token === 'unverified') {
        return { email: 'unverified@gmail.com', email_verified: false, name: 'Test' };
      }
      throw new Error('bad token');
    },
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const missingRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);

    const unverifiedRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'unverified' }),
    });
    assert.equal(unverifiedRes.status, 401);

    const createRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-new' }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(createdBody.isNew, true);
    assert.equal(createdBody.user.email, 'sara.alger@gmail.com');
    assert.equal(createdBody.user.full_name, 'Sara K.');
    assert.equal(createdBody.user.password_hash, undefined);
    assert.ok(createdBody.token);

    const existingRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-new' }),
    });
    assert.equal(existingRes.status, 200);
    const existingBody = await existingRes.json();
    assert.equal(existingBody.isNew, false);
    assert.equal(existingBody.user.id, createdBody.user.id);
    assert.equal(existingBody.user.password_hash, undefined);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Facebook OAuth flow verifies state, provisions PostgreSQL user, and enforces one-time ticket exchange', async () => {
  const prevId = process.env.FACEBOOK_APP_ID;
  const prevSecret = process.env.FACEBOOK_APP_SECRET;
  const users = [];

  const mockDb = {
    async query(sql, params) {
      if (sql.includes('FROM users WHERE email = $1')) {
        const found = users.find((u) => u.email === params[0]);
        return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
      }
      if (sql.includes('FROM users WHERE id = $1')) {
        const found = users.find((u) => u.id === Number(params[0]));
        if (!found) return { rows: [], rowCount: 0 };
        const { password_hash: _ignored, ...safe } = found;
        return { rows: [safe], rowCount: 1 };
      }
      if (sql.startsWith('INSERT INTO users')) {
        const [full_name, email, phone, password_hash] = params;
        const created = {
          id: users.length + 1,
          full_name,
          email,
          phone,
          password_hash,
          role: 'customer',
          wilaya_code: null,
          commune: null,
          address: null,
        };
        users.push(created);
        return { rows: [{ id: created.id }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
  };

  const app = createApp({
    db: mockDb,
    async exchangeFacebookCode(code) {
      if (code === 'fb-code-1') {
        return { id: '998877', name: 'Yanis Alger', email: 'Yanis.FB@example.com' };
      }
      throw new Error('bad code');
    },
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;
    const unconfiguredRes = await fetch(`${baseUrl}/api/auth/facebook/url`);
    assert.equal(unconfiguredRes.status, 503);

    process.env.FACEBOOK_APP_ID = '1234567890';
    process.env.FACEBOOK_APP_SECRET = 'test-secret';

    const urlRes = await fetch(`${baseUrl}/api/auth/facebook/url`);
    assert.equal(urlRes.status, 200);
    const { url } = await urlRes.json();
    const parsedUrl = new URL(url);
    assert.equal(parsedUrl.origin, 'https://www.facebook.com');
    const state = parsedUrl.searchParams.get('state');
    assert.ok(state);

    const badStateRes = await fetch(`${baseUrl}/auth/facebook/callback?code=fb-code-1&state=tampered`);
    assert.equal(badStateRes.status, 401);

    const callbackRes = await fetch(
      `${baseUrl}/auth/facebook/callback?code=fb-code-1&state=${encodeURIComponent(state)}`
    );
    assert.equal(callbackRes.status, 200);
    const html = await callbackRes.text();
    const match = html.match(/"ticket":"([^"]+)"/);
    assert.ok(match);
    const ticket = match[1];

    const exchangeRes = await fetch(`${baseUrl}/api/auth/facebook/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    });
    assert.equal(exchangeRes.status, 200);
    const exchangeBody = await exchangeRes.json();
    assert.equal(exchangeBody.isNew, true);
    assert.equal(exchangeBody.user.email, 'yanis.fb@example.com');
    assert.equal(exchangeBody.user.full_name, 'Yanis Alger');
    assert.ok(exchangeBody.token);

    const replayRes = await fetch(`${baseUrl}/api/auth/facebook/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    });
    assert.equal(replayRes.status, 401);
  } finally {
    if (prevId === undefined) delete process.env.FACEBOOK_APP_ID;
    else process.env.FACEBOOK_APP_ID = prevId;
    if (prevSecret === undefined) delete process.env.FACEBOOK_APP_SECRET;
    else process.env.FACEBOOK_APP_SECRET = prevSecret;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Zero-admin bootstrap locks after first Primary Admin and restricts admin creation to Primary Admin', async () => {
  const mockDb = createMockPool();

  await withTestServer(mockDb, async (baseUrl) => {
    const statusBefore = await fetch(`${baseUrl}/api/admin/bootstrap-status`);
    assert.equal(statusBefore.status, 200);
    assert.deepEqual(await statusBefore.json(), { needsBootstrap: true, adminCount: 0 });

    // Weak password rejected
    const weakRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder',
        email: 'founder@bonprix.dz',
        phone: '0799009981',
        password: 'short',
      }),
    });
    assert.equal(weakRes.status, 400);

    // Existing customer email cannot be hijacked via bootstrap
    const existingEmailRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder',
        email: 'amina@example.dz',
        phone: '0799009981',
        password: 'StrongPassword123',
      }),
    });
    assert.equal(existingEmailRes.status, 409);

    // Claim first Primary Admin
    const claimRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Smail Khodja',
        email: 'founder@bonprix.dz',
        phone: '0799009981',
        wilayaCode: '16',
        password: 'FounderPassword123!',
      }),
    });
    assert.equal(claimRes.status, 201);
    const claimData = await claimRes.json();
    assert.equal(claimData.user.role, 'admin');
    assert.equal(claimData.user.is_primary_admin, true);
    const primaryToken = claimData.token;
    assert.ok(primaryToken);

    // Bootstrap is permanently locked now
    const statusAfter = await fetch(`${baseUrl}/api/admin/bootstrap-status`);
    assert.deepEqual(await statusAfter.json(), { needsBootstrap: false, adminCount: 1 });

    const secondClaimRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Attacker',
        email: 'attacker@bonprix.dz',
        phone: '0550112233',
        password: 'AttackerPassword123!',
      }),
    });
    assert.equal(secondClaimRes.status, 403);

    // Primary Admin creates a Secondary Admin
    const createSecRes = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${primaryToken}`,
      },
      body: JSON.stringify({
        fullName: 'Karim Manager',
        email: 'karim@bonprix.dz',
        phone: '0550123456',
        wilayaCode: '16',
        password: 'ManagerPassword123!',
      }),
    });
    assert.equal(createSecRes.status, 201);
    const { admin: secAdmin } = await createSecRes.json();
    assert.equal(secAdmin.role, 'admin');
    assert.equal(secAdmin.is_primary_admin, false);
    assert.equal(secAdmin.created_by, claimData.user.id);

    // Secondary Admin logs in
    const secLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'karim@bonprix.dz',
        password: 'ManagerPassword123!',
      }),
    });
    assert.equal(secLoginRes.status, 200);
    const secLoginData = await secLoginRes.json();
    assert.equal(secLoginData.user.is_primary_admin, false);
    const secToken = secLoginData.token;

    // Secondary Admin can view dashboard & admin list
    const secListRes = await fetch(`${baseUrl}/api/admin/admins`, {
      headers: { Authorization: `Bearer ${secToken}` },
    });
    assert.equal(secListRes.status, 200);
    const secListBody = await secListRes.json();
    assert.equal(secListBody.canManageAdmins, false);
    assert.equal(secListBody.admins.length, 2);

    // Secondary Admin CANNOT create, promote, revoke, or delete admins
    const secCreateForbidden = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secToken}`,
      },
      body: JSON.stringify({
        fullName: 'Unauthorized Admin',
        email: 'unauth@bonprix.dz',
        phone: '0661112233',
        password: 'Password123!',
      }),
    });
    assert.equal(secCreateForbidden.status, 403);

    const secDeletePrimaryForbidden = await fetch(
      `${baseUrl}/api/admin/admins/${claimData.user.id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${secToken}` },
      }
    );
    assert.equal(secDeletePrimaryForbidden.status, 403);

    // Primary Admin promotes existing customer Amina
    const promoteRes = await fetch(`${baseUrl}/api/admin/admins/promote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${primaryToken}`,
      },
      body: JSON.stringify({ email: 'amina@example.dz' }),
    });
    assert.equal(promoteRes.status, 200);
    const promotedBody = await promoteRes.json();
    assert.equal(promotedBody.admin.role, 'admin');
    assert.equal(promotedBody.admin.is_primary_admin, false);

    // Primary Admin revokes Karim -> Karim's stale JWT is immediately rejected
    const revokeRes = await fetch(`${baseUrl}/api/admin/admins/${secAdmin.id}/revoke`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${primaryToken}` },
    });
    assert.equal(revokeRes.status, 200);

    const revokedDashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${secToken}` },
    });
    assert.equal(revokedDashRes.status, 403);

    // Primary Admin cannot delete self
    const selfDelRes = await fetch(`${baseUrl}/api/admin/admins/${claimData.user.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${primaryToken}` },
    });
    assert.equal(selfDelRes.status, 400);

    // Primary Admin deletes promoted secondary admin
    const delPromotedRes = await fetch(`${baseUrl}/api/admin/admins/${promotedBody.admin.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${primaryToken}` },
    });
    assert.equal(delPromotedRes.status, 200);

    // Admin updates shipping details for Wilaya 16 (Alger)
    const adminWilayasBefore = await fetch(`${baseUrl}/api/admin/wilayas`, {
      headers: { Authorization: `Bearer ${primaryToken}` },
    });
    assert.equal(adminWilayasBefore.status, 200);
    const { wilayas: allWilayas } = await adminWilayasBefore.json();
    assert.equal(allWilayas.length, 58);

    const badFeeRes = await fetch(`${baseUrl}/api/admin/wilayas/16`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${primaryToken}`,
      },
      body: JSON.stringify({ homeFeeDzd: -100 }),
    });
    assert.equal(badFeeRes.status, 400);

    const updateWilayaRes = await fetch(`${baseUrl}/api/admin/wilayas/16`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${primaryToken}`,
      },
      body: JSON.stringify({
        homeFeeDzd: 500,
        stopdeskFeeDzd: 300,
        estimatedDays: '24h',
        isActive: false,
      }),
    });
    assert.equal(updateWilayaRes.status, 200);

    // Public /api/wilayas excludes deactivated wilaya, while /api/admin/wilayas still shows all 58
    const publicWilayasRes = await fetch(`${baseUrl}/api/wilayas`);
    const { wilayas: publicWilayas } = await publicWilayasRes.json();
    assert.equal(publicWilayas.length, 57);

    const adminWilayasAfter = await fetch(`${baseUrl}/api/admin/wilayas`, {
      headers: { Authorization: `Bearer ${primaryToken}` },
    });
    const { wilayas: adminWilayasList } = await adminWilayasAfter.json();
    assert.equal(adminWilayasList.length, 58);
    const alger = adminWilayasList.find((w) => w.code === '16');
    assert.equal(alger.home_fee_dzd, 500);
    assert.equal(alger.stopdesk_fee_dzd, 300);
    assert.equal(alger.estimated_days, '24h');
    assert.equal(alger.is_active, false);
  });
});

test('Product purchasePriceDzd (prix d’achat) stays hidden on public routes and feeds dashboard margins', async () => {
  const mockDb = createMockPool();

  await withTestServer(mockDb, async (baseUrl) => {
    // 1. Public catalog and single-product endpoints never leak purchase_price_dzd
    const publicListRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(publicListRes.status, 200);
    const { products: publicProducts } = await publicListRes.json();
    assert.ok(publicProducts.length > 0);
    assert.equal(Object.hasOwn(publicProducts[0], 'purchase_price_dzd'), false);

    const publicSingleRes = await fetch(`${baseUrl}/api/products/${publicProducts[0].slug}`);
    assert.equal(publicSingleRes.status, 200);
    const { product: singlePublic } = await publicSingleRes.json();
    assert.equal(Object.hasOwn(singlePublic, 'purchase_price_dzd'), false);

    // 2. Claim Primary Admin
    const claimRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Sofiane Brahimi',
        email: 'sofiane@bonprix.dz',
        phone: '0661234567',
        wilayaCode: '16',
        password: 'FounderPassword123!',
      }),
    });
    assert.equal(claimRes.status, 201);
    const { token: adminToken } = await claimRes.json();

    // 3. Reject negative purchasePriceDzd on creation
    const badCreateRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        categoryId: 1,
        nameFr: 'Crème Test',
        priceDzd: 3000,
        purchasePriceDzd: -500,
        stock: 10,
      }),
    });
    assert.equal(badCreateRes.status, 400);

    // 4. Create product with purchasePriceDzd = 1800, priceDzd = 3000, stock = 10
    const createRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        categoryId: 1,
        nameFr: 'Sérum Éclat Gros Test',
        priceDzd: 3000,
        purchasePriceDzd: 1800,
        stock: 10,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();

    // 5. Verify admin products endpoint returns purchase_price_dzd while public still hides it
    const adminProdsRes = await fetch(`${baseUrl}/api/admin/products`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminProdsRes.status, 200);
    const { products: adminProducts } = await adminProdsRes.json();
    const createdAdminProd = adminProducts.find((p) => p.id === created.id);
    assert.equal(createdAdminProd.purchase_price_dzd, 1800);
    assert.equal(createdAdminProd.price_dzd, 3000);

    const publicAfterCreate = await fetch(`${baseUrl}/api/products/${created.slug}`);
    const { product: publicNewProd } = await publicAfterCreate.json();
    assert.equal(Object.hasOwn(publicNewProd, 'purchase_price_dzd'), false);

    // 6. Verify dashboard inventory margin baseline before orders
    const dashBeforeRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashBeforeRes.status, 200);
    const dashBefore = await dashBeforeRes.json();
    assert.equal(dashBefore.summary.realized_profit_dzd, 0);
    assert.equal(
      dashBefore.summary.inventory_profit_dzd,
      dashBefore.summary.inventory_retail_dzd - dashBefore.summary.inventory_purchase_dzd
    );
    const initialInventoryProfit = dashBefore.summary.inventory_profit_dzd;

    // 7. Customer places order for 3 units of the new product (unit margin = 3000 - 1800 = 1200 => 3600 total)
    const customerToken = signToken({
      id: 1,
      email: 'amina@example.dz',
      role: 'customer',
      full_name: 'Amina Benali',
    });
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        customerName: 'Amina Benali',
        customerPhone: '0661987654',
        wilayaCode: '16',
        commune: 'Bab Ezzouar',
        address: 'Cité 05 Juillet',
        deliveryType: 'home',
        paymentMethod: 'cod',
        items: [{ productId: created.id, quantity: 3 }],
      }),
    });
    assert.equal(orderRes.status, 201);

    // 8. Reject negative purchasePriceDzd on update, then update product wholesale price to 2000
    const badUpdateRes = await fetch(`${baseUrl}/api/admin/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ purchasePriceDzd: -1 }),
    });
    assert.equal(badUpdateRes.status, 400);

    const updateRes = await fetch(`${baseUrl}/api/admin/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ purchasePriceDzd: 2000 }),
    });
    assert.equal(updateRes.status, 200);

    // 9. Dashboard realized profit uses order snapshot (3600) while remaining 7 units in stock use updated cost (1000/unit)
    const dashAfterRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashAfterRes.status, 200);
    const dashAfter = await dashAfterRes.json();
    assert.equal(dashAfter.summary.sold_retail_dzd, 9000);
    assert.equal(dashAfter.summary.sold_purchase_dzd, 5400);
    assert.equal(dashAfter.summary.realized_profit_dzd, 3600);
    // Inventory dropped by 3*1200 (sold) + 7*200 (wholesale cost increase from 1800->2000) = 5000
    assert.equal(dashAfter.summary.inventory_profit_dzd, initialInventoryProfit - 5000);

    // 10. Admin orders endpoint includes sold products for each order
    const adminOrdersRes = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminOrdersRes.status, 200);
    const { orders: adminOrders } = await adminOrdersRes.json();
    assert.equal(adminOrders.length, 1);
    assert.equal(adminOrders[0].items.length, 1);
    assert.equal(adminOrders[0].items[0].product_name, 'Sérum Éclat Gros Test');
    assert.equal(adminOrders[0].items[0].quantity, 3);
    assert.equal(adminOrders[0].items[0].unit_purchase_price_dzd, 1800);
    assert.equal(adminOrders[0].items[0].line_total_dzd, 9000);
  });
});

test('Categories include Shampooing & Après-shampooing, Shampooing sans sulfate subcategory, and Gel douche', async () => {
  const mockDb = createMockPool();

  await withTestServer(mockDb, async (baseUrl) => {
    const catRes = await fetch(`${baseUrl}/api/products/categories`);
    assert.equal(catRes.status, 200);
    const { categories } = await catRes.json();

    const shampooCat = categories.find((c) => c.slug === 'shampooing-apres-shampooing');
    const sulfateFreeSub = categories.find((c) => c.slug === 'shampooing-sans-sulfate');
    const gelDoucheCat = categories.find((c) => c.slug === 'gel-douche');

    assert.ok(shampooCat);
    assert.equal(shampooCat.parent_id, null);
    assert.equal(shampooCat.product_count, 2);

    assert.ok(sulfateFreeSub);
    assert.equal(sulfateFreeSub.parent_id, shampooCat.id);
    assert.equal(sulfateFreeSub.parent_slug, 'shampooing-apres-shampooing');
    assert.equal(sulfateFreeSub.product_count, 1);

    assert.ok(gelDoucheCat);
    assert.equal(gelDoucheCat.parent_id, null);
    assert.equal(gelDoucheCat.product_count, 1);

    // Parent category returns both direct products and subcategory products
    const parentProdsRes = await fetch(
      `${baseUrl}/api/products?category=shampooing-apres-shampooing`
    );
    assert.equal(parentProdsRes.status, 200);
    const { products: parentProducts } = await parentProdsRes.json();
    assert.equal(parentProducts.length, 2);

    // Subcategory returns only sulfate-free shampoo products
    const subProdsRes = await fetch(`${baseUrl}/api/products?category=shampooing-sans-sulfate`);
    assert.equal(subProdsRes.status, 200);
    const { products: subProducts } = await subProdsRes.json();
    assert.equal(subProducts.length, 1);
    assert.equal(subProducts[0].category_slug, 'shampooing-sans-sulfate');

    // Gel douche returns shower gel products
    const gelRes = await fetch(`${baseUrl}/api/products?category=gel-douche`);
    assert.equal(gelRes.status, 200);
    const { products: gelProducts } = await gelRes.json();
    assert.equal(gelProducts.length, 1);
    assert.equal(gelProducts[0].category_slug, 'gel-douche');
  });
});

test('POST /api/orders sends escaped email notification to all admins and stays resilient on mailer error', async () => {
  const db = createMockPool();
  const sentEmails = [];
  let shouldFailMailer = false;

  const app = createApp({
    db,
    mailer: async (payload) => {
      if (shouldFailMailer) {
        throw new Error('SMTP connection timeout');
      }
      sentEmails.push(payload);
      return { sent: true, messageId: 'msg-1', recipients: payload.to };
    },
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Bootstrap Primary Admin
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Admin',
        email: 'founder@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'StrongPassword123',
      }),
    });
    assert.equal(bootRes.status, 201);
    const bootData = await bootRes.json();

    // 2. Create Secondary Admin
    const createAdminRes = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bootData.token}`,
      },
      body: JSON.stringify({
        fullName: 'Second Admin',
        email: 'manager@bonprix.dz',
        phone: '0661202020',
        wilayaCode: '16',
        password: 'ManagerPassword123',
      }),
    });
    assert.equal(createAdminRes.status, 201);

    // 3. Register a regular customer (should NOT receive admin order emails)
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Nadia Client',
        email: 'nadia@example.dz',
        phone: '0770303030',
        password: 'CustomerPass123',
        wilayaCode: '16',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();

    // 4. Customer places an order with HTML characters in name/notes
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({
        customerName: 'Nadia <script>alert(1)</script>',
        customerPhone: '0770303030',
        customerEmail: 'nadia@example.dz',
        wilayaCode: '16',
        commune: 'Hydra',
        address: 'Rue des Frères Bouadou',
        deliveryType: 'home',
        paymentMethod: 'cod',
        notes: 'Sonner <b>2 fois</b>',
        items: [{ productId: 1, quantity: 1 }],
      }),
    });
    assert.equal(orderRes.status, 201);
    const { order } = await orderRes.json();

    assert.equal(sentEmails.length, 1);
    assert.deepEqual(sentEmails[0].to, ['founder@bonprix.dz', 'manager@bonprix.dz']);
    assert.ok(sentEmails[0].subject.includes(order.orderNumber));
    assert.ok(sentEmails[0].text.includes(order.orderNumber));
    assert.ok(!sentEmails[0].html.includes('<script>alert(1)</script>'));
    assert.ok(sentEmails[0].html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

    // 5. Order still succeeds if mailer throws
    shouldFailMailer = true;
    const orderRes2 = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({
        customerName: 'Nadia Client',
        customerPhone: '0770303030',
        wilayaCode: '16',
        commune: 'Hydra',
        address: 'Rue des Frères Bouadou',
        deliveryType: 'home',
        paymentMethod: 'cod',
        items: [{ productId: 1, quantity: 1 }],
      }),
    });
    assert.equal(orderRes2.status, 201);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Primary (Super) Admin can change own password and secondary admin password while secondary admins are blocked', async () => {
  const mockDb = createMockPool();

  await withTestServer(mockDb, async (baseUrl) => {
    // 1. Bootstrap Primary Admin
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Super Admin',
        email: 'super@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'InitialSuperPassword1!',
      }),
    });
    assert.equal(bootRes.status, 201);
    const bootData = await bootRes.json();
    const superToken = bootData.token;
    const superId = bootData.user.id;

    // 2. Create Secondary Admin
    const createSecRes = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        fullName: 'Secondary Manager',
        email: 'sec@bonprix.dz',
        phone: '0661202020',
        wilayaCode: '16',
        password: 'InitialSecPassword1!',
      }),
    });
    assert.equal(createSecRes.status, 201);
    const { admin: secAdmin } = await createSecRes.json();

    const secLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'sec@bonprix.dz',
        password: 'InitialSecPassword1!',
      }),
    });
    assert.equal(secLoginRes.status, 200);
    const { token: secToken } = await secLoginRes.json();

    // 3. Secondary Admin cannot use password-change endpoint (neither on self nor on Super Admin)
    const secTrySelf = await fetch(`${baseUrl}/api/admin/admins/${secAdmin.id}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'InitialSecPassword1!',
        newPassword: 'NewSecPassword2!',
      }),
    });
    assert.equal(secTrySelf.status, 403);

    const secTrySuper = await fetch(`${baseUrl}/api/admin/admins/${superId}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secToken}`,
      },
      body: JSON.stringify({
        newPassword: 'HackedPassword123!',
      }),
    });
    assert.equal(secTrySuper.status, 403);

    // 4. Super Admin self-password change validates current password and length
    const missingCurrentRes = await fetch(`${baseUrl}/api/admin/admins/${superId}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({ newPassword: 'UpdatedSuperPassword2!' }),
    });
    assert.equal(missingCurrentRes.status, 400);

    const wrongCurrentRes = await fetch(`${baseUrl}/api/admin/admins/${superId}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'WrongPassword!',
        newPassword: 'UpdatedSuperPassword2!',
      }),
    });
    assert.equal(wrongCurrentRes.status, 401);

    const shortNewRes = await fetch(`${baseUrl}/api/admin/admins/${superId}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'InitialSuperPassword1!',
        newPassword: '123',
      }),
    });
    assert.equal(shortNewRes.status, 400);

    // 5. Super Admin updates own password successfully
    const updateSelfRes = await fetch(`${baseUrl}/api/admin/admins/${superId}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'InitialSuperPassword1!',
        newPassword: 'UpdatedSuperPassword2!',
      }),
    });
    assert.equal(updateSelfRes.status, 200);

    const oldSuperLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'super@bonprix.dz',
        password: 'InitialSuperPassword1!',
      }),
    });
    assert.equal(oldSuperLogin.status, 401);

    const newSuperLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'super@bonprix.dz',
        password: 'UpdatedSuperPassword2!',
      }),
    });
    assert.equal(newSuperLogin.status, 200);

    // 6. Super Admin resets Secondary Admin's password
    const resetSecRes = await fetch(`${baseUrl}/api/admin/admins/${secAdmin.id}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        newPassword: 'ResetSecPassword9!',
      }),
    });
    assert.equal(resetSecRes.status, 200);

    const newSecLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'sec@bonprix.dz',
        password: 'ResetSecPassword9!',
      }),
    });
    assert.equal(newSecLogin.status, 200);
  });
});

test('Super Admin forgot-password sends 6-digit email verification code, enforces attempt limit, and resets password', async () => {
  const db = createMockPool();
  const sentEmails = [];

  const app = createApp({
    db,
    mailer: async (payload) => {
      sentEmails.push(payload);
      return { sent: true, messageId: 'reset-msg-1', recipients: payload.to };
    },
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Bootstrap Primary Admin & create Secondary Admin
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Boss',
        email: 'boss@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'OldSuperPassword1!',
      }),
    });
    assert.equal(bootRes.status, 201);
    const bootData = await bootRes.json();

    await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bootData.token}`,
      },
      body: JSON.stringify({
        fullName: 'Secondary Staff',
        email: 'staff@bonprix.dz',
        phone: '0661202020',
        wilayaCode: '16',
        password: 'StaffPassword1!',
      }),
    });

    // 2. Unknown or secondary admin emails do NOT receive reset emails and still return generic 200 (no enumeration)
    const unknownForgot = await fetch(`${baseUrl}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'staff@bonprix.dz' }),
    });
    assert.equal(unknownForgot.status, 200);
    assert.equal(sentEmails.length, 0);

    // 3. Super Admin requests reset code via email
    const forgotRes = await fetch(`${baseUrl}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'boss@bonprix.dz' }),
    });
    assert.equal(forgotRes.status, 200);
    assert.equal(sentEmails.length, 1);
    assert.deepEqual(sentEmails[0].to, ['boss@bonprix.dz']);

    const codeMatch = sentEmails[0].text.match(/\b(\d{6})\b/);
    assert.ok(codeMatch, 'Expected 6-digit verification code in email text');
    const otp1 = codeMatch[1];

    // 4. Five wrong code attempts invalidate the code (brute-force protection)
    const wrongOtp = otp1 === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i += 1) {
      const failRes = await fetch(`${baseUrl}/api/admin/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'boss@bonprix.dz',
          code: wrongOtp,
          newPassword: 'GeneratedPassword99!',
        }),
      });
      assert.equal(failRes.status, 401);
    }

    const lockoutRes = await fetch(`${baseUrl}/api/admin/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        code: wrongOtp,
        newPassword: 'GeneratedPassword99!',
      }),
    });
    assert.equal(lockoutRes.status, 429);

    // Even the original code is now invalidated after lockout
    const invalidatedRes = await fetch(`${baseUrl}/api/admin/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        code: otp1,
        newPassword: 'GeneratedPassword99!',
      }),
    });
    assert.equal(invalidatedRes.status, 401);

    // 5. Request a fresh code and reset password successfully
    const forgotRes2 = await fetch(`${baseUrl}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'boss@bonprix.dz' }),
    });
    assert.equal(forgotRes2.status, 200);
    assert.equal(sentEmails.length, 2);
    const otp2 = sentEmails[1].text.match(/\b(\d{6})\b/)[1];

    const resetRes = await fetch(`${baseUrl}/api/admin/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        code: otp2,
        newPassword: 'GeneratedPassword99!',
      }),
    });
    assert.equal(resetRes.status, 200);
    const resetBody = await resetRes.json();
    assert.ok(resetBody.token);
    assert.equal(resetBody.user.role, 'admin');
    assert.equal(resetBody.user.is_primary_admin, true);
    assert.equal(resetBody.user.password_hash, undefined);

    // 6. Code cannot be reused, old password fails, new password succeeds
    const reuseRes = await fetch(`${baseUrl}/api/admin/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        code: otp2,
        newPassword: 'AnotherPassword88!',
      }),
    });
    assert.equal(reuseRes.status, 401);

    const oldLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        password: 'OldSuperPassword1!',
      }),
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'boss@bonprix.dz',
        password: 'GeneratedPassword99!',
      }),
    });
    assert.equal(newLogin.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Admin can hide and unhide products from the public storefront', async () => {
  const db = createMockPool();

  await withTestServer(db, async (baseUrl) => {
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder',
        email: 'founder@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'StrongPassword123',
      }),
    });
    assert.equal(bootRes.status, 201);
    const { token: adminToken } = await bootRes.json();

    // Hide product id=1
    const hideRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(hideRes.status, 200);

    // Public catalog & detail hide it
    const publicListRes = await fetch(`${baseUrl}/api/products`);
    const { products: publicProducts } = await publicListRes.json();
    assert.equal(publicProducts.some((p) => p.id === 1), false);

    const publicSingleRes = await fetch(`${baseUrl}/api/products/elixir-figue-de-barbarie-or`);
    assert.equal(publicSingleRes.status, 404);

    // Admin list still includes it with is_active = false
    const adminListRes = await fetch(`${baseUrl}/api/admin/products`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { products: adminProducts } = await adminListRes.json();
    const hiddenProd = adminProducts.find((p) => p.id === 1);
    assert.ok(hiddenProd);
    assert.equal(hiddenProd.is_active, false);

    // Unhide product id=1
    const showRes = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: true }),
    });
    assert.equal(showRes.status, 200);

    const publicAfterRes = await fetch(`${baseUrl}/api/products/elixir-figue-de-barbarie-or`);
    assert.equal(publicAfterRes.status, 200);
  });
});

test('sendEmail handles Resend 403 testing restrictions gracefully without throwing', async () => {
  const prevResendKey = process.env.RESEND_API_KEY;
  const prevSmtpHost = process.env.SMTP_HOST;
  const prevSmtpUser = process.env.SMTP_USER;
  const prevSmtpPass = process.env.SMTP_PASS;
  const prevSmtpFrom = process.env.SMTP_FROM;

  delete process.env.SMTP_HOST;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.SMTP_FROM;
  process.env.RESEND_API_KEY = 're_test_key';

  try {
    // 1. Mixed recipients: retries with only the Resend account testing email and succeeds
    const calls1 = [];
    const res1 = await sendEmail(
      {
        to: ['smail16khodja@gmail.com', 'bonprix1188@gmail.com'],
        subject: 'Nouvelle commande YB-2026-730181',
        text: 'Order details',
        html: '<p>Order details</p>',
      },
      {
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(init.body);
          calls1.push(body);
          if (body.to.length > 1 || body.to[0] !== 'bonprix1188@gmail.com') {
            return new Response(
              JSON.stringify({
                message:
                  'You can only send testing emails to your own email address (bonprix1188@gmail.com). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain.',
                name: 'validation_error',
                statusCode: 403,
              }),
              { status: 403 }
            );
          }
          return new Response(JSON.stringify({ id: 'resend-msg-1' }), { status: 200 });
        },
      }
    );

    assert.equal(res1.sent, true);
    assert.equal(res1.provider, 'resend');
    assert.deepEqual(res1.recipients, ['bonprix1188@gmail.com']);
    assert.deepEqual(res1.skippedRecipients, ['smail16khodja@gmail.com']);
    assert.equal(calls1.length, 2);
    assert.deepEqual(calls1[1].to, ['bonprix1188@gmail.com']);

    // 2. Only non-owner recipient: returns non-fatal { sent: false, reason: 'resend_testing_restriction' } without throwing
    const res2 = await sendEmail(
      {
        to: ['smail16khodja@gmail.com'],
        subject: 'Nouvelle commande YB-2026-730181',
        text: 'Order details',
        html: '<p>Order details</p>',
      },
      {
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              message:
                'You can only send testing emails to your own email address (bonprix1188@gmail.com). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain.',
              name: 'validation_error',
              statusCode: 403,
            }),
            { status: 403 }
          ),
      }
    );

    assert.equal(res2.sent, false);
    assert.equal(res2.reason, 'resend_testing_restriction');
    assert.equal(res2.allowedTestingEmail, 'bonprix1188@gmail.com');

    // 3. Unverified custom SMTP_FROM domain falls back to onboarding@resend.dev
    process.env.SMTP_FROM = 'BON PRIX <contact@unverified-domain.dz>';
    const calls3 = [];
    const res3 = await sendEmail(
      {
        to: ['bonprix1188@gmail.com'],
        subject: 'Test fallback from',
        text: 'Hello',
        html: '<p>Hello</p>',
      },
      {
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(init.body);
          calls3.push(body);
          if (body.from !== 'BON PRIX <onboarding@resend.dev>') {
            return new Response(
              JSON.stringify({
                message:
                  'The unverified-domain.dz domain is not verified. Please, add and verify your domain on https://resend.com/domains',
                name: 'validation_error',
                statusCode: 403,
              }),
              { status: 403 }
            );
          }
          return new Response(JSON.stringify({ id: 'resend-msg-3' }), { status: 200 });
        },
      }
    );

    assert.equal(res3.sent, true);
    assert.equal(calls3.length, 2);
    assert.equal(calls3[1].from, 'BON PRIX <onboarding@resend.dev>');
  } finally {
    if (prevResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResendKey;
    if (prevSmtpHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = prevSmtpHost;
    if (prevSmtpUser === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = prevSmtpUser;
    if (prevSmtpPass === undefined) delete process.env.SMTP_PASS;
    else process.env.SMTP_PASS = prevSmtpPass;
    if (prevSmtpFrom === undefined) delete process.env.SMTP_FROM;
    else process.env.SMTP_FROM = prevSmtpFrom;
  }
});

test('POST /api/admin/forgot-password returns clear 503 when Resend blocks recipient in testing mode', async () => {
  const db = createMockPool();
  const app = createApp({
    db,
    mailer: async ({ to }) => ({
      sent: false,
      provider: 'resend',
      reason: 'resend_testing_restriction',
      allowedTestingEmail: 'bonprix1188@gmail.com',
      recipients: to,
    }),
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Boss',
        email: 'smail16khodja@gmail.com',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'OldSuperPassword1!',
      }),
    });

    const forgotRes = await fetch(`${baseUrl}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'smail16khodja@gmail.com' }),
    });
    assert.equal(forgotRes.status, 503);
    const body = await forgotRes.json();
    assert.ok(body.error.includes('bonprix1188@gmail.com'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/products filters correctly by 3 audiences (woman, man, kids-babys) and audience-aware categories', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const [womanRes, manRes, kidsRes] = await Promise.all([
      fetch(`${baseUrl}/api/products?audience=woman`).then((r) => r.json()),
      fetch(`${baseUrl}/api/products?audience=man`).then((r) => r.json()),
      fetch(`${baseUrl}/api/products?audience=kids-babys`).then((r) => r.json()),
    ]);

    assert.ok(womanRes.products.length > 0);
    assert.ok(womanRes.products.every((p) => p.audience === 'woman' || p.audience === 'unisex'));
    assert.ok(womanRes.products.some((p) => p.audience === 'unisex'));

    assert.ok(manRes.products.length > 0);
    assert.ok(manRes.products.every((p) => p.audience === 'man' || p.audience === 'unisex'));
    assert.ok(manRes.products.some((p) => p.audience === 'man'));

    assert.ok(kidsRes.products.length > 0);
    assert.ok(kidsRes.products.every((p) => p.audience === 'kids-babys'));

    const kidsCats = await fetch(`${baseUrl}/api/products/categories?audience=kids-babys`).then((r) =>
      r.json()
    );
    const maquillageKids = kidsCats.categories.find((c) => c.slug === 'maquillage');
    const lingettesKids = kidsCats.categories.find((c) => c.slug === 'lingettes');
    assert.equal(maquillageKids.product_count, 0);
    assert.ok(lingettesKids.product_count > 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/products/categories exposes complete trilingual taxonomy for maquillage, skincare, fragrance, epilation, and standalone categories', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const { categories } = await fetch(`${baseUrl}/api/products/categories`).then((r) => r.json());
    const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

    const expectedMaquillage = [
      'eyeliner',
      'glitter',
      'highlighter',
      'blush',
      'gloss',
      'concealer',
      'contour',
      'fond-de-teint',
      'mascara',
      'loose-powder',
      'poudre-compacte',
      'lipliner',
    ];
    const expectedSkincare = [
      'eau-micellaire',
      'gommage',
      'serums-hydratants',
      'serums-anti-taches',
      'serums-anti-age',
      'serums-anti-imperfections',
      'cremes-hydratantes',
      'cremes-solaires-invisibles',
      'cremes-solaires-teintees',
      'gel-nettoyant',
    ];
    const expectedFragrance = [
      'stick-deodorant',
      'creme-deodorant',
      'parfums-eaux',
      'deodorant',
      'deodorant-intime',
    ];
    const expectedEpilation = [
      'rasoirs',
      'gel-mousse-raser',
      'cremes-depilatoires',
      'cires-depilatoires',
      'tondeuse',
      'appareils-accessoires-epilation',
    ];
    const expectedStandalone = [
      'huile-pour-cheveux',
      'serum-pour-cheveux',
      'creme-pour-cheveux',
      'gel-pour-cheveux',
      'coloration-capillaire',
      'lingettes',
      'cremes-hydratantes-mains',
      'cremes-hydratantes-pieds',
    ];

    for (const slug of expectedMaquillage) {
      assert.equal(bySlug[slug].parent_slug, 'maquillage');
    }
    for (const slug of expectedSkincare) {
      assert.equal(bySlug[slug].parent_slug, 'soins-visage');
    }
    for (const slug of expectedFragrance) {
      assert.equal(bySlug[slug].parent_slug, 'parfums');
    }
    for (const slug of expectedEpilation) {
      assert.equal(bySlug[slug].parent_slug, 'epilation-rasage');
    }
    for (const slug of expectedStandalone) {
      assert.ok(bySlug[slug], `Missing standalone category ${slug}`);
      assert.equal(bySlug[slug].parent_id, null);
    }

    for (const cat of categories) {
      assert.ok(cat.name_fr && cat.name_ar && cat.name_en, `Missing translation on ${cat.slug}`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/products/brands aggregates brands with audience/category filtering and supports GET /api/products?brand=', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const allBrands = await fetch(`${baseUrl}/api/products/brands`).then((r) => r.json());
    assert.ok(allBrands.brands.length >= 10);

    const kidsBrands = await fetch(`${baseUrl}/api/products/brands?audience=kids-babys`).then((r) =>
      r.json()
    );
    assert.ok(kidsBrands.brands.some((b) => b.name === 'Mustela'));
    assert.ok(!kidsBrands.brands.some((b) => b.name === 'Gillette'));

    const filtered = await fetch(
      `${baseUrl}/api/products?brand=${encodeURIComponent('La Roche-Posay')}`
    ).then((r) => r.json());
    assert.ok(filtered.products.length > 0);
    assert.ok(filtered.products.every((p) => p.brand === 'La Roche-Posay'));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Admin POST and PUT /api/admin/products persist audience and brand fields', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Admin',
        email: 'admin-catalog@example.dz',
        phone: '0550112233',
        wilayaCode: '16',
        password: 'AdminPassword1!',
      }),
    });
    const { token } = await bootRes.json();

    const createRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        categoryId: 16,
        audience: 'kids-babys',
        brand: 'Mustela',
        nameFr: 'Lingettes Bébé Douces',
        nameAr: 'مناديل أطفال لطيفة',
        nameEn: 'Gentle Baby Wipes',
        priceDzd: 950,
        purchasePriceDzd: 600,
        stock: 40,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.id && created.slug);

    const fetchedCreated = await fetch(`${baseUrl}/api/products/${created.slug}`).then((r) =>
      r.json()
    );
    assert.equal(fetchedCreated.product.audience, 'kids-babys');
    assert.equal(fetchedCreated.product.brand, 'Mustela');

    const updateRes = await fetch(`${baseUrl}/api/admin/products/${created.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        audience: 'unisex',
        brand: 'Bioderma',
      }),
    });
    assert.equal(updateRes.status, 200);

    const fetchedUpdated = await fetch(`${baseUrl}/api/products/${created.slug}`).then((r) =>
      r.json()
    );
    assert.equal(fetchedUpdated.product.audience, 'unisex');
    assert.equal(fetchedUpdated.product.brand, 'Bioderma');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('PATCH /api/admin/admins/:id updates admin email, name, phone, wilaya, commune, address with RBAC and conflict checks', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Bootstrap Primary Admin
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Original',
        email: 'original@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'FounderPassword123!',
      }),
    });
    assert.equal(bootRes.status, 201);
    const bootData = await bootRes.json();
    let superToken = bootData.token;
    const superId = bootData.user.id;

    // 2. Create Secondary Admin
    const createSecRes = await fetch(`${baseUrl}/api/admin/admins`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        fullName: 'Karim Staff',
        email: 'karim@bonprix.dz',
        phone: '0661202020',
        wilayaCode: '31',
        password: 'StaffPassword123!',
      }),
    });
    assert.equal(createSecRes.status, 201);
    const { admin: secAdmin } = await createSecRes.json();

    const secLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'karim@bonprix.dz', password: 'StaffPassword123!' }),
    });
    const secLoginData = await secLoginRes.json();
    let secToken = secLoginData.token;

    // 3. Secondary Admin cannot modify Primary Admin (403)
    const secEditSuperRes = await fetch(`${baseUrl}/api/admin/admins/${superId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secToken}`,
      },
      body: JSON.stringify({ fullName: 'Hijacked', email: 'hijack@bonprix.dz' }),
    });
    assert.equal(secEditSuperRes.status, 403);

    // 4. Primary Admin cannot reuse customer email (409) or invalid phone (400)
    const conflictRes = await fetch(`${baseUrl}/api/admin/admins/${superId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({ fullName: 'Founder Updated', email: 'amina@example.dz' }),
    });
    assert.equal(conflictRes.status, 409);

    const badPhoneRes = await fetch(`${baseUrl}/api/admin/admins/${superId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        fullName: 'Founder Updated',
        email: 'updated-founder@bonprix.dz',
        phone: '12345',
      }),
    });
    assert.equal(badPhoneRes.status, 400);

    // 5. Primary Admin updates own email, name, phone, wilaya, commune, address and receives refreshed token
    const updateSelfRes = await fetch(`${baseUrl}/api/admin/admins/${superId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        fullName: 'Smail Khodja',
        email: 'Updated-Founder@bonprix.dz',
        phone: '+213 770 11 22 33',
        wilayaCode: '16',
        commune: 'Hydra',
        address: 'Rue Didouche Mourad',
      }),
    });
    assert.equal(updateSelfRes.status, 200);
    const updateSelfBody = await updateSelfRes.json();
    assert.equal(updateSelfBody.admin.full_name, 'Smail Khodja');
    assert.equal(updateSelfBody.admin.email, 'updated-founder@bonprix.dz');
    assert.equal(updateSelfBody.admin.phone, '0770112233');
    assert.equal(updateSelfBody.admin.commune, 'Hydra');
    assert.equal(updateSelfBody.admin.address, 'Rue Didouche Mourad');
    assert.equal(updateSelfBody.admin.is_primary_admin, true);
    assert.ok(updateSelfBody.token);
    superToken = updateSelfBody.token;

    // Can now log in with new email, old email fails
    const oldEmailLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'original@bonprix.dz', password: 'FounderPassword123!' }),
    });
    assert.equal(oldEmailLogin.status, 401);

    const newEmailLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'updated-founder@bonprix.dz', password: 'FounderPassword123!' }),
    });
    assert.equal(newEmailLogin.status, 200);

    // 6. Primary Admin updates Secondary Admin's data (attempting role escalation is ignored)
    const updateSecByPrimaryRes = await fetch(`${baseUrl}/api/admin/admins/${secAdmin.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superToken}`,
      },
      body: JSON.stringify({
        fullName: 'Karim Senior Manager',
        email: 'karim.senior@bonprix.dz',
        phone: '0551998877',
        wilayaCode: '09',
        is_primary_admin: true,
      }),
    });
    assert.equal(updateSecByPrimaryRes.status, 200);
    const updateSecByPrimaryBody = await updateSecByPrimaryRes.json();
    assert.equal(updateSecByPrimaryBody.admin.full_name, 'Karim Senior Manager');
    assert.equal(updateSecByPrimaryBody.admin.email, 'karim.senior@bonprix.dz');
    assert.equal(updateSecByPrimaryBody.admin.wilaya_code, '09');
    assert.equal(updateSecByPrimaryBody.admin.is_primary_admin, false);
    assert.equal(updateSecByPrimaryBody.token, undefined);

    // 7. Secondary Admin updates their own name & commune
    const secSelfRes = await fetch(`${baseUrl}/api/admin/admins/${secAdmin.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secToken}`,
      },
      body: JSON.stringify({
        fullName: 'Karim Self Edited',
        commune: 'Ouled Yaïch',
      }),
    });
    assert.equal(secSelfRes.status, 200);
    const secSelfBody = await secSelfRes.json();
    assert.equal(secSelfBody.admin.full_name, 'Karim Self Edited');
    assert.equal(secSelfBody.admin.commune, 'Ouled Yaïch');
    assert.equal(secSelfBody.admin.is_primary_admin, false);
    assert.ok(secSelfBody.token);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/admin/dashboard returns productSales ranked from most sold to least sold and excludes cancelled orders', async () => {
  const db = createMockPool();
  const app = createApp({ db });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Bootstrap admin
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Founder Admin',
        email: 'sales-admin@bonprix.dz',
        phone: '0550101010',
        wilayaCode: '16',
        password: 'FounderPassword123!',
      }),
    });
    assert.equal(bootRes.status, 201);
    const { token: adminToken } = await bootRes.json();

    // 2. Register customer
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Nadia Client',
        email: 'nadia-sales@example.dz',
        phone: '0770303030',
        password: 'CustomerPass123',
        wilayaCode: '16',
      }),
    });
    assert.equal(regRes.status, 201);
    const { token: customerToken } = await regRes.json();

    const placeOrder = async (items) => {
      const res = await fetch(`${baseUrl}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          customerName: 'Nadia Client',
          customerPhone: '0770303030',
          wilayaCode: '16',
          commune: 'Hydra',
          address: 'Rue Didouche Mourad',
          deliveryType: 'home',
          paymentMethod: 'cod',
          items,
        }),
      });
      assert.equal(res.status, 201);
      return (await res.json()).order;
    };

    // Order 1: product 3 (qty 2), product 1 (qty 1)
    await placeOrder([
      { productId: 3, quantity: 2 },
      { productId: 1, quantity: 1 },
    ]);

    // Order 2: product 3 (qty 2) -> total product 3 = 4 units across 2 orders
    await placeOrder([{ productId: 3, quantity: 2 }]);

    // Order 3: product 2 (qty 5), then cancelled -> should be excluded
    const cancelledOrder = await placeOrder([{ productId: 2, quantity: 5 }]);
    const cancelRes = await fetch(`${baseUrl}/api/admin/orders/${cancelledOrder.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    assert.equal(cancelRes.status, 200);

    // Fetch dashboard
    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();

    assert.ok(Array.isArray(dash.productSales));
    assert.equal(dash.productSales.length, 50);

    // Sorted non-increasing by units_sold
    for (let i = 1; i < dash.productSales.length; i += 1) {
      assert.ok(
        dash.productSales[i - 1].units_sold >= dash.productSales[i].units_sold,
        `Expected index ${i - 1} units_sold >= index ${i} units_sold`
      );
    }

    assert.equal(dash.productSales[0].id, 3);
    assert.equal(dash.productSales[0].units_sold, 4);
    assert.equal(dash.productSales[0].orders_count, 2);

    assert.equal(dash.productSales[1].id, 1);
    assert.equal(dash.productSales[1].units_sold, 1);
    assert.equal(dash.productSales[1].orders_count, 1);

    const cancelledProduct = dash.productSales.find((p) => p.id === 2);
    assert.ok(cancelledProduct);
    assert.equal(cancelledProduct.units_sold, 0);
    assert.equal(cancelledProduct.revenue_dzd, 0);
    assert.equal(cancelledProduct.orders_count, 0);

    // Least sold products have 0 units at the end of the ranking
    const lastProduct = dash.productSales[dash.productSales.length - 1];
    assert.equal(lastProduct.units_sold, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});



