exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const integrations = [
      { id: 'smtp', name: 'SMTP', description: 'Envio via servidor SMTP', active: false },
      { id: 'sendgrid', name: 'SendGrid', description: 'Integração com SendGrid', active: false },
      { id: 'mailgun', name: 'Mailgun', description: 'Integração com Mailgun', active: false },
      { id: 'ses', name: 'Amazon SES', description: 'Integração com AWS SES', active: false }
    ];

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ integrations })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
