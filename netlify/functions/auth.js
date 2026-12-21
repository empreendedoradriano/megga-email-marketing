// netlify/functions/auth.js
const jwt = require('jsonwebtoken');

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ message: 'Método não permitido' }) };
  }

  try {
    let data = {};
    try {
      data = event.body ? JSON.parse(event.body) : {};
    } catch (parseError) {
      return { statusCode: 400, headers, body: JSON.stringify({ message: 'Formato de dados inválido' }) };
    }

    const { email, password } = data;

    // ACEITA QUALQUER EMAIL E SENHA (apenas para teste)
    if (!email || !password) {
      return { statusCode: 400, headers, body: JSON.stringify({ message: 'Preencha email e senha' }) };
    }

    console.log('Login recebido:', email, password);

    const JWT_SECRET = 'segredo-super-seguro-megga-2024';
    
    const token = jwt.sign(
      { userId: '1', email: email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Login realizado com sucesso',
        token,
        user: { id: '1', email: email, name: email.split('@')[0] }
      })
    };

  } catch (error) {
    console.error('ERRO NO LOGIN:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno no servidor', details: error.message })
    };
  }
};
