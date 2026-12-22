
module.exports = function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  // Pega o nome da tela (ex: /dashboard, /campaigns)
  let path = req.url.split('?')[0]; 
  if (!path.startsWith('/')) path = '/' + path;

  const data = {
    '/dashboard': { totalEmailsSent: 0, totalCampaigns: 0, totalContacts: 0, totalTemplates: 2, stats: { emailsSent: 0, emailsOpened: 0, emailsClicked: 0, bounceRate: 0 } },
    '/campaigns': { campaigns: [] },
    '/templates': { templates: [{ id: '1', name: 'Newsletter Padrão', description: 'Template básico', createdAt: new Date().toISOString() }] },
    '/contacts': { contacts: [] },
    '/reports': { totalSent: 0, totalOpened: 0, totalClicked: 0, openRate: 0, clickRate: 0, bounceRate: 0, campaigns: [] },
    '/integrations': { integrations: [{ id: 'smtp', name: 'SMTP', description: 'Envio via SMTP', active: false }] }
  };

  // Se a Vercel mandar um caminho estranho, retornamos o Dashboard para não dar erro
  const responseData = data[path] || data['/dashboard'];

  return res.status(200).json(responseData);
};
