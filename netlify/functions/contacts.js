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
        body: JSON.stringify({ contacts: [] })
      };
    }

    if (event.httpMethod === 'POST') {
      let data = {};
      try {
        data = event.body ? JSON.parse(event.body) : {};
      } catch (parseError) {
        return { statusCode: 400, headers, body: JSON.stringify({ message: 'Formato inválido' }) };
      }

      const newContact = {
        id: Date.now().toString(),
        email: data.email,
        name: data.name || '',
        createdAt: new Date().toISOString(),
        ...data
      };

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ success: true, contact: newContact })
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
