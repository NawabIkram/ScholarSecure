let currentUser = null;

export function clearLegacyStorage() {
  for (const storage of [window.sessionStorage, window.localStorage]) {
    for (const key of ['scholarsecure_token', 'scholarsecure_current_user', 'scholarsecure_session', 'scholarsecure_demo_applications']) {
      storage.removeItem(key);
    }
  }
}

async function request(endpoint, { method = 'GET', body, redirectOnUnauthorized = true, signal } = {}) {
  const response = await fetch(`/api${endpoint}`, {
    method,
    signal,
    headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body || {}),
  });

  if (response.status === 204) return;
  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    if (response.status === 401 && redirectOnUnauthorized) {
      currentUser = null;
      window.location.replace('/login?session_expired=1');
    }
    const error = new Error(data?.message || 'The server did not return a valid response.');
    error.status = response.status;
    throw error;
  }
  return data;
}

async function authenticateWith(endpoint, body) {
  const data = await request(endpoint, {
    method: 'POST', body, redirectOnUnauthorized: false,
  });
  currentUser = data.user;
  return currentUser;
}

export function loginAPI(email, password) {
  return authenticateWith('/auth/login', { email, password });
}

export function signupAPI(name, email, password) {
  return authenticateWith('/auth/signup', { name, email, password });
}

export function googleConfigAPI(signal) {
  return request('/auth/google/config', { redirectOnUnauthorized: false, signal });
}

export function googleLoginAPI(credential) {
  return authenticateWith('/auth/google', { credential });
}

export async function fetchCurrentUser() {
  try {
    currentUser = await request('/auth/me', { redirectOnUnauthorized: false });
  } catch (error) {
    if (error.status !== 401) throw error;
    currentUser = null;
  }
  return currentUser;
}

export async function logoutAPI() {
  try {
    await request('/auth/logout', { method: 'POST', redirectOnUnauthorized: false });
  } catch (error) {
    if (error.status !== 401) throw error;
  }
  currentUser = null;
  clearLegacyStorage();
}

export function getCurrentUser() {
  return currentUser;
}

export function fetchApplications() {
  return request('/applications');
}

export function createApplicationAPI(formData) {
  return request('/applications', { method: 'POST', body: formData });
}

export function updateApplicationStatusAPI(appId, status) {
  return request(`/applications/${encodeURIComponent(appId)}/status`, { method: 'PATCH', body: { status } });
}

export function reviewDocumentAPI(appId, documentStatus) {
  return request(`/applications/${encodeURIComponent(appId)}/document`, { method: 'PATCH', body: { documentStatus } });
}

export function documentURL(appId) {
  return `/api/applications/${encodeURIComponent(appId)}/document`;
}

export const SCHOLARSHIP_OPTIONS = [
  'HEC Need-Based Scholarship',
  'Punjab Educational Endowment Fund',
  'University Merit Support Grant',
  'Digital Skills Access Scholarship',
];
