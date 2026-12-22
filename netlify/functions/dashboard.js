const jwt = require('jsonwebtoken');

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json'
  };

  try {
    const authHeader = event.headers.authorization || event.headers.Authorization;
    if (!authHeader) {
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'Token não fornecido' }) };
    }

    const token = authHeader.split(' ')[1];
    const JWT_SECRET = 'segredo-super-seguro-megga-2024';
    
    try {
      jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'Token inválido' }) };
    }

    const dashboardData = {
      totalEmailsSent: 0,
      totalCampaigns: 0,
      totalContacts: 0,
      totalTemplates: 2,
      recentActivity: [],
      stats: {
        emailsSent: 0,
        emailsOpened: 0,
        emailsClicked: 0,
        bounceRate: 0
      }
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(dashboardData)
    };

  } catch (error) {
    console.error('ERRO NO DASHBOARD:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
