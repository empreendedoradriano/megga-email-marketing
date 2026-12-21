import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'megga_secret_netlify_2026';

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}

export function getAuthUser(event) {
  const auth = event.headers.authorization || event.headers.Authorization;
  if (!auth) return null;
  return verifyToken(auth.replace('Bearer ', ''));
}

export function requireAuth(event) {
  const user = getAuthUser(event);
  if (!user) return { error: { statusCode: 401, body: JSON.stringify({ error: 'Não autenticado' }) } };
  return { user };
}

export function jsonResponse(statusCode, data) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS'
    },
    body: JSON.stringify(data)
  };
}
