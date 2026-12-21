import { getCollection, update, getOne, initDefaults } from './_lib/db.js';
import { requireAuth, jsonResponse } from './_lib/auth.js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') return jsonResponse(200, {});
  await initDefaults();
  const auth = requireAuth(event);
  if (auth.error) return auth.error;
  const path = event.path.replace('/.netlify/functions/send', '').replace(/^\//, '');

  if (path.startsWith('test/') && event.httpMethod === 'POST') {
    const id = path.split('/')[1];
    const { test_email } = JSON.parse(event.body || '{}');
    const campaign = await getOne('campaigns', id);
    if (!campaign) return jsonResponse(404, { error: 'Campanha não encontrada' });
    try {
      await sendEmail({
        to: test_email,
        from_name: campaign.from_name || 'MEGGA',
        from_email: campaign.from_email || 'noreply@megga.com',
        subject: `[TESTE] ${campaign.subject}`,
        html: campaign.html_content || '',
        contact: { email: test_email, name: 'Teste', id: 0 },
        campaign
      });
      return jsonResponse(200, { success: true, message: 'E-mail de teste enviado' });
    } catch (e) {
      return jsonResponse(500, { error: e.message });
    }
  }

  if (path.startsWith('campaign/') && event.httpMethod === 'POST') {
    const id = path.split('/')[1];
    const campaign = await getOne('campaigns', id);
    if (!campaign) return jsonResponse(404, { error: 'Campanha não encontrada' });
    await update('campaigns', id, { status: 'sending' });
    // Dispara envio em background
    setImmediate(() => sendCampaign(campaign.id).catch(e => console.error(e)));
    return jsonResponse(200, { success: true, message: 'Envio iniciado' });
  }
  return jsonResponse(404, { error: 'Rota não encontrada' });
}

async function sendCampaign(campaignId) {
  const campaign = await getOne('campaigns', campaignId);
  if (!campaign) return;
  const contacts = await getCollection('contacts');
  const recipients = (campaign.recipient_ids || [])
    .map(id => contacts.find(c => c.id === id))
    .filter(c => c && !c.unsubscribed);

  if (recipients.length === 0) {
    await update('campaigns', campaignId, { status: 'completed', sent_at: new Date().toISOString() });
    return;
  }

  let sent = 0, delivered = 0, failed = 0;
  for (const contact of recipients) {
    try {
      await sendEmail({
        to: contact.email,
        from_name: campaign.from_name || 'MEGGA',
        from_email: campaign.from_email || 'noreply@megga.com',
        subject: campaign.subject,
        html: campaign.html_content || '',
        contact, campaign
      });
      delivered++; sent++;
    } catch (e) {
      failed++;
      console.error(`Falha para ${contact.email}:`, e.message);
    }
    if ((sent + failed) % 5 === 0) {
      await update('campaigns', campaignId, { sent_count: sent, delivered_count: delivered, failed_count: failed });
    }
    await new Promise(r => setTimeout(r, 100));
  }
  await update('campaigns', campaignId, {
    status: 'completed', sent_count: sent, delivered_count: delivered,
    failed_count: failed, sent_at: new Date().toISOString()
  });
}

async function sendEmail({ to, from_name, from_email, subject, html, contact, campaign }) {
  const integrations = await getCollection('integrations');
  const active = integrations.find(i => i.is_active);
  if (!active) throw new Error('Nenhuma integração configurada. Vá em Integrações.');
  const { provider, config } = active;
  const baseUrl = process.env.URL || 'http://localhost:8888';
  
  let personalized = html
    .replace(/\{\{name\}\}/g, contact.name || '')
    .replace(/\{\{email\}\}/g, contact.email)
    .replace(/\{\{unsubscribe_url\}\}/g, `${baseUrl}/unsubscribe.html?email=${encodeURIComponent(contact.email)}`)
    .replace(/\{\{campaign_name\}\}/g, campaign.name || '');

  if (provider === 'brevo') return await sendViaBrevo(config, { to, from_name, from_email, subject, html: personalized });
  if (provider === 'sendgrid') return await sendViaSendGrid(config, { to, from_name, from_email, subject, html: personalized });
  throw new Error('Provedor não suportado: ' + provider);
}

async function sendViaBrevo(config, { to, from_name, from_email, subject, html }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': config.api_key, 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      sender: { name: from_name, email: from_email },
      to: [{ email: to }],
      subject, htmlContent: html
    })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || 'Falha no Brevo');
  }
  return await response.json();
}

async function sendViaSendGrid(config, { to, from_name, from_email, subject, html }) {
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${config.api_key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from_email, name: from_name },
      subject, content: [{ type: 'text/html', value: html }]
    })
  });
  if (!response.ok && response.status !== 202) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.errors?.[0]?.message || 'Falha no SendGrid');
  }
  return { messageId: response.headers.get('x-message-id') };
}
