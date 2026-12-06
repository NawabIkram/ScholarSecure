import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { closedScholarship, openScholarship, samplePdf, scholarshipFixtureTime } from './fixture.mjs';

const origin = process.env.SCHOLARSECURE_BROWSER_URL || 'http://127.0.0.1:5173';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) {
  throw new Error('Run the student portal suite on a local test instance.');
}

const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH
  ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.clock.setFixedTime(scholarshipFixtureTime);

const email = `portal-${randomUUID()}@example.com`;
const password = randomBytes(18).toString('hex');
const guidance = 'Use at least 12 characters.';
const emptyMessage = 'You haven’t submitted an application yet';
const statement = 'This synthetic application verifies that the student keeps the same record after a new sign-in.';
const filename = `fixture-${'long-'.repeat(15)}.pdf`;
const review = page.getByRole('complementary', { name: 'Review your application' });
const track = () => page.getByRole('link', { name: 'Track', exact: true }).click();
const dashboard = () => page.getByRole('link', { name: 'Dashboard', exact: true }).click();
const submit = () => page.getByRole('button', { name: 'Submit application', exact: true }).click();
const clear = page.getByRole('button', { name: 'Clear filters' });

async function signIn() {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/dashboard');
}

async function signOut() {
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.waitForURL('**/login');
}

async function checkReviewLayout(width, stacked) {
  await page.setViewportSize({ width, height: 1000 });
  await review.waitFor();
  const details = await page.getByRole('region', { name: 'Application details' }).boundingBox();
  const summary = await review.boundingBox();
  assert.ok(details && summary);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  assert.ok(stacked ? summary.y >= details.y + details.height : summary.x >= details.x + details.width);
  assert.ok(summary.x >= 0 && summary.x + summary.width <= width);
}

