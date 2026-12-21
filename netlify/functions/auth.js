import bcrypt from 'bcryptjs';
import { getCollection, getOne, update, initDefaults } from './_lib/db.js';
import { signToken, requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const path = event.path.replace('/.netlify/functions/auth', '').replace(/^\//, '');

  if (path === 'login' && event.httpMethod === 'POST') {
    const { email, password } = JSON.parse(event.body || '{}');
    const users = await getCollection('users');
    const user = users.find(u => u.email === email);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return jsonResponse(401, { error: 'Credenciais inválidas' });
    }
    const token = signToken(user);
    return jsonResponse(200, {
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role }
    });
  }

  if (path === 'me' && event.httpMethod === 'GET') {
    const auth = requireAuth(event);
    if (auth.error) return auth.error;
    const user = await getOne('users', auth.user.id);
    return jsonResponse(200, { id: user.id, email: user.email, name: user.name, role: user.role });
  }

  if (path === 'change-password' && event.httpMethod === 'POST') {
    const auth = requireAuth(event);
    if (auth.error) return auth.error;
    const { currentPassword, newPassword } = JSON.parse(event.body || '{}');
    const user = await getOne('users', auth.user.id);
    if (!bcrypt.compareSync(currentPassword, user.password)) {
      return jsonResponse(400, { error: 'Senha atual incorreta' });
    }
    await update('users', auth.user.id, { password: bcrypt.hashSync(newPassword, 10) });
    return jsonResponse(200, { success: true });
  }

  return jsonResponse(404, { error: 'Rota não encontrada' });
}
