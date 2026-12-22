const App = {
  token: null,
  user: null,
  currentPage: 'dashboard'
};

const API_BASE = 'https://megga-email-market.netlify.app/.netlify/functions/api';

const api = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (App.token) headers['Authorization'] = `Bearer ${App.token}`;
  
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  
  if (!response.ok) {
    throw new Error(data.message || data.error || 'Erro na requisição');
  }
  
  return data;
};

const toast = (message, type = 'info') => {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast ${type} show`;
  setTimeout(() => el.classList.remove('show'), 3000);
};

const openModal = (title, bodyHtml, large = false) => {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal').style.display = 'flex';
  document.querySelector('.modal-content').classList.toggle('large', large);
};

const closeModal = () => { 
  document.getElementById('modal').style.display = 'none'; 
};

// LOGIN - SEM AUTO-LOGIN
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';
  
  try {
    const data = await api('https://megga-email-market.netlify.app/.netlify/functions/auth', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    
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

const formatDate = (date) => date ? new Date(date).toLocaleString('pt-BR') : '-';
const formatNumber = (n) => Number(n || 0).toLocaleString('pt-BR');

// FUNÇÕES DAS PÁGINAS
const loadDashboard = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando dashboard...</p>';
  try {
    const data = await api(`${API_BASE}/dashboard`);
    container.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h3 style="color: #666; font-size: 14px;">Emails Enviados</h3>
          <p style="font-size: 32px; font-weight: bold; color: #3498db;">${formatNumber(data.totalEmailsSent)}</p>
        </div>
        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h3 style="color: #666; font-size: 14px;">Campanhas</h3>
          <p style="font-size: 32px; font-weight: bold; color: #2ecc71;">${formatNumber(data.totalCampaigns)}</p>
        </div>
        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h3 style="color: #666; font-size: 14px;">Contatos</h3>
          <p style="font-size: 32px; font-weight: bold; color: #e74c3c;">${formatNumber(data.totalContacts)}</p>
        </div>
        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h3 style="color: #666; font-size: 14px;">Templates</h3>
          <p style="font-size: 32px; font-weight: bold; color: #f39c12;">${formatNumber(data.totalTemplates)}</p>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadCampaigns = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}/campaigns`);
    container.innerHTML = `
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2>Minhas Campanhas</h2>
        <p style="color: #666; margin: 20px 0;">Você ainda não tem campanhas.</p>
        <button onclick="toast('Em desenvolvimento', 'info')" style="padding: 12px 24px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Criar Nova Campanha
        </button>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadEditor = () => {
  document.getElementById('content').innerHTML = `
    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <h2>Criar E-mail</h2>
      <p style="color: #666;">Editor em desenvolvimento.</p>
    </div>
  `;
};

const loadTemplates = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}/templates`);
    let html = data.templates.map(t => `
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h3>${t.name}</h3>
        <p style="color: #666;">${t.description}</p>
        <button onclick="toast('Em desenvolvimento', 'info')" style="margin-top: 10px; padding: 8px 16px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Usar Template
        </button>
      </div>
    `).join('');
    container.innerHTML = `<h2>Modelos</h2><div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-top: 20px;">${html}</div>`;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadContacts = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}/contacts`);
    container.innerHTML = `
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2>Contatos</h2>
        <p style="color: #666; margin: 20px 0;">Nenhum contato importado.</p>
        <button onclick="toast('Em desenvolvimento', 'info')" style="padding: 12px 24px; background: #3498db; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Importar Contatos
        </button>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadReports = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}/reports`);
    container.innerHTML = `
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2>Relatórios</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-top: 20px;">
          <div><h3 style="color: #666; font-size: 14px;">Enviados</h3><p style="font-size: 24px; font-weight: bold;">${formatNumber(data.totalSent)}</p></div>
          <div><h3 style="color: #666; font-size: 14px;">Abertura</h3><p style="font-size: 24px; font-weight: bold;">${data.openRate}%</p></div>
          <div><h3 style="color: #666; font-size: 14px;">Cliques</h3><p style="font-size: 24px; font-weight: bold;">${data.clickRate}%</p></div>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadUploads = () => {
  document.getElementById('content').innerHTML = `
    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <h2>Biblioteca</h2>
      <p style="color: #666;">Em desenvolvimento.</p>
    </div>
  `;
};

const loadIntegrations = async () => {
  const container = document.getElementById('content');
  container.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}/integrations`);
    let html = data.integrations.map(i => `
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); display: flex; justify-content: space-between; align-items: center;">
        <div><h3>${i.name}</h3><p style="color: #666;">${i.description}</p></div>
        <button onclick="toast('Em desenvolvimento', 'info')" style="padding: 8px 16px; background: ${i.active ? '#2ecc71' : '#3498db'}; color: white; border: none; border-radius: 5px; cursor: pointer;">
          ${i.active ? 'Configurado' : 'Configurar'}
        </button>
      </div>
    `).join('');
    container.innerHTML = `<h2>Integrações</h2><div style="display: flex; flex-direction: column; gap: 15px; margin-top: 20px;">${html}</div>`;
  } catch (err) {
    container.innerHTML = `<p style="color: red;">Erro: ${err.message}</p>`;
  }
};

const loadSettings = () => {
  document.getElementById('content').innerHTML = `
    <div style="max-width: 600px;">
      <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h3>Informações da Conta</h3>
        <p><strong>Email:</strong> ${App.user?.email || 'Não informado'}</p>
        <p><strong>Plano:</strong> Gratuito</p>
      </div>
    </div>
  `;
};

// IMPORTANTE: NÃO TEM LOGIN AUTOMÁTICO AQUI!
