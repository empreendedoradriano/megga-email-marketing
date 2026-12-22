const App = { token: null, user: null, currentPage: 'dashboard' };

const API_BASE = '/api/api';
const AUTH_URL = '/api/auth';

// Melhorar o Visual (Cores do Menu e Topo)
const applyTheme = () => {
  const style = document.createElement('style');
  style.innerHTML = `
    .sidebar { background: #1e1e2d !important; }
    .nav-item { color: #a2a3b7 !important; }
    .nav-item:hover, .nav-item.active { color: #ffffff !important; background: rgba(255,255,255,0.05) !important; }
    .topbar { box-shadow: 0 2px 10px rgba(0,0,0,0.05) !important; }
    button { transition: all 0.2s; }
    button:hover { opacity: 0.9; transform: translateY(-1px); }
  `;
  document.head.appendChild(style);
};

const api = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (App.token) headers['Authorization'] = `Bearer ${App.token}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || 'Erro na requisição');
  return data;
};

const toast = (message, type = 'info') => {
  const el = document.getElementById('toast');
  if(el) { el.textContent = message; el.className = `toast ${type} show`; setTimeout(() => el.className = 'toast', 3000); }
};

const openModal = (title, bodyHtml) => {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal').style.display = 'flex';
};

const closeModal = () => { document.getElementById('modal').style.display = 'none'; };

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';
  try {
    const data = await api(AUTH_URL, { method: 'POST', body: JSON.stringify({ email, password }) });
    App.token = data.token;
    App.user = data.user;
    localStorage.setItem('megga_token', data.token);
    localStorage.setItem('megga_user', JSON.stringify(data.user));
    showApp();
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

const logout = () => {
  localStorage.removeItem('megga_token');
  localStorage.removeItem('megga_user');
  location.reload();
};

const showApp = () => {
  applyTheme(); // Aplica o visual novo
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  document.getElementById('user-name').textContent = App.user?.name || App.user?.email || 'Usuário';
  navigate('dashboard');
};

const navigate = (page) => {
  App.currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  const titles = {
    dashboard: 'Dashboard', campaigns: 'Campanhas', editor: 'Criar E-mail',
    templates: 'Modelos Prontos', contacts: 'Contatos', reports: 'Relatórios',
    uploads: 'Biblioteca de Arquivos', integrations: 'Integrações', settings: 'Configurações'
  };
  document.getElementById('page-title').textContent = titles[page] || page;
  const loaders = {
    dashboard: loadDashboard, campaigns: loadCampaigns, editor: loadEditor,
    templates: loadTemplates, contacts: loadContacts, reports: loadReports,
    uploads: loadUploads, integrations: loadIntegrations, settings: loadSettings
  };
  if (loaders[page]) loaders[page]();
  if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
};

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', (e) => { e.preventDefault(); navigate(el.dataset.page); });
});
document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.getElementById('logout-btn').addEventListener('click', logout);
document.querySelector('.modal-close').addEventListener('click', closeModal);
document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

const formatNumber = (n) => Number(n || 0).toLocaleString('pt-BR');

// 1. DASHBOARD REAL (Conta os contatos de verdade)
const loadDashboard = async () => {
  const c = document.getElementById('content');
  c.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}?endpoint=dashboard`);
    const contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
    const realContacts = contacts.length;
    
    c.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;">
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Emails Enviados</h3><p style="font-size:32px;font-weight:bold;color:#3498db;">${formatNumber(data.totalEmailsSent)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Campanhas Ativas</h3><p style="font-size:32px;font-weight:bold;color:#2ecc71;">${formatNumber(data.totalCampaigns)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Contatos Salvos</h3><p style="font-size:32px;font-weight:bold;color:#e74c3c;">${formatNumber(realContacts)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Templates</h3><p style="font-size:32px;font-weight:bold;color:#f39c12;">${formatNumber(data.totalTemplates)}</p></div>
    </div>`;
  } catch (err) { c.innerHTML = `<p style="color:red;">Erro: ${err.message}</p>`; }
};

// 2. CAMPANHAS FUNCIONANDO
const loadCampaigns = () => {
  const c = document.getElementById('content');
  let campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
  
  let rows = campaigns.map((camp, index) => `
    <tr>
      <td style="padding:15px;border-bottom:1px solid #eee;">${camp.name}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">${camp.date}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;"><span style="background:#e0f2fe;color:#0369a1;padding:4px 10px;border-radius:12px;font-size:12px;">Agendada</span></td>
      <td style="padding:15px;border-bottom:1px solid #eee;">
        <button onclick="deleteCampaign(${index})" style="background:#e74c3c;color:white;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;">Excluir</button>
      </td>
    </tr>
  `).join('');

  if(campaigns.length === 0) rows = '<tr><td colspan="4" style="padding:20px;text-align:center;color:#666;">Nenhuma campanha criada ainda.</td></tr>';

  c.innerHTML = `
    <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
      <h2 style="margin-bottom:20px;">Gerenciar Campanhas</h2>
      <div style="display:flex;gap:10px;margin-bottom:30px;flex-wrap:wrap;">
        <input id="camp-name" placeholder="Nome da Campanha" style="padding:12px;border:1px solid #ddd;border-radius:4px;flex:1;min-width:200px;">
        <input id="camp-date" type="date" style="padding:12px;border:1px solid #ddd;border-radius:4px;flex:1;min-width:200px;">
        <button onclick="addCampaign()" style="padding:12px 25px;background:#2ecc71;color:white;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">Criar Campanha</button>
      </div>
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr style="text-align:left;background:#f8f9fa;"><th style="padding:15px;">Nome</th><th style="padding:15px;">Data</th><th style="padding:15px;">Status</th><th style="padding:15px;">Ação</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
};

window.addCampaign = () => {
  const name = document.getElementById('camp-name').value.trim();
  const date = document.getElementById('camp-date').value;
  if(!name || !date) return alert('Por favor, preencha o nome e a data.');
  
  let campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
  campaigns.push({ name, date });
  localStorage.setItem('megga_campaigns', JSON.stringify(campaigns));
  loadCampaigns();
};

window.deleteCampaign = (index) => {
  if(!confirm('Tem certeza que deseja excluir esta campanha?')) return;
  let campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
  campaigns.splice(index, 1);
  localStorage.setItem('megga_campaigns', JSON.stringify(campaigns));
  loadCampaigns();
};

const loadEditor = () => { document.getElementById('content').innerHTML = `<div style="background:white;padding:20px;border-radius:8px;"><h2>Criar E-mail</h2><p style="color:#666;">Editor em desenvolvimento.</p></div>`; };

const loadTemplates = async () => {
  const c = document.getElementById('content');
  c.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}?endpoint=templates`);
    const html = data.templates.map(t => `<div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3>${t.name}</h3><p style="color:#666;">${t.description}</p><button onclick="toast('Em desenvolvimento','info')" style="margin-top:10px;padding:8px 16px;background:#3498db;color:white;border:none;border-radius:5px;cursor:pointer;">Usar Template</button></div>`).join('');
    c.innerHTML = `<h2>Modelos</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin-top:20px;">${html}</div>`;
  } catch (err) { c.innerHTML = `<p style="color:red;">Erro: ${err.message}</p>`; }
};

