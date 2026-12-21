import { getStore } from '@netlify/blobs';

const store = getStore('megga_db');

async function getCollection(name) {
  const data = await store.get(name, { type: 'json' });
  return data || [];
}

async function setCollection(name, data) {
  await store.setJSON(name, data);
}

async function getOne(name, id) {
  const data = await getCollection(name);
  return data.find(item => String(item.id) === String(id));
}

async function insert(name, item) {
  const data = await getCollection(name);
  const id = data.length > 0 ? Math.max(...data.map(i => i.id)) + 1 : 1;
  const newItem = { ...item, id, created_at: new Date().toISOString() };
  data.push(newItem);
  await setCollection(name, data);
  return newItem;
}

async function update(name, id, updates) {
  const data = await getCollection(name);
  const idx = data.findIndex(i => String(i.id) === String(id));
  if (idx === -1) return null;
  data[idx] = { ...data[idx], ...updates, updated_at: new Date().toISOString() };
  await setCollection(name, data);
  return data[idx];
}

async function remove(name, id) {
  const data = await getCollection(name);
  const filtered = data.filter(i => String(i.id) !== String(id));
  await setCollection(name, filtered);
  return filtered.length < data.length;
}

async function initDefaults() {
  const users = await getCollection('users');
  if (users.length === 0) {
    const bcrypt = await import('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    await insert('users', {
      email: 'admin@megga.com',
      password: hash,
      name: 'Administrador',
      role: 'admin'
    });
  }
  
  const templates = await getCollection('templates');
  if (templates.length === 0) {
    const defaultTemplates = [
      { name: 'Promoção Black Friday', category: 'promocoes', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#f4f4f4;"><div style="max-width:600px;margin:0 auto;background:#fff;"><div style="background:linear-gradient(135deg,#000,#1a1a2e);color:#fff;padding:40px;text-align:center;"><h1 style="margin:0;font-size:36px;">BLACK FRIDAY</h1><p style="font-size:18px;margin-top:10px;">Ofertas imperdíveis!</p></div><div style="padding:30px;text-align:center;"><h2 style="color:#0066ff;">ATÉ 70% OFF</h2><p>Aproveite nossas melhores ofertas!</p><a href="#" style="display:inline-block;background:#0066ff;color:#fff;padding:15px 40px;text-decoration:none;border-radius:5px;font-weight:bold;margin-top:20px;">COMPRAR AGORA</a></div><div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' },
      { name: 'Lançamento de Produto', category: 'lancamentos', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#fff;"><div style="max-width:600px;margin:0 auto;"><div style="padding:40px;text-align:center;"><h1 style="color:#000;">NOVIDADE!</h1><p style="color:#666;">Apresentamos nosso novo produto</p><div style="background:#f4f4f4;padding:40px;margin:30px 0;border-radius:10px;"><h2 style="color:#0066ff;">Produto Exclusivo</h2></div><a href="#" style="display:inline-block;background:#000;color:#fff;padding:15px 40px;text-decoration:none;border-radius:5px;">SAIBA MAIS</a></div><div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' },
      { name: 'Divulgação de Serviço', category: 'servicos', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#f4f4f4;"><div style="max-width:600px;margin:0 auto;background:#fff;"><div style="background:#0066ff;color:#fff;padding:40px;"><h1 style="margin:0;">Nossos Serviços</h1></div><div style="padding:30px;"><h2>O que oferecemos</h2><ul style="line-height:2;"><li>✅ Serviço Premium</li><li>✅ Suporte 24/7</li><li>✅ Garantia de qualidade</li></ul><a href="#" style="display:inline-block;background:#0066ff;color:#fff;padding:12px 30px;text-decoration:none;border-radius:5px;margin-top:20px;">CONTRATAR</a></div><div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' },
      { name: 'Marketing Digital', category: 'marketing', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#000;color:#fff;"><div style="max-width:600px;margin:0 auto;"><div style="padding:40px;text-align:center;"><h1 style="font-size:42px;background:linear-gradient(90deg,#0066ff,#00ccff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">MARKETING DIGITAL</h1><p style="color:#ccc;">Transforme seu negócio online</p><a href="#" style="display:inline-block;background:linear-gradient(90deg,#0066ff,#00ccff);color:#fff;padding:15px 40px;text-decoration:none;border-radius:50px;font-weight:bold;">COMEÇAR AGORA</a></div><div style="padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' },
      { name: 'Mensagem Comercial', category: 'comercial', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#fff;"><div style="max-width:600px;margin:0 auto;border:1px solid #eee;"><div style="background:#fff;padding:30px;border-bottom:3px solid #0066ff;"><h1 style="color:#000;margin:0;">MEGGA</h1></div><div style="padding:40px;"><h2 style="color:#0066ff;">Olá, {{name}}!</h2><p>Temos uma mensagem especial para você.</p><a href="#" style="display:inline-block;background:#0066ff;color:#fff;padding:12px 30px;text-decoration:none;border-radius:5px;margin-top:20px;">FALAR CONOSCO</a></div><div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' },
      { name: 'Divulgação de Loja', category: 'lojas', html_content: '<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial;background:#f4f4f4;"><div style="max-width:600px;margin:0 auto;background:#fff;"><div style="background:#000;color:#fff;padding:40px;text-align:center;"><h1 style="margin:0;">NOSSA LOJA</h1></div><div style="padding:30px;"><h2>Produtos em destaque</h2><div style="background:#f4f4f4;padding:20px;border-radius:8px;margin-top:20px;"><h3>Produto 1</h3><p style="color:#0066ff;font-size:20px;font-weight:bold;">R$ 99,90</p></div><a href="#" style="display:block;text-align:center;background:#000;color:#fff;padding:15px;text-decoration:none;border-radius:5px;margin-top:20px;">VISITAR LOJA</a></div><div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>' }
    ];
    for (const t of defaultTemplates) await insert('templates', t);
  }
  
  const groups = await getCollection('groups');
  if (groups.length === 0) {
    await insert('groups', { name: 'Geral', description: 'Grupo padrão' });
  }
}

export { getCollection, setCollection, getOne, insert, update, remove, initDefaults };
