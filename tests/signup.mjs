import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const jwt = createRequire(new URL('../server/package.json', import.meta.url))('jsonwebtoken');

const mongo = new URL(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
if (mongo.protocol !== 'mongodb:' || !['localhost', '127.0.0.1', '[::1]'].includes(mongo.hostname)) {
  throw new Error('Run signup tests with a local MongoDB instance.');
}
mongo.pathname = `/scholarsecure_signup_${randomUUID().replaceAll('-', '')}`;
const port = process.env.SCHOLARSECURE_SIGNUP_TEST_PORT || '5019';
const origin = `http://127.0.0.1:${port}`;
const clientId = 'signup-fixture.apps.googleusercontent.com';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const server = spawn(process.execPath, ['--import', '../tests/google-certs.mjs', 'index.js'], {
  cwd: new URL('../server/', import.meta.url),
  env: {
    ...process.env, PORT: port, BIND_HOST: '127.0.0.1', NODE_ENV: 'development', SERVE_FRONTEND: '1',
    GOOGLE_CLIENT_ID: clientId, MONGODB_URI: mongo.href, JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_TTL_SECONDS: '7200', SCHOLARSECURE_TEST_GOOGLE_KEY: publicKey.export({ type: 'spki', format: 'pem' }),
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const serverClosed = once(server, 'close');
const serverReady = once(server.stdout, 'data', { signal: AbortSignal.timeout(15000) }).then(([data]) => {
  assert.match(data.toString(), /ScholarSecure API listening/);
});

function googleToken(nonce, claims = {}, key = privateKey) {
  return jwt.sign({
    aud: clientId, iss: 'https://accounts.google.com', sub: 'google-student-id', nonce,
    email: 'google-student@example.com', email_verified: true, name: 'Google Student', ...claims,
  }, key, { algorithm: 'RS256', keyid: 'fixture', expiresIn: '5m' });
}

async function submit(path, data, cookie) {
  const response = await fetch(`${origin}/api/auth/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  return { status: response.status, result, cookies: response.headers.getSetCookie() };
}

let browser;
try {
  await Promise.race([serverReady, serverClosed.then(([code]) => { throw new Error(`API stopped with status ${code}.`); })]);
  assert.deepEqual(await (await fetch(`${origin}/api/health`)).json(), { status: 'ok' });

  const password = randomBytes(36).toString('hex');
  const signupData = { name: '  Student Fixture  ', email: '  STUDENT@Example.com  ', password, role: 'officer' };
  assert.equal((await submit('signup', { ...signupData, password: 'short' })).status, 400);
  for (const path of ['signup', 'login']) {
    const invalid = await submit(path, { ...signupData, password: '😀'.repeat(19) });
    assert.equal(invalid.status, 400);
    assert.match(invalid.result.message, /Your password is too long/);
  }
  assert.equal((await submit('signup', { ...signupData, email: {} })).status, 400);
  const attempts = await Promise.all([submit('signup', signupData), submit('signup', signupData)]);
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [201, 409]);
  const created = attempts.find(({ status }) => status === 201);
  assert.deepEqual(created.result.user, {
    id: created.result.user.id, name: 'Student Fixture', email: 'student@example.com', role: 'student', roleLabel: 'Student',
  });
  assert.match(created.cookies[0], /HttpOnly/i);
  assert.match(created.cookies[0], /SameSite=Strict/i);
  assert.equal((await submit('login', { email: 'student@example.com', password })).result.user.id, created.result.user.id);
  console.log('PASS email validation, duplicate race, student-only signup, secure session and password sign-in');

  const config = await fetch(`${origin}/api/auth/google/config`);
  assert.equal(config.status, 200);
  const { nonce, clientId: configuredClient } = await config.json();
  assert.equal(configuredClient, clientId);
  assert.ok(nonce);
  const nonceCookie = config.headers.getSetCookie()[0].split(';')[0];
  const google = (claims, key) => submit('google', { credential: googleToken(nonce, claims, key) }, nonceCookie);
  assert.equal((await submit('google', { credential: googleToken(nonce) })).status, 401);
  assert.equal((await google({ aud: 'wrong-client' })).status, 401);
  assert.equal((await google({ nonce: 'wrong-nonce' })).status, 401);
  assert.equal((await google({ email_verified: false })).status, 401);
  assert.equal((await google({ iat: Math.floor(Date.now() / 1000) - 1000 })).status, 401);
  const otherKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  assert.equal((await google({}, otherKey)).status, 401);
  assert.equal((await google({ email: 'student@example.com' })).status, 409);
  const fresh = await fetch(`${origin}/api/auth/google/config`);
  const freshCookie = fresh.headers.getSetCookie()[0].split(';')[0];
  const freshToken = googleToken((await fresh.json()).nonce, { sub: 'replay-id', email: 'replay@example.com' });
  assert.equal((await submit('google', { credential: freshToken }, freshCookie)).status, 200);
  assert.equal((await submit('google', { credential: freshToken }, freshCookie)).status, 401);
  console.log('PASS Google signature, audience, expiry, browser nonce, verified email, replay and account collision checks');

  browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await page.route('https://accounts.google.com/gsi/client', (route) => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google = {accounts:{id:{
      initialize(config) { window.fixtureGoogleConfig = config; },
      renderButton(target, options) {
        const button = document.createElement('button');
        button.textContent = options.text === 'signup_with' ? 'Sign up with Google' : 'Sign in with Google';
        button.onclick = () => window.fixtureGoogleConfig.callback({credential: window.fixtureGoogleToken});
        target.append(button);
      }
    }}};`,
  }));

  const logout = async () => {
    await page.getByRole('button', { name: 'Log out' }).click();
    await page.waitForURL('**/login');
  };
  const googleButton = async (name, claims) => {
    const button = page.getByRole('button', { name });
    await button.waitFor();
    const currentNonce = await page.evaluate(() => window.fixtureGoogleConfig.nonce);
    await page.evaluate((token) => { window.fixtureGoogleToken = token; }, googleToken(currentNonce, claims));
    await button.click();
    await page.waitForURL('**/dashboard');
    return (await (await page.request.get(`${origin}/api/auth/me`)).json()).id;
  };

  await page.goto(origin);
  await page.getByRole('link', { name: 'Create a student account' }).click();
  await page.getByRole('heading', { name: 'Create your student account' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  await page.getByLabel('Full name').fill('Browser Student');
  await page.getByLabel('Email address').fill('browser-student@example.com');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill('mismatch');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('alert').getByText('Passwords do not match.').waitFor();
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL('**/dashboard');
  await page.reload();
  await page.getByRole('heading', { name: /Welcome, Browser Student/ }).waitFor();
  await logout();
  await page.getByLabel('Email address').fill('browser-student@example.com');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
  await logout();
  console.log('PASS mobile signup, confirmation, dashboard, reload, logout and email login in Chromium');

  await page.getByRole('link', { name: 'Create an account' }).click();
  const googleId = await googleButton('Sign up with Google');
  assert.ok(googleId);
  await page.getByRole('heading', { name: /Welcome, Google Student/ }).waitFor();
  assert.equal((await submit('login', { email: 'google-student@example.com', password })).status, 401);
  assert.equal((await submit('signup', { ...signupData, email: 'google-student@example.com' })).status, 409);
  await logout();
  const returningId = await googleButton('Sign in with Google', { email: 'updated-google-student@example.com' });
  assert.equal(returningId, googleId);
  console.log('PASS Google signup and returning login in Chromium with locally signed provider fixtures');
} finally {
  await browser?.close();
  server.kill();
  await serverClosed;
}