const loadContacts = () => {
  const c = document.getElementById('content');
  let contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
  
  let rows = contacts.map((contact, index) => `
    <tr>
      <td style="padding:15px;border-bottom:1px solid #eee;">${contact.name}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">${contact.email}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">
        <button onclick="deleteContact(${index})" style="background:#e74c3c;color:white;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;">Excluir</button>
      </td>
    </tr>
  `).join('');

  if(contacts.length === 0) rows = '<tr><td colspan="3" style="padding:20px;text-align:center;color:#666;">Nenhum contato adicionado ainda.</td></tr>';

  c.innerHTML = `
    <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
      <h2 style="margin-bottom:20px;">Gerenciar Contatos</h2>
      <div style="display:flex;gap:10px;margin-bottom:30px;flex-wrap:wrap;">
        <input id="contact-name" placeholder="Nome do contato" style="padding:12px;border:1px solid #ddd;border-radius:4px;flex:1;min-width:200px;">
        <input id="contact-email" placeholder="E-mail" style="padding:12px;border:1px solid #ddd;border-radius:4px;flex:1;min-width:200px;">
        <button onclick="addContact()" style="padding:12px 25px;background:#2ecc71;color:white;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">Adicionar Contato</button>
      </div>
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr style="text-align:left;background:#f8f9fa;"><th style="padding:15px;">Nome</th><th style="padding:15px;">E-mail</th><th style="padding:15px;">Ação</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
};

window.addContact = () => {
  const name = document.getElementById('contact-name').value.trim();
  const email = document.getElementById('contact-email').value.trim();
  if(!name || !email) return alert('Por favor, preencha o nome e o e-mail.');
  
  let contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
  contacts.push({ name, email });
  localStorage.setItem('megga_contacts', JSON.stringify(contacts));
  loadContacts();
};

window.deleteContact = (index) => {
  if(!confirm('Tem certeza que deseja excluir este contato?')) return;
  let contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
  contacts.splice(index, 1);
  localStorage.setItem('megga_contacts', JSON.stringify(contacts));
  loadContacts();
};

const loadReports = async () => {
  const c = document.getElementById('content');
  c.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}?endpoint=reports`);
    c.innerHTML = `<div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
      <h2>Relatórios</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin-top:20px;">
        <div><h3 style="color:#666;font-size:14px;">Enviados</h3><p style="font-size:24px;font-weight:bold;">${formatNumber(data.totalSent)}</p></div>
        <div><h3 style="color:#666;font-size:14px;">Abertura</h3><p style="font-size:24px;font-weight:bold;">${data.openRate}%</p></div>
        <div><h3 style="color:#666;font-size:14px;">Cliques</h3><p style="font-size:24px;font-weight:bold;">${data.clickRate}%</p></div>
      </div></div>`;
  } catch (err) { c.innerHTML = `<p style="color:red;">Erro: ${err.message}</p>`; }
};

