import bcrypt from 'bcryptjs';
import { getCollection, getOne, update, insert } from './_lib/db.js';
import { signToken, requireAuth, jsonResponse } from './_lib/auth.js';

async function ensureAdmin() {
  try {
    const users = await getCollection('users');
    const admin = users.find(u => u.email === 'admin@megga.com');
    if (!admin) {
      const hash = bcrypt.hashSync('admin123', 10);
      await insert('users', {
        email: 'admin@megga.com',
        password: hash,
        name: 'Administrador',
        role: 'admin'
      });
      console.log('✅ Admin criado com sucesso');
    }
  } catch (e) {
    console.error('❌ Erro ao criar admin:', e.message);
  }
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  
  try {
    await ensureAdmin();
  } catch (e) {
    console.error('❌ Falha no ensureAdmin:', e);
  }
  
  const path = event.path.replace('/.netlify/functions/auth', '').replace(/^\//, '');

  if (path === 'login' && event.httpMethod === 'POST') {
    try {
      const body = event.body ? JSON.parse(event.body) : {};
      const email = (body.email || '').toLowerCase().trim();
      const password = body.password || '';
      
      console.log('🔍 Tentativa de login:', email);
      
      const users = await getCollection('users');
      const user = users.find(u => u.email.toLowerCase() === email);
      
      if (!user) {
        return jsonResponse(401, { error: 'E-mail não encontrado. Use: admin@megga.com' });
      }
      
      const isMatch = bcrypt.compareSync(password, user.password);
      if (!isMatch) {
        return jsonResponse(401, { error: 'Senha incorreta. Use: admin123' });
      }
      
      const token = signToken(user);
      console.log('✅ Login bem-sucedido:', email);
      
      return jsonResponse(200, {
        token,
        user: { id: user.id, email: user.email, name: user.name, role: user.role }
      });
    } catch (e) {
      console.error('❌ ERRO CRÍTICO NO LOGIN:', e);
      return jsonResponse(500, { error: 'Erro interno: ' + e.message });
    }
  }

  if (path === 'me' && event.httpMethod === 'GET') {
    const auth = requireAuth(event);
    if (auth.error) return auth.error;
    const user = await getOne('users', auth.user.id);
    if (!user) return jsonResponse(404, { error: 'Usuário não encontrado' });
    return jsonResponse(200, { id: user.id, email: user.email, name: user.name, role: user.role });
  }

  if (path === 'change-password' && event.httpMethod === 'POST') {
    const auth = requireAuth(event);
    if (auth.error) return auth.error;
    const body = event.body ? JSON.parse(event.body) : {};
    const user = await getOne('users', auth.user.id);
    if (!bcrypt.compareSync(body.currentPassword, user.password)) {
      return jsonResponse(400, { error: 'Senha atual incorreta' });
.    }
    await update('users', auth.user.id, { password: bcrypt.hashSync(body.newPassword, 10) });
    return jsonResponse(200, { success: true });
  }

  return jsonResponse(404, { error: 'Rota não encontrada: ' + path });
}
