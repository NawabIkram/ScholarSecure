import assert from 'node:assert/strict';
import { openScholarship, samplePdf, scholarshipFixtureTime } from './fixture.mjs';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.SCHOLARSECURE_BROWSER_URL || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) {
  throw new Error('Run the browser suite on a local demo instance.');
}
const evidence = process.env.SCHOLARSECURE_EVIDENCE || 'submission/evidence';
await mkdir(evidence, { recursive: true });

const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH
  ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1440, height: 1040 } });
const page = await context.newPage();
await page.clock.setFixedTime(scholarshipFixtureTime);
let passed = 0;
const pass = (description) => console.log(`B${String(++passed).padStart(2, '0')} PASS — ${description}`);
const screenshot = (name) => page.screenshot({ path: `${evidence}/${name}.png`, fullPage: true });
const signIn = async (email, password, path) => {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`**${path}`);
};
const logout = async () => {
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.waitForURL('**/login');
};
const fileInput = page.locator('#supportingDocument');
const pdf = samplePdf();
const statement = 'Browser certification: <em>literal evidence</em> stays plain text.';

try {
  await page.goto(`${origin}/`);
  await page.getByText('Example application', { exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Exposure assessment' }).count(), 0);
  await page.goto(`${origin}/assessment`);
  await page.waitForURL(`${origin}/`);
  assert.equal(await page.getByRole('heading', { name: 'Security exposure assessment' }).count(), 0);
  pass('The example is labeled on the homepage and the former WSES URL redirects to it.');

  await page.goto(`${origin}/apply`);
  await page.waitForURL('**/login');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('alert').getByText('Enter a valid email and password.').waitFor();
  for (const [password, level] of [['abc', 'Weak'], ['Abc12345', 'Moderate'], ['Abc12345!long', 'Strong']]) {
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByText(`Password strength: ${level}`).waitFor();
  }
  await page.getByLabel('Password', { exact: true }).fill('');
  pass('Anonymous Apply route redirects; empty login is rejected; helper reports Weak, Moderate and Strong.');

  await signIn('student@scholarsecure.demo', 'Student123!', '/dashboard');
  await page.reload();
  await page.getByRole('heading', { name: /Welcome, Muhammad Uzair/ }).waitFor();
  await page.goto(`${origin}/officer`);
  await page.waitForURL('**/dashboard');
  assert.deepEqual(await page.evaluate(() => [sessionStorage.length, localStorage.length, document.cookie]), [0, 0, '']);
  const cookie = (await context.cookies()).find((item) => item.name === 'scholarsecure_session');
  assert.equal(cookie?.httpOnly, true);
  assert.equal(cookie?.sameSite, 'Strict');
  pass('Session survives refresh, wrong-role route redirects, and the browser exposes neither profile nor JWT to Web Storage or page scripts.');

  await page.getByRole('link', { name: 'Apply', exact: true }).click();
  await page.getByRole('button', { name: 'Submit application' }).click();
  await page.getByRole('alert').getByText(/Choose a scholarship and study level/).waitFor();
  await fileInput.setInputFiles({ name: 'unsupported.txt', mimeType: 'text/plain', buffer: Buffer.from('test') });
  await page.getByRole('alert').getByText(/Choose a PDF, DOC or DOCX/).waitFor();
  await screenshot('02-unsupported-file');
  await fileInput.setInputFiles({ name: 'oversized.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await page.getByRole('alert').getByText(/5 MB or smaller/).waitFor();
  await screenshot('03-oversized-file');
  pass('Empty application, unsupported extension and oversized file produce visible validation messages.');

  await page.locator('#scholarship').selectOption(openScholarship);
  await page.locator('#studyLevel').selectOption('Undergraduate');
  await page.locator('#cgpa').fill('3.50');
  await page.locator('#statement').fill(statement);
  await fileInput.setInputFiles({ name: 'browser-evidence.pdf', mimeType: 'application/pdf', buffer: pdf });
  await page.getByRole('button', { name: 'Submit application' }).click();
  const appId = (await page.getByRole('alert').innerText()).match(/APP-\d+/)?.[0];
  assert.ok(appId);
  await page.getByRole('heading', { name: 'Application created' }).waitFor();
  assert.equal(await fileInput.inputValue(), '');
  await screenshot('04-student-submission');
  pass(`Student submitted ${appId} with a supporting document and the form cleared.`);

  await page.getByRole('link', { name: 'Track', exact: true }).click();
  await page.getByPlaceholder('Search reference, scholarship or status').fill(appId);
  await page.getByRole('button', { name: 'View details' }).click();
  const literal = page.getByText(statement, { exact: true });
  await literal.waitFor();
  assert.equal(await literal.locator('em').count(), 0);
  await page.getByRole('link', { name: 'browser-evidence.pdf' }).waitFor();
  await screenshot('05-safe-statement-rendering');
  pass('Tracking returns the new record and displays markup as text, without creating an HTML element.');

  await logout();
  await signIn('officer@scholarsecure.demo', 'Officer123!', '/officer');
  await page.getByPlaceholder('Search student, scholarship or status').fill(appId);
  const card = page.locator('article.scholarship-card').filter({ hasText: appId });
  const downloaded = page.waitForEvent('download');
  await card.getByRole('link', { name: 'Download browser-evidence.pdf' }).click();
  assert.equal((await downloaded).suggestedFilename(), 'browser-evidence.pdf');
  await card.getByRole('button', { name: 'Verify document' }).click();
  await page.getByRole('status').getByText(/document marked as verified/).waitFor();
  await card.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('status').getByText(/marked as Approved/).waitFor();
  await screenshot('06-officer-review');
  pass('Officer downloaded the attachment, verified it and approved the application.');

  await logout();
  await signIn('student@scholarsecure.demo', 'Student123!', '/dashboard');
  await page.getByRole('link', { name: 'Track', exact: true }).click();
  await page.getByPlaceholder('Search reference, scholarship or status').fill(appId);
  const tracked = page.locator('article.tracking-item').filter({ hasText: appId });
  await tracked.getByText('Approved', { exact: true }).waitFor();
  await tracked.getByText(/Verified · Created/).waitFor();
  await screenshot('07-student-tracking-after-review');
  await logout();
  await page.goto(`${origin}/applications`);
  await page.waitForURL('**/login');
  pass('The student sees the persisted decision and verification; the protected route redirects after logout.');
} finally {
  await browser.close();
}
console.log(`\n${passed} browser checks passed.`);
