const jwt = require('jsonwebtoken');

module.exports = function handler(req, res) {
  // Permite que o site acesse esta função
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ message: 'Método não permitido' });

  try {
    const { email, password } = req.body;
    // Aceita qualquer email e senha para você testar
    if (!email || !password) return res.status(400).json({ message: 'Preencha email e senha' });

    const JWT_SECRET = 'segredo-super-seguro-megga-2024';
    const token = jwt.sign({ userId: '1', email: email, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(200).json({
      success: true,
      token,
      user: { id: '1', email: email, name: email.split('@')[0] }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erro interno', details: error.message });
  }
};
