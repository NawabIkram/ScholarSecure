import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';
import User from '../models/User.js';

export const SESSION_COOKIE = 'scholarsecure_session';
export function cookieOptions() {
  return { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api' };
}

export function profile(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, roleLabel: user.roleLabel };
}

export function readCookie(req, name) {
  const prefix = `${name}=`;
  return req.headers.cookie?.split(';').map((item) => item.trim())
    .find((item) => item.startsWith(prefix))?.slice(prefix.length);
}

export async function authenticate(req, res, next) {
  const token = readCookie(req, SESSION_COOKIE);
  const reject = () => res.status(401).json({ message: 'Please sign in to continue.' });
  if (!token) return reject();

  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], issuer: 'scholarsecure', audience: 'scholarsecure-web',
    });
  } catch {
    return reject();
  }

  try {
    const session = await Session.findOne({
      _id: claims.jti, userId: claims.sub, expiresAt: { $gt: new Date() },
    });
    if (!session) return reject();
    const user = await User.findById(session.userId).select('name email role roleLabel');
    if (!user || !['student', 'officer'].includes(user.role)) return reject();

    req.user = profile(user);
    req.sessionId = session.id;
    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
}
