import { createRequire } from 'node:module';

const { OAuth2Client } = createRequire(new URL('../server/package.json', import.meta.url))('google-auth-library');

// Replace Google's certificate download. The real verifier still checks each signed fixture.
OAuth2Client.prototype.getFederatedSignonCertsAsync = async function () {
  return { certs: { fixture: process.env.SCHOLARSECURE_TEST_GOOGLE_KEY }, format: 'PEM' };
};
