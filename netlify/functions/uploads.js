import { getCollection, insert, remove, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';
import { getStore } from '@netlify/blobs';

const filesStore = getStore('megga_files');

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/uploads', '').replace(/^\//, '');

  if ((path === '' || path === '/') && event.httpMethod === 'GET') {
    return jsonResponse(200, await getCollection('files'));
  }
  if ((path === '' || path === '/') && event.httpMethod === 'POST') {
    try {
      const { filename, data, mime_type, original_name, size } = JSON.parse(event.body || '{}');
      if (!filename || !data) return jsonResponse(400, { error: 'Dados inválidos' });
      await filesStore.set(filename, data, { metadata: { contentType: mime_type } });
      const url = `/.netlify/builders/file-proxy/${filename}`;
      return jsonResponse(200, await insert('files', { filename, original_name, mime_type, size, url }));
    } catch (e) {
      return jsonResponse(400, { error: e.message });
    }
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'DELETE') {
    const files = await getCollection('files');
    const file = files.find(f => String(f.id) === path);
    if (file) { try { await filesStore.delete(file.filename); } catch {} await remove('files', path); }
    return jsonResponse(200, { success: true });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
