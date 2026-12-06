import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import GoogleChallenge from '../models/GoogleChallenge.js';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { exceedsPasswordLimit, MIN_SIGNUP_PASSWORD_LENGTH, PASSWORD_TOO_LONG } from '../passwordPolicy.js';
import { authenticate, cookieOptions, profile, readCookie, SESSION_COOKIE } from '../middleware/auth.js';

const router = Router();
const google = new OAuth2Client();
const GOOGLE_NONCE_COOKIE = 'scholarsecure_google_nonce';
const GOOGLE_NONCE_TTL = 15 * 60 * 1000;
const googleCookieOptions = () => ({ ...cookieOptions(), path: '/api/auth/google' });
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again later.' },
});
const signupLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many signup attempts. Please try again later.' },
});
const emailValidation = body('email').isString().bail().trim().toLowerCase()
  .isLength({ max: 200 }).isEmail();
const loginValidation = [
  emailValidation,
  body('password').isString().bail().notEmpty().bail()
    .custom((value) => !exceedsPasswordLimit(value)).withMessage(PASSWORD_TOO_LONG),
];
const signupValidation = [
  body('name').isString().bail().trim().isLength({ min: 1, max: 100 }),
  emailValidation,
  body('password').isString().bail()
    .custom((value) => !exceedsPasswordLimit(value)).withMessage(PASSWORD_TOO_LONG).bail()
    .custom((value) => [...value].length >= MIN_SIGNUP_PASSWORD_LENGTH),
];

async function startSession(res, user, status = 200) {
  const sessionId = randomUUID();
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256', subject: user.id, jwtid: sessionId,
    issuer: 'scholarsecure', audience: 'scholarsecure-web',
    expiresIn: Number(process.env.JWT_TTL_SECONDS || 7200),
  });
  const expires = new Date(jwt.decode(token).exp * 1000);
  await Session.create({ _id: sessionId, userId: user.id, expiresAt: expires });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires });
  res.status(status).json({ user: profile(user) });
}

function accountConflict(res) {
  return res.status(409).json({ message: 'An account already uses this email. Sign in using your original method.' });
}

router.post('/signup', signupLimit, signupValidation, async (req, res, next) => {
  const errors = validationResult(req).mapped();
  if (errors.name) return res.status(400).json({ message: 'Enter a name of 1 to 100 characters.' });
  if (errors.email) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (errors.password) {
    return res.status(400).json({ message: errors.password.msg === PASSWORD_TOO_LONG
      ? PASSWORD_TOO_LONG : `Use at least ${MIN_SIGNUP_PASSWORD_LENGTH} characters.` });
  }

  try {
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password, role: 'student', roleLabel: 'Student' });
    await startSession(res, user, 201);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) return accountConflict(res);
    next(error);
  }
});

router.get('/google/config', async (req, res, next) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return res.json({ clientId: null });

  try {
    const challengeId = readCookie(req, GOOGLE_NONCE_COOKIE);
    let challenge = challengeId && await GoogleChallenge.findOne({
      _id: challengeId, expiresAt: { $gt: new Date() },
    });
    if (!challenge) {
      challenge = await GoogleChallenge.create({
        _id: randomUUID(), nonce: randomUUID(), expiresAt: new Date(Date.now() + GOOGLE_NONCE_TTL),
      });
      res.cookie(GOOGLE_NONCE_COOKIE, challenge.id, { ...googleCookieOptions(), maxAge: GOOGLE_NONCE_TTL });
    }
    res.json({ clientId, nonce: challenge.nonce });
  } catch (error) {
    next(error);
  }
});

router.post('/google', loginLimit, async (req, res, next) => {
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) return res.status(503).json({ message: 'Google sign-in is currently unavailable.' });

  const { credential } = req.body || {};
  if (typeof credential !== 'string' || !credential || credential.length > 8192) {
    return res.status(400).json({ message: 'A Google credential is required.' });
  }

  const challengeId = readCookie(req, GOOGLE_NONCE_COOKIE);
  const expired = () => res.status(401).json({ message: 'Your Google sign-in attempt expired. Try again.' });
  if (!challengeId) return expired();

  let claims;
  try {
    claims = (await google.verifyIdToken({ idToken: credential, audience })).getPayload();
  } catch {
    return res.status(401).json({ message: 'Google sign-in could not be verified. Try again.' });
  }

  if (!claims?.sub || typeof claims.nonce !== 'string' || claims.email_verified !== true || !claims.email) {
    return res.status(401).json({ message: 'Use a verified Google email and try again.' });
  }

  try {
    const challenge = await GoogleChallenge.findOneAndDelete({
      _id: challengeId, nonce: claims.nonce, expiresAt: { $gt: new Date() },
    });
    if (!challenge) return expired();
    res.clearCookie(GOOGLE_NONCE_COOKIE, googleCookieOptions());

    const googleSub = claims.sub;
    let user = await User.findOne({ googleSub });
    if (!user) {
      try {
        user = await User.create({
          googleSub, name: claims.name?.trim().slice(0, 100) || 'Student', email: claims.email,
          role: 'student', roleLabel: 'Student',
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        user = await User.findOne({ googleSub });
        if (!user) return accountConflict(res);
      }
    }

    await startSession(res, user);
  } catch (error) {
    next(error);
  }
});

router.post('/login', loginLimit, loginValidation, async (req, res, next) => {
  const errors = validationResult(req).mapped();
  if (errors.email || errors.password) {
    return res.status(400).json({ message: errors.password?.msg === PASSWORD_TOO_LONG
      ? PASSWORD_TOO_LONG : 'Enter a valid email and password.' });
  }

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    await startSession(res, user);
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, (req, res) => res.json(req.user));

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await Session.deleteOne({ _id: req.sessionId });
    res.clearCookie(SESSION_COOKIE, cookieOptions());
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
