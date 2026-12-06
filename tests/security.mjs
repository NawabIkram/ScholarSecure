import assert from 'node:assert/strict';
import { closedScholarship, openScholarship, samplePdf } from './fixture.mjs';
import { getScholarshipDate, isScholarshipOpen, SCHOLARSHIPS } from '../server/scholarships.js';

const base = process.env.SCHOLARSECURE_TEST_URL || 'http://127.0.0.1:5000';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) {
  throw new Error('Run the validation suite on a local demo instance.');
}

const results = [];
async function check(id, name, expected, test) {
  try {
    results.push({ id, name, expected, actual: await test(), result: 'PASS' });
  } catch (error) {
    results.push({ id, name, expected, actual: error.message, result: 'FAIL' });
  }
}

async function api(path, { method = 'GET', body, cookie, raw, contentType = 'application/json' } = {}) {
  const response = await fetch(new URL(`/api${path}`, base), {
    method, redirect: 'error', headers: {
      ...(method !== 'GET' && { 'Content-Type': contentType }),
      ...(cookie && { Cookie: cookie }),
    },
    body: method === 'GET' ? undefined : raw ?? JSON.stringify(body ?? {}),
  });
  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : Buffer.from(await response.arrayBuffer());
  return { status: response.status, data, headers: response.headers };
}
async function login(email, password) {
  const response = await api('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(response.status, 200);
  const header = response.headers.get('set-cookie');
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Strict/i);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(Object.hasOwn(response.data, 'token'), false);
  assert.equal(Object.hasOwn(response.data.user, 'password'), false);
  return { cookie: header.split(';')[0], user: response.data.user };
}
const student = await login('student@scholarsecure.demo', 'Student123!');
const second = await login('areeba@scholarsecure.demo', 'Student123!');
const officer = await login('officer@scholarsecure.demo', 'Officer123!');
const valid = {
  scholarship: openScholarship, studyLevel: 'Undergraduate',
  cgpa: '3.45', statement: 'This local validation record verifies scholarship application persistence.',
};
const statement = 'This literal <em>coursework</em> marker should be rendered as plain text.';
const pdf = samplePdf();
const file = { name: 'test-evidence.pdf', base64: pdf.toString('base64') };
const post = (body, cookie = student.cookie) => api('/applications', { method: 'POST', cookie, body });
const patch = (path, body, cookie = officer.cookie) => api(`/applications/${path}`, { method: 'PATCH', cookie, body });
let appId;

