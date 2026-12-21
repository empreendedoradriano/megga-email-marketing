import { getCollection, insert, update, remove, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/integrations', '').replace(/^\//, '');

  if ((path === '' || path === '/') && event.httpMethod === 'GET') {
    return jsonResponse(200, await getCollection('integrations'));
  }
  if (/^[\w-]+$/.test(path) && event.httpMethod === 'POST') {
    const provider = path;
    const config = JSON.parse(event.body || '{}');
    const integrations = await getCollection('integrations');
    const existing = integrations.find(i => i.provider === provider);
    if (existing) await update('integrations', existing.id, { config });
    else await insert('integrations', { provider, config, is_active: 0 });
    return jsonResponse(200, { success: true });
  }
  if (path.endsWith('/activate') && event.httpMethod === 'POST') {
    const provider = path.split('/')[0];
    const integrations = await getCollection('integrations');
    for (const i of integrations) {
      await update('integrations', i.id, { is_active: i.provider === provider ? 1 : 0 });
    }
    return jsonResponse(200, { success: true });
  }
  if (/^[\w-]+$/.test(path) && event.httpMethod === 'DELETE') {
    const integrations = await getCollection('integrations');
    const existing = integrations.find(i => i.provider === path);
    if (existing) await remove('integrations', existing.id);
    return jsonResponse(200, { success: true });
  }
  if (path.endsWith('/test') && event.httpMethod === 'POST') {
    const provider = path.split('/')[0];
    const config = JSON.parse(event.body || '{}');
    try {
      if (provider === 'brevo') {
        const r = await fetch('https://api.brevo.com/v3/account', { headers: { 'api-key': config.api_key, 'Accept': 'application/json' } });
        if (!r.ok) throw new Error('API key inválida');
        return jsonResponse(200, { success: true });
      }
      if (provider === 'sendgrid') {
        const r = await fetch('https://api.sendgrid.com/v3/user/profile', { headers: { 'Authorization': `Bearer ${config.api_key}` } });
        if (!r.ok) throw new Error('API key inválida');
        return jsonResponse(200, { success: true });
      }
      return jsonResponse(200, { success: true });
    } catch (e) {
      return jsonResponse(400, { error: e.message });
    }
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
