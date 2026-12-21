
// netlify/functions/auth.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// SIMULAÇÃO DE BANCO DE DADOS (Substitua isso pela sua busca real no banco ou Netlify Blobs depois)
// A senha "senha123" seria armazenada assim no banco: await bcrypt.hash('senha123', 10)
const MOCK_USER = {
  id: '1',
  email: 'admin@megga.com',
  // Hash real de "senha123" gerado pelo bcrypt
  passwordHash: '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGfaE7lW' 
};

exports.handler = async (event, context) => {
  // 1. Configuração de CORS (permite o frontend chamar o backend)
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Responde à requisição de pré-voo (OPTIONS) do navegador
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  // Garante que só aceita POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ message: 'Método não permitido' }) };
  }

  try {
    // 2. Lê os dados enviados pelo frontend
    const data = event.body ? JSON.parse(event.body) : {};
    const { email, password } = data;

    if (!email || !password) {
      return { 
        statusCode: 400, 
        headers, 
        body: JSON.stringify({ success: false, message: 'E-mail e senha são obrigatórios.' }) 
      };
    }

    // 3. Busca o usuário (aqui usamos o MOCK, mas você pode adaptar para buscar no seu banco)
    // const user = await buscarUsuarioNoBanco(email);
    const user = MOCK_USER; 

    if (!user || user.email !== email) {
      return { 
        statusCode: 401, 
        headers, 
        body: JSON.stringify({ success: false, message: 'E-mail ou senha inválidos.' }) 
      };
    }

    // 4. Verifica a senha com bcryptjs
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return { 
        statusCode: 401, 
        headers, 
        body: JSON.stringify({ success: false, message: 'E-mail ou senha inválidos.' }) 
      };
    }

    // 5. Gera o Token JWT
    // Em produção, use process.env.JWT_SECRET (configurado no painel do Netlify)
    const JWT_SECRET = process.env.JWT_SECRET || 'segredo-super-seguro-megga-2024';
    
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '7d' } // Token válido por 7 dias
    );

    // 6. Sucesso!
    return {
      statusCode: 200,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        message: 'Login realizado com sucesso!',
        token,
        user: { id: user.id, email: user.email }
      })
    };

  } catch (error) {
    // Este bloco é o que IMPEDI o erro 502 silencioso. Ele captura o erro e retorna 500 com detalhes.
    console.error('Erro no login:', error);
    return {
      statusCode: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: false, 
        message: 'Erro interno no servidor', 
        details: error.message 
      })
    };
  }
};