await check('S01', 'Anonymous access', '401 for protected list', async () => {
  const { status } = await api('/applications');
  assert.equal(status, 401);
  return status;
});
await check('S02', 'Modified JWT', '401 when a JWT signature byte changes', async () => {
  const parts = student.cookie.split('.');
  parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
  const { status } = await api('/auth/me', { cookie: parts.join('.') });
  assert.equal(status, 401);
  return status;
});
await check('S03', 'Role permissions', '403 for student decision and officer submission', async () => {
  const statuses = [
    (await patch('APP-1001/status', { status: 'Approved' }, student.cookie)).status,
    (await post(valid, officer.cookie)).status,
  ];
  assert.deepEqual(statuses, [403, 403]);
  return statuses.join(', ');
});
await check('S04', 'Record identifier isolation', 'Owner 200, different student 404, absent from other student list', async () => {
  const own = await api('/applications/APP-1002', second);
  const other = await api('/applications/APP-1002', student);
  const list = await api('/applications', student);
  assert.equal(own.status, 200);
  assert.equal(other.status, 404);
  assert.equal(list.status, 200);
  assert.ok(!list.data.some((record) => record.appId === 'APP-1002'));
  return '200, 404, absent';
});
await check('S05', 'Logout and session invalidation', '204 followed by 401 for the same cookie', async () => {
  const temporary = await login('student@scholarsecure.demo', 'Student123!');
  const logout = await api('/auth/logout', { ...temporary, method: 'POST' });
  const after = await api('/auth/me', temporary);
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie'), /scholarsecure_session=;/);
  assert.equal(after.status, 401);
  return '204, 401';
});
await check('S06', 'Required, long and unexpected input', '400 for each invalid application and malformed JSON', async () => {
  const statuses = [];
  for (const body of [{}, { ...valid, statement: 'x'.repeat(501) }, { ...valid, statement: [] }, { ...valid, cgpa: '   ' }, { ...valid, cgpa: '4.01' }]) {
    statuses.push((await post(body)).status);
  }
  statuses.push((await api('/applications', { ...student, method: 'POST', raw: '{' })).status);
  assert.deepEqual(statuses, Array(6).fill(400));
  return statuses.join(', ');
});
await check('S07', 'Submission and literal markup persistence', '201 with PDF; owner detail returns unchanged literal text', async () => {
  const created = await post({ ...valid, statement: `  ${statement}  `, document: file });
  assert.equal(created.status, 201);
  appId = created.data.application.appId;
  const detail = await api(`/applications/${appId}`, student);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.statement, statement);
  assert.equal(detail.data.documentName, file.name);
  assert.equal(detail.data.documentStatus, 'Awaiting verification');
  return '201, 200, literal text and document metadata saved';
});
await check('S08', 'Unexpected database query value', '400 for object email or nonstandard reference', async () => {
  const invalid = await api('/auth/login', { method: 'POST', body: { email: { value: 'unknown' }, password: 'demo' } });
  const reference = await api('/applications/APP-invalid', officer);
  assert.equal(invalid.status, 400);
  assert.equal(reference.status, 400);
  return '400, 400';
});
await check('S09', 'Attachment type and size', '400 for unsupported, mismatched and oversized documents', async () => {
  const tooLarge = Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64');
  const statuses = [];
  for (const document of [{ ...file, name: 'test.txt' }, { ...file, base64: 'YWJj' }, { ...file, base64: tooLarge }]) {
    statuses.push((await post({ ...valid, document })).status);
  }
  assert.deepEqual(statuses, [400, 400, 400]);
  return statuses.join(', ');
});
await check('S10', 'Student response minimization', 'Masked phone and CNIC with no internal fields or attachment bytes', async () => {
  const detail = await api('/applications/APP-1001', student);
  assert.equal(detail.status, 200);
  assert.match(detail.data.phone, /\*\*\*/);
  assert.match(detail.data.cnic, /\*\*\*/);
  for (const field of ['studentId', 'internalNote', 'document', '_id', '__v']) assert.equal(Object.hasOwn(detail.data, field), false);
  return 'Masked contact fields; internal fields absent; session uses HttpOnly cookie';
});
await check('S11', 'Document download boundaries', 'Owner and officer can download; another student receives 404', async () => {
  assert.ok(appId);
  const path = `/applications/${appId}/document`;
  const owner = await api(path, student);
  const reviewer = await api(path, officer);
  const other = await api(path, second);
  assert.deepEqual([owner.status, reviewer.status, other.status], [200, 200, 404]);
  assert.deepEqual(owner.data, pdf);
  assert.deepEqual(reviewer.data, pdf);
  assert.match(owner.headers.get('content-disposition'), /attachment.*test-evidence\.pdf/);
  assert.equal(owner.headers.get('content-type'), 'application/octet-stream');
  return '200, 200, 404; bytes match; download forced';
});
await check('S12', 'Officer decision and document verification', 'Officer changes persist; student document update returns 403', async () => {
  assert.ok(appId);
  const denied = await patch(`${appId}/document`, { documentStatus: 'Verified' }, student.cookie);
  const verified = await patch(`${appId}/document`, { documentStatus: 'Verified' });
  const approved = await patch(`${appId}/status`, { status: 'Approved' });
  const detail = await api(`/applications/${appId}`, student);
  assert.deepEqual([denied.status, verified.status, approved.status, detail.status], [403, 200, 200, 200]);
  assert.equal(detail.data.status, 'Approved');
  assert.equal(detail.data.documentStatus, 'Verified');
  return '403, 200, 200, 200; Approved and Verified in the student record';
});
await check('S13', 'Concurrent application references', 'Four parallel creates succeed with distinct references', async () => {
  const created = await Promise.all(Array.from({ length: 4 }, () => post(valid)));
  assert.deepEqual(created.map((item) => item.status), [201, 201, 201, 201]);
  assert.equal(new Set(created.map((item) => item.data.application.appId)).size, 4);
  return 'Four 201 responses and four unique references';
});
await check('S14', 'Content type and request limits', 'Non-JSON mutation 415; excessive body 413', async () => {
  const plain = await api('/auth/logout', { ...student, method: 'POST', raw: 'test', contentType: 'text/plain' });
  const large = await api('/auth/login', { method: 'POST', raw: JSON.stringify({ email: 'x'.repeat(40000) }) });
  assert.deepEqual([plain.status, large.status], [415, 413]);
  return '415, 413';
});
await check('S15', 'Invalid and missing officer updates', '400 for unsupported status, 404 for absent reference', async () => {
  const invalid = await patch(`${appId}/status`, { status: 'Unknown' });
  const missing = await patch('APP-99999999999999/status', { status: 'Approved' });
  assert.deepEqual([invalid.status, missing.status], [400, 404]);
  return '400, 404';
});
await check('S16', 'Inclusive scholarship deadline', 'Open through Asia/Karachi deadline and 409 for an expired submission', async () => {
  const scholarship = SCHOLARSHIPS.find(({ title }) => title === closedScholarship);
  const lastInstant = getScholarshipDate(new Date('2026-10-18T18:59:59.999Z'));
  const cutoff = getScholarshipDate(new Date('2026-10-18T19:00:00.000Z'));
  assert.deepEqual([lastInstant, cutoff], ['2026-10-18', '2026-10-19']);
  assert.equal(isScholarshipOpen(scholarship, lastInstant), true);
  assert.equal(isScholarshipOpen(scholarship, cutoff), false);
  const before = await api('/applications', student);
  const rejected = await post({ ...valid, scholarship: closedScholarship });
  assert.equal(rejected.status, 409);
  assert.equal(rejected.data.code, 'SCHOLARSHIP_CLOSED');
  assert.match(rejected.data.message, /Choose an open scholarship/);
  const after = await api('/applications', student);
  assert.equal(after.data.length, before.data.length);
  return 'Open at 23:59:59.999, closed at midnight; API returned 409 and created no record';
});

for (const row of results) {
  console.log(`${row.id} ${row.result} — ${row.name}\n  Expected: ${row.expected}\n  Actual:   ${row.actual}`);
}
const failed = results.filter((row) => row.result === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} API checks passed.`);
if (failed) process.exitCode = 1;
