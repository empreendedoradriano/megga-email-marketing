import { getCollection, insert, update, remove, getOne, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/templates', '').replace(/^\//, '');
  const params = event.queryStringParameters || {};

  if ((path === '' || path === '/') && event.httpMethod === 'GET') {
    let templates = await getCollection('templates');
    if (params.category) templates = templates.filter(t => t.category === params.category);
    return jsonResponse(200, templates);
  }
  if ((path === '' || path === '/') && event.httpMethod === 'POST') {
    return jsonResponse(200, await insert('templates', JSON.parse(event.body || '{}')));
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'GET') {
    const t = await getOne('templates', path);
    if (!t) return jsonResponse(404, { error: 'Não encontrado' });
    return jsonResponse(200, t);
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'PUT') {
    return jsonResponse(200, await update('templates', path, JSON.parse(event.body || '{}')) || { success: true });
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'DELETE') {
    await remove('templates', path);
    return jsonResponse(200, { success: true });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
