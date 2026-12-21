import { getCollection, insert, update, remove, getOne, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/campaigns', '').replace(/^\//, '');

  if ((path === '' || path === '/') && event.httpMethod === 'GET') {
    const campaigns = await getCollection('campaigns');
    campaigns.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return jsonResponse(200, campaigns);
  }
  if ((path === '' || path === '/') && event.httpMethod === 'POST') {
    const data = JSON.parse(event.body || '{}');
    return jsonResponse(200, await insert('campaigns', {
      name: data.name, subject: data.subject, html_content: data.html_content || '',
      from_name: data.from_name || '', from_email: data.from_email || '', reply_to: data.reply_to || '',
      status: 'draft', total_recipients: (data.contact_ids || []).length,
      sent_count: 0, delivered_count: 0, failed_count: 0, opened_count: 0, clicked_count: 0,
      recipient_ids: data.contact_ids || []
    }));
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'GET') {
    const campaign = await getOne('campaigns', path);
    if (!campaign) return jsonResponse(404, { error: 'Não encontrada' });
    const contacts = await getCollection('contacts');
    const recipients = (campaign.recipient_ids || []).map(id => contacts.find(c => c.id === id)).filter(Boolean);
    return jsonResponse(200, { ...campaign, recipients });
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'PUT') {
    const data = JSON.parse(event.body || '{}');
    const updates = { ...data };
    if (data.contact_ids !== undefined) { updates.recipient_ids = data.contact_ids; updates.total_recipients = data.contact_ids.length; }
    return jsonResponse(200, await update('campaigns', path, updates) || { success: true });
  }
  if (/^\d+$/.test(path) && event.httpMethod === 'DELETE') {
    await remove('campaigns', path);
    return jsonResponse(200, { success: true });
  }
  if (path.endsWith('/schedule') && event.httpMethod === 'POST') {
    const { scheduled_at } = JSON.parse(event.body || '{}');
    await update('campaigns', path.split('/')[0], { status: 'scheduled', scheduled_at });
    return jsonResponse(200, { success: true });
  }
  if (path.endsWith('/progress') && event.httpMethod === 'GET') {
    const campaign = await getOne('campaigns', path.split('/')[0]);
    if (!campaign) return jsonResponse(404, { error: 'Não encontrada' });
    return jsonResponse(200, {
      total: campaign.total_recipients, sent: campaign.sent_count,
      delivered: campaign.delivered_count, failed: campaign.failed_count,
      opened: campaign.opened_count, clicked: campaign.clicked_count
    });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