try {
  await page.goto(`${origin}/signup`);
  await page.getByText(guidance, { exact: true }).waitFor();
  assert.equal(await page.getByText(/use your Google account/).count(), 0);
  assert.equal(await page.locator('.auth-divider').isVisible(), false);
  assert.equal(await page.getByRole('button', { name: /Google/ }).count(), 0);
  await page.getByLabel('Full name').fill('Portal Test Student');
  await page.getByLabel('Email address').fill(email);
  const tooLong = '😀'.repeat(19);
  for (const label of ['Password', 'Confirm password']) await page.getByLabel(label, { exact: true }).fill(tooLong);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('alert').getByText(/Your password is too long/).waitFor();
  for (const label of ['Password', 'Confirm password']) await page.getByLabel(label, { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.waitForURL('**/dashboard');
  await signOut();
  assert.equal(await page.locator('.auth-divider').isVisible(), false);
  assert.equal(await page.getByRole('button', { name: /Google/ }).count(), 0);
  await signIn();
  await page.getByText(emptyMessage, { exact: true }).waitFor();
  assert.equal(await page.getByRole('region', { name: 'Application overview' }).locator('article').count(), 1);
  assert.equal(await page.getByText(/Student role active|Functions? [12]/i).count(), 0);
  console.log('PASS email signup and login, readable password limit, hidden Google option, and empty Dashboard');

  const scholarships = page.locator('.scholarship-card');
  assert.equal(await scholarships.getByText('Closed', { exact: true }).count(), 3);
  await page.getByRole('textbox', { name: 'Search scholarships' }).fill('Skills development');
  await scholarships.getByRole('heading', { name: openScholarship }).waitFor();
  assert.equal(await scholarships.count(), 1);
  await scholarships.getByText('Open', { exact: true }).waitFor();
  console.log('PASS Dashboard scholarship search and open/closed labels');

  let failList;
  const delayedFailure = new Promise((resolve) => { failList = resolve; });
  await page.route('**/api/applications', async (route) => {
    await delayedFailure;
    await route.fulfill({ status: 500, json: { message: 'Synthetic list failure.' } });
  });
  await track();
  await page.getByRole('status').getByText('Loading applications…').waitFor();
  assert.equal(await page.getByText(/matching application|No applications match/).count(), 0);
  assert.equal(await page.getByText(emptyMessage).count(), 0);
  failList();
  await page.getByRole('alert').getByText('Couldn’t load applications.').waitFor();
  await page.getByRole('searchbox', { name: 'Search applications' }).fill('nonexistent');
  assert.equal(await page.getByText(/matching application|No applications match/).count(), 0);
  assert.equal(await page.getByText(emptyMessage).count(), 0);
  await clear.click();
  assert.equal(await clear.count(), 0);
  await page.unroute('**/api/applications');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByText(emptyMessage).waitFor();
  await dashboard();
  await page.getByRole('link', { name: 'Start an application' }).click();
  await page.waitForURL('**/apply');
  console.log('PASS Track loading, failure, retry and empty account, plus the Dashboard start link');

  await submit();
  await page.getByRole('alert').getByText(/Choose a scholarship and study level/).waitFor();
  const select = page.locator('#scholarship');
  const closedOption = select.locator('option').filter({ hasText: closedScholarship });
  assert.equal(await closedOption.isDisabled(), true);
  await page.getByText('0.00–4.00, up to two decimal places').waitFor();
  await page.getByText('Required · 20–500 characters').waitFor();
  await page.getByText('PDF, DOC or DOCX · maximum 5 MB').waitFor();

  // Let the form cross midnight in Karachi, then exercise a stale client against the fixed server date.
  const beforeDeadline = new Date('2026-10-18T18:59:59.000Z');
  await page.clock.setFixedTime(beforeDeadline);
  await page.reload();
  await select.selectOption(closedScholarship);
  await page.clock.setFixedTime(new Date('2026-10-18T19:00:00.000Z'));
  await page.getByRole('alert').getByText(/This scholarship has closed/).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Submit application' }).isDisabled(), true);
  await page.clock.setFixedTime(beforeDeadline);
  await page.reload();
  await select.selectOption(closedScholarship);
  await page.locator('#studyLevel').selectOption('Undergraduate');
  await page.locator('#cgpa').fill('3.65');
  await page.locator('#statement').fill(statement);
  const rejected = page.waitForResponse((response) => response.url().endsWith('/api/applications') && response.request().method() === 'POST');
  await submit();
  assert.equal((await rejected).status(), 409);
  await page.getByRole('alert').getByText(/This scholarship has closed/).waitFor();
  assert.equal(await closedOption.isDisabled(), true);
  await review.getByText(statement, { exact: true }).waitFor();
  console.log('PASS blank-form validation, deadline rollover, and live server rejection with the form preserved');

  await page.clock.setFixedTime(scholarshipFixtureTime);
  await select.selectOption(openScholarship);
  await review.getByText(openScholarship, { exact: true }).waitFor();
  await review.getByText('Undergraduate', { exact: true }).waitFor();
  await review.getByText('3.65', { exact: true }).waitFor();
  await page.locator('#studyLevel').selectOption('Graduate');
  await page.locator('#cgpa').fill('3.85');
  await page.locator('#statement').fill(`Revised statement.\n${'x'.repeat(440)}`);
  await review.getByText(/Revised statement/).waitFor();
  await review.getByText('Graduate', { exact: true }).waitFor();
  await review.getByText('3.85', { exact: true }).waitFor();
  await page.locator('#supportingDocument').setInputFiles({ name: filename, mimeType: 'application/pdf', buffer: samplePdf() });
  await review.getByText(filename, { exact: true }).waitFor();
  await checkReviewLayout(1440, false);
  await checkReviewLayout(360, true);
  await page.locator('#supportingDocument').setInputFiles([]);
  await review.getByText('No file selected', { exact: true }).waitFor();
  await page.locator('#statement').fill(statement);
  await review.getByText(statement, { exact: true }).waitFor();
  const created = page.waitForResponse((response) => response.url().endsWith('/api/applications') && response.request().method() === 'POST');
  await submit();
  const response = await created;
  assert.equal(response.status(), 201);
  const { appId } = (await response.json()).application;
  await page.getByRole('heading', { name: 'Application created' }).waitFor();
  console.log('PASS live Apply edits, optional file selection and removal, desktop/mobile review layout, and submission');

  await dashboard();
  await page.locator('.tracker-card').getByText(appId, { exact: true }).waitFor();
  await track();
  const record = page.locator('article.tracking-item').filter({ hasText: appId });
  await record.waitFor();
  assert.equal(await clear.count(), 0);
  await page.getByRole('searchbox', { name: 'Search applications' }).fill('no-such-record');
  await page.getByRole('status').getByText('No applications match your filters').waitFor();
  await clear.click();
  await record.waitFor();
  await page.getByLabel('Filter by status').selectOption('Submitted');
  await clear.waitFor();
  await clear.click();
  await page.reload();
  await record.waitFor();
  await record.getByRole('button', { name: 'View details' }).click();
  await record.getByText(statement, { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  await signOut();
  await signIn();
  await page.locator('.tracker-card').getByText(appId, { exact: true }).waitFor();
  await track();
  await record.waitFor();
  console.log('PASS the same reference on Dashboard and Track after refresh and re-login, with distinct no-match and clear-filter behavior');
} finally {
  await browser.close();
}
