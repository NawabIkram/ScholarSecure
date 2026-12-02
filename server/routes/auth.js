import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { authenticate, cookieOptions, profile, SESSION_COOKIE } from '../middleware/auth.js';

const router = Router();
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again later.' },
});
const loginValidation = [
  body('email').isString().bail().trim().toLowerCase().isLength({ max: 200 }).isEmail()
    .withMessage('Enter a valid email address of at most 200 characters.'),
  body('password').isString().bail()
    .custom((value) => Buffer.byteLength(value) >= 1 && Buffer.byteLength(value) <= 72)
    .withMessage('Password must be between 1 and 72 bytes.'),
];

router.post('/login', loginLimit, loginValidation, async (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return res.status(400).json({ message: 'Enter a valid email and password.' });
  }

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const sessionId = randomUUID();
    const token = jwt.sign({}, process.env.JWT_SECRET, {
      algorithm: 'HS256', subject: user.id, jwtid: sessionId,
      issuer: 'scholarsecure', audience: 'scholarsecure-web',
      expiresIn: Number(process.env.JWT_TTL_SECONDS || 7200),
    });
    const expires = new Date(jwt.decode(token).exp * 1000);
    await Session.create({ _id: sessionId, userId: user.id, expiresAt: expires });
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires });
    res.json({ user: profile(user) });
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
