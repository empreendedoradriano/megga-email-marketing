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
    console.log('=== INÍCIO DO LOGIN ===');
    
    let data = {};
    try {
      data = event.body ? JSON.parse(event.body) : {};
    } catch (parseError) {
      console.error('Erro ao parsear body:', parseError);
      return { statusCode: 400, headers, body: JSON.stringify({ message: 'Formato de dados inválido' }) };
    }

    const { email, password } = data;
    
    console.log('Email recebido:', email);
    console.log('Senha recebida:', password);

    if (!email || !password) {
      return { statusCode: 400, headers, body: JSON.stringify({ message: 'E-mail e senha são obrigatórios' }) };
    }

    // Usuário de teste - SEM bcrypt (apenas para debug)
    const TEST_EMAIL = 'admin@megga.com';
    const TEST_PASSWORD = 'senha123';
    
    console.log('Comparando com:', TEST_EMAIL, TEST_PASSWORD);

    // Compara email em lowercase para evitar problemas
    if (email.toLowerCase().trim() !== TEST_EMAIL.toLowerCase().trim()) {
      console.log('Email não bate!');
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'E-mail ou senha inválidos' }) };
    }

    // Compara senha diretamente (sem bcrypt)
    if (password !== TEST_PASSWORD) {
      console.log('Senha não bate!');
      return { statusCode: 401, headers, body: JSON.stringify({ message: 'E-mail ou senha inválidos' }) };
    }

    console.log('Login bem-sucedido!');

    const JWT_SECRET = process.env.JWT_SECRET || 'segredo-super-seguro-megga-2024';
    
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
        user: { id: '1', email: email }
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
