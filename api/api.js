module.exports = function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  // Pega o nome da tela (ex: dashboard, campaigns)
  const urlParts = req.url.split('/');
  const path = '/' + urlParts[urlParts.length - 1];

  const data = {
    '/dashboard': { totalEmailsSent: 0, totalCampaigns: 0, totalContacts: 0, totalTemplates: 2, stats: { emailsSent: 0, emailsOpened: 0, emailsClicked: 0, bounceRate: 0 } },
    '/campaigns': { campaigns: [] },
    '/templates': { templates: [{ id: '1', name: 'Newsletter Padrão', description: 'Template básico', createdAt: new Date().toISOString() }] },
    '/contacts': { contacts: [] },
    '/reports': { totalSent: 0, totalOpened: 0, totalClicked: 0, openRate: 0, clickRate: 0, bounceRate: 0, campaigns: [] },
    '/integrations': { integrations: [{ id: 'smtp', name: 'SMTP', description: 'Envio via SMTP', active: false }] }
  };

  if (data[path]) return res.status(200).json(data[path]);
  return res.status(404).json({ message: 'Rota não encontrada' });
};
