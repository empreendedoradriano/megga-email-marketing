import { getCollection, insert, update, remove, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/contacts', '').replace(/^\//, '');
  const params = event.queryStringParameters || {};

  if (path === 'groups' && event.httpMethod === 'GET') {
    const groups = await getCollection('groups');
    const contacts = await getCollection('contacts');
    return jsonResponse(200, groups.map(g => ({ ...g, contact_count: contacts.filter(c => c.group_name === g.name).length })));
  }
  if (path === 'groups' && event.httpMethod === 'POST') {
    const { name, description } = JSON.parse(event.body || '{}');
    const groups = await getCollection('groups');
    if (groups.some(g => g.name === name)) return jsonResponse(400, { error: 'Grupo já existe' });
    return jsonResponse(200, await insert('groups', { name, description }));
  }
  if (path.startsWith('groups/') && event.httpMethod === 'DELETE') {
    await remove('groups', path.split('/')[1]);
    return jsonResponse(200, { success: true });
  }
  if (path === 'import' && event.httpMethod === 'POST') {
    const { csv, group_name = 'Geral' } = JSON.parse(event.body || '{}');
    const lines = csv.split('\n').filter(l => l.trim());
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    let imported = 0, duplicates = 0;
    const contacts = await getCollection('contacts');
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row = {};
      headers.forEach((h, idx) => row[h] = values[idx]);
      const email = (row.email || '').toLowerCase().trim();
      if (!email) continue;
      if (contacts.some(c => c.email === email && c.group_name === (row.group || group_name))) { duplicates++; continue; }
      await insert('contacts', {
        email, name: row.name || row.nome || '', phone: row.phone || row.telefone || '',
        group_name: row.group || row.grupo || group_name, status: 'active', unsubscribed: 0
      });
      imported++;
    }
    return jsonResponse(200, { success: true, imported, duplicates, total: lines.length - 1 });
  }
  if ((path === '' || path === '/') && event.httpMethod === 'GET') {
    let contacts = await getCollection('contacts');
    if (params.search) {
      const s = params.search.toLowerCase();
      contacts = contacts.filter(c => c.email.toLowerCase().includes(s) || (c.name || '').toLowerCase().includes(s) || (c.phone || '').includes(s));
    }
    if (params.group) contacts = contacts.filter(c => c.group_name === params.group);
    if (params.status) contacts = contacts.filter(c => c.status === params.status);
    contacts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const page = Number(params.page) || 1;
    const limit = Number(params.limit) || 50;
    return jsonResponse(200, { contacts: contacts.slice((page - 1) * limit, page * limit), total: contacts.length, page, limit });
  }
  if ((path === '' || path === '/') && event.httpMethod === 'POST') {
    const { email, name, phone, group_name = 'Geral' } = JSON.parse(event.body || '{}');
    if (!email) return jsonResponse(400, { error: 'E-mail obrigatório' });
    const contacts = await getCollection('contacts');
    if (contacts.some(c => c.email === email.toLowerCase() && c.group_name === group_name)) {
      return jsonResponse(400, { error: 'Contato já existe neste grupo' });
    }
    return jsonResponse(200, await insert('contacts', { email: email.toLowerCase().trim(), name, phone, group_name, status: 'active', unsubscribed: 0 }));
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'PUT') {
    return jsonResponse(200, await update('contacts', path, JSON.parse(event.body || '{}')) || { success: true });
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'DELETE') {
    await remove('contacts', path);
    return jsonResponse(200, { success: true });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