const loadUploads = () => { document.getElementById('content').innerHTML = `<div style="background:white;padding:20px;border-radius:8px;"><h2>Biblioteca</h2><p style="color:#666;">Em desenvolvimento.</p></div>`; };

const loadIntegrations = async () => {
  const c = document.getElementById('content');
  c.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}?endpoint=integrations`);
    const html = data.integrations.map(i => `<div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);display:flex;justify-content:space-between;align-items:center;">
      <div><h3>${i.name}</h3><p style="color:#666;">${i.description}</p></div>
      <button onclick="toast('Em desenvolvimento','info')" style="padding:8px 16px;background:${i.active ? '#2ecc71' : '#3498db'};color:white;border:none;border-radius:5px;cursor:pointer;">${i.active ? 'Configurado' : 'Configurar'}</button>
    </div>`).join('');
    c.innerHTML = `<h2>Integrações</h2><div style="display:flex;flex-direction:column;gap:15px;margin-top:20px;">${html}</div>`;
  } catch (err) { c.innerHTML = `<p style="color:red;">Erro: ${err.message}</p>`; }
};

const loadSettings = () => {
  document.getElementById('content').innerHTML = `<div style="max-width:600px;"><div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
    <h3>Informações da Conta</h3><p><strong>Email:</strong> ${App.user?.email || 'Não informado'}</p><p><strong>Plano:</strong> Gratuito</p>
  </div></div>`;
};
