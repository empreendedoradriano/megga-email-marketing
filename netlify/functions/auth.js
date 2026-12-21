// netlify/functions/auth.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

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

    if (!email || !password) {
      return { statusCode: 400, headers, body: JSON.stringify({ message: 'E-mail e senha são obrigatórios' }) };
    }

    // Usuário de teste - senha: senha123
    // Hash gerado com: bcrypt.hashSync('senha123', 10)
    const MOCK_USER = {
      id: '1',
      email: 'admin@megga.com',
      passwordHash: bcrypt.hashSync('senha123', 10) // Hash gerado dinamicamente
    };

    if (MOCK_USER.email !== email) {
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'E-mail ou senha inválidos' }) };
    }

    const isValidPassword = bcrypt.compareSync(password, MOCK_USER.passwordHash);

    if (!isValidPassword) {
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'E-mail ou senha inválidos' }) };
    }

    const JWT_SECRET = process.env.JWT_SECRET || 'segredo-super-seguro-megga-2024';
    
    const token = jwt.sign(
      { userId: MOCK_USER.id, email: MOCK_USER.email, role: 'admin' },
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
        user: { id: MOCK_USER.id, email: MOCK_USER.email }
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
