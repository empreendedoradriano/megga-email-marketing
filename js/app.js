const App = {
  token: localStorage.getItem('megga_token'),
  user: JSON.parse(localStorage.getItem('megga_user') || 'null'),
  currentPage: 'dashboard'
};

// --- FUNÇÃO API ATUALIZADA (CORRIGE O ERRO DE SESSÃO EXPIRADA) ---
const api = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (App.token) headers['Authorization'] = `Bearer ${App.token}`;
  
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  
  // Só desloga se já tiver um token e der erro 401
  if (response.status === 401 && App.token) { 
    logout(); 
    throw new Error('Sessão expirada'); 
  }
  
  // Mostra a mensagem real de erro que vem do backend
  if (!response.ok) {
    throw new Error(data.message || data.error || 'Erro na requisição');
  }
  
  return data;
};
// -----------------------------------------------------------------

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
const closeModal = () => { document.getElementById('modal').style.display = 'none'; };

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';
  
  try {
    // URL direta da função do Netlify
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
    errorEl.textContent = err.message; // Agora vai mostrar "E-mail ou senha inválidos"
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

if (App.token && App.user) showApp();
