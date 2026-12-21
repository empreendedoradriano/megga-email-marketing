import { getCollection, getOne, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/reports', '').replace(/^\//, '');

  if (path === 'dashboard') {
    const contacts = await getCollection('contacts');
    const campaigns = await getCollection('campaigns');
    return jsonResponse(200, {
      totalContacts: contacts.filter(c => !c.unsubscribed).length,
      totalCampaigns: campaigns.length,
      totalSent: campaigns.reduce((s, c) => s + (c.sent_count || 0), 0),
      totalDelivered: campaigns.reduce((s, c) => s + (c.delivered_count || 0), 0),
      totalOpened: campaigns.reduce((s, c) => s + (c.opened_count || 0), 0),
      totalClicked: campaigns.reduce((s, c) => s + (c.clicked_count || 0), 0),
      totalFailed: campaigns.reduce((s, c) => s + (c.failed_count || 0), 0),
      recentCampaigns: [...campaigns].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10)
    });
  }
  if (path === 'history') return jsonResponse(200, await getCollection('campaigns'));
  if (path.startsWith('campaign/')) {
    const campaign = await getOne('campaigns', path.split('/')[1]);
    if (!campaign) return jsonResponse(404, { error: 'Não encontrada' });
    return jsonResponse(200, { campaign, logs: [] });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}
