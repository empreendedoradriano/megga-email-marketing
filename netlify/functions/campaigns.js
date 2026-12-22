exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  try {
    if (event.httpMethod === 'GET') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ campaigns: [] })
      };
    }

    if (event.httpMethod === 'POST') {
      let data = {};
      try {
        data = event.body ? JSON.parse(event.body) : {};
      } catch (parseError) {
        return { statusCode: 400, headers, body: JSON.stringify({ message: 'Formato inválido' }) };
      }

      const newCampaign = {
        id: Date.now().toString(),
        name: data.name || 'Nova Campanha',
        status: 'draft',
        createdAt: new Date().toISOString(),
        ...data
      };

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ success: true, campaign: newCampaign })
      };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ message: 'Método não permitido' }) };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
