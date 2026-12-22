exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const templates = [
      {
        id: '1',
        name: 'Newsletter Padrão',
        description: 'Template básico para newsletters',
        createdAt: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Promoção',
        description: 'Template para campanhas promocionais',
        createdAt: new Date().toISOString()
      }
    ];

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ templates })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
