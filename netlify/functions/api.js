exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const path = event.path.replace('/.netlify/functions/api', '').replace('/api', '');
  
  try {
    const data = {
      '/dashboard': {
        totalEmailsSent: 0,
        totalCampaigns: 0,
        totalContacts: 0,
        totalTemplates: 2,
        recentActivity: [],
        stats: { emailsSent: 0, emailsOpened: 0, emailsClicked: 0, bounceRate: 0 }
      },
      '/campaigns': { campaigns: [] },
      '/templates': {
        templates: [
          { id: '1', name: 'Newsletter Padrão', description: 'Template básico para newsletters', createdAt: new Date().toISOString() },
          { id: '2', name: 'Promoção', description: 'Template para campanhas promocionais', createdAt: new Date().toISOString() }
        ]
      },
      '/contacts': { contacts: [] },
      '/reports': {
        totalSent: 0, totalOpened: 0, totalClicked: 0, totalBounced: 0,
        openRate: 0, clickRate: 0, bounceRate: 0, campaigns: []
      },
      '/integrations': {
        integrations: [
          { id: 'smtp', name: 'SMTP', description: 'Envio via servidor SMTP', active: false },
          { id: 'sendgrid', name: 'SendGrid', description: 'Integração com SendGrid', active: false },
          { id: 'mailgun', name: 'Mailgun', description: 'Integração com Mailgun', active: false },
          { id: 'ses', name: 'Amazon SES', description: 'Integração com AWS SES', active: false }
        ]
      }
    };

    if (data[path]) {
      return { statusCode: 200, headers, body: JSON.stringify(data[path]) };
    }

    return { statusCode: 404, headers, body: JSON.stringify({ message: 'Rota não encontrada: ' + path }) };

  } catch (error) {
    console.error('ERRO NA API:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ message: 'Erro interno', details: error.message }) };
  }
};
