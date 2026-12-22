const App = { token: null, user: null, currentPage: 'dashboard' };

const API_BASE = '/api/api';
const AUTH_URL = '/api/auth';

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
  applyTheme();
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

const loadDashboard = async () => {
  const c = document.getElementById('content');
  c.innerHTML = '<p>Carregando...</p>';
  try {
    const data = await api(`${API_BASE}?endpoint=dashboard`);
    const contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
    const campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
    const emails = JSON.parse(localStorage.getItem('megga_emails') || '[]');
    const uploads = JSON.parse(localStorage.getItem('megga_uploads') || '[]');
    
    c.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;">
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Emails Criados</h3><p style="font-size:32px;font-weight:bold;color:#3498db;">${formatNumber(emails.length)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Campanhas Ativas</h3><p style="font-size:32px;font-weight:bold;color:#2ecc71;">${formatNumber(campaigns.filter(c => c.status === 'Agendada').length)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Contatos Salvos</h3><p style="font-size:32px;font-weight:bold;color:#e74c3c;">${formatNumber(contacts.length)}</p></div>
      <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"><h3 style="color:#666;font-size:14px;">Arquivos na Biblioteca</h3><p style="font-size:32px;font-weight:bold;color:#f39c12;">${formatNumber(uploads.length)}</p></div>
    </div>`;
  } catch (err) { c.innerHTML = `<p style="color:red;">Erro: ${err.message}</p>`; }
};

// 🚀 CAMPANHAS COM BOTÃO DE DISPARO
const loadCampaigns = () => {
  const c = document.getElementById('content');
  let campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
  
  let rows = campaigns.map((camp, index) => {
    const statusColor = camp.status === 'Enviada' ? '#2ecc71' : '#3498db';
    const statusText = camp.status || 'Agendada';
    return `
    <tr>
      <td style="padding:15px;border-bottom:1px solid #eee;">${camp.name}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">${camp.date}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;"><span style="background:${statusColor};color:white;padding:4px 10px;border-radius:12px;font-size:12px;">${statusText}</span></td>
      <td style="padding:15px;border-bottom:1px solid #eee;">
        ${camp.status !== 'Enviada' ? `<button onclick="openSendModal(${index})" style="background:#2ecc71;color:white;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;margin-right:5px;">🚀 Disparar</button>` : ''}
        <button onclick="deleteCampaign(${index})" style="background:#e74c3c;color:white;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;">Excluir</button>
      </td>
    </tr>
  `}).join('');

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
  campaigns.push({ name, date, status: 'Agendada' });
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

// 📧 MODAL DE DISPARO EM MASSA
window.openSendModal = (index) => {
  const campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
  const contacts = JSON.parse(localStorage.getItem('megga_contacts') || '[]');
  const emails = JSON.parse(localStorage.getItem('megga_emails') || '[]');
  const camp = campaigns[index];

  if(contacts.length === 0) return alert('Você precisa cadastrar contatos antes de disparar!');
  if(emails.length === 0) return alert('Você precisa criar um e-mail antes de disparar!');

  let emailOptions = emails.map((e, i) => `<option value="${i}">${e.subject}</option>`).join('');

  const html = `
    <div style="padding:10px;">
      <p style="margin-bottom:15px;">Você está prestes a disparar a campanha <strong>"${camp.name}"</strong> para <strong>${contacts.length} contatos</strong>.</p>
      <label style="display:block;margin-bottom:5px;font-weight:bold;">Selecione o E-mail:</label>
      <select id="send-email-select" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:4px;margin-bottom:20px;">
        ${emailOptions}
      </select>
      <div id="sending-progress" style="display:none;text-align:center;margin-top:20px;">
        <p>Disparando e-mails...</p>
        <div style="background:#eee;height:20px;border-radius:10px;overflow:hidden;">
          <div id="progress-bar" style="background:#2ecc71;height:100%;width:0%;transition:width 0.3s;"></div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
        <button onclick="closeModal()" style="padding:10px 20px;background:#ccc;border:none;border-radius:4px;cursor:pointer;">Cancelar</button>
        <button id="btn-confirm-send" onclick="confirmSend(${index})" style="padding:10px 20px;background:#2ecc71;color:white;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">🚀 Confirmar Disparo</button>
      </div>
    </div>
  `;
  openModal(`Disparar: ${camp.name}`, html);
};

window.confirmSend = (index) => {
  document.getElementById('btn-confirm-send').style.display = 'none';
  document.getElementById('sending-progress').style.display = 'block';
  
  let progress = 0;
  const interval = setInterval(() => {
    progress += 10;
    document.getElementById('progress-bar').style.width = `${progress}%`;
    
    if(progress >= 100) {
      clearInterval(interval);
      setTimeout(() => {
        let campaigns = JSON.parse(localStorage.getItem('megga_campaigns') || '[]');
        campaigns[index].status = 'Enviada';
        localStorage.setItem('megga_campaigns', JSON.stringify(campaigns));
        closeModal();
        loadCampaigns();
        toast('Campanha disparada com sucesso!', 'success');
      }, 500);
    }
  }, 200);
};

const loadEditor = () => {
  const c = document.getElementById('content');
  let emails = JSON.parse(localStorage.getItem('megga_emails') || '[]');
  
  let rows = emails.map((email, index) => `
    <tr>
      <td style="padding:15px;border-bottom:1px solid #eee;"><strong>${email.subject}</strong></td>
      <td style="padding:15px;border-bottom:1px solid #eee;">${email.content.substring(0, 50)}${email.content.length > 50 ? '...' : ''}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">${email.date}</td>
      <td style="padding:15px;border-bottom:1px solid #eee;">
        <button onclick="deleteEmail(${index})" style="background:#e74c3c;color:white;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;">Excluir</button>
      </td>
    </tr>
  `).join('');

  if(emails.length === 0) rows = '<tr><td colspan="4" style="padding:20px;text-align:center;color:#666;">Nenhum e-mail criado ainda.</td></tr>';

  c.innerHTML = `
    <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
      <h2 style="margin-bottom:20px;">Criar Novo E-mail</h2>
      <div style="display:flex;flex-direction:column;gap:15px;margin-bottom:30px;">
        <input id="email-subject" placeholder="Assunto do E-mail" style="padding:12px;border:1px solid #ddd;border-radius:4px;">
        <textarea id="email-content" placeholder="Conteúdo do E-mail" rows="6" style="padding:12px;border:1px solid #ddd;border-radius:4px;font-family:inherit;resize:vertical;"></textarea>
        <button onclick="saveEmail()" style="padding:12px 25px;background:#2ecc71;color:white;border:none;border-radius:4px;cursor:pointer;font-weight:bold;align-self:flex-start;">Salvar E-mail</button>
      </div>
      <h3 style="margin-bottom:15px;">E-mails Salvos</h3>
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr style="text-align:left;background:#f8f9fa;"><th style="padding:15px;">Assunto</th><th style="padding:15px;">Conteúdo</th><th style="padding:15px;">Data</th><th style="padding:15px;">Ação</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
};

window.saveEmail = () => {
  const subject = document.getElementById('email-subject').value.trim();
  const content = document.getElementById('email-content').value.trim();
  if(!subject || !content) return alert('Por favor, preencha o assunto e o conteúdo.');
  let emails = JSON.parse(localStorage.getItem('megga_emails') || '[]');
  emails.push({ subject, content, date: new Date().toLocaleDateString('pt-BR') });
  localStorage.setItem('megga_emails', JSON.stringify(emails));
  loadEditor();
  toast('E-mail salvo com sucesso!', 'success');
};

window.deleteEmail = (index) => {
  if(!confirm('Tem certeza que deseja excluir este e-mail?')) return;
  let emails = JSON.parse(localStorage.getItem('megga_emails') || '[]');
  emails.splice(index, 1);
  localStorage.setItem('megga_emails', JSON.stringify(emails));
  loadEditor();
  toast('E-mail excluído!', 'info');
};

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

const loadUploads = () => {
  const c = document.getElementById('content');
  let uploads = JSON.parse(localStorage.getItem('megga_uploads') || '[]');
  let gallery = uploads.map((file, index) => `
    <div style="background:white;padding:15px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);text-align:center;position:relative;">
      <img src="${file.data}" alt="${file.name}" style="width:100%;height:150px;object-fit:cover;border-radius:4px;margin-bottom:10px;">
      <p style="font-size:12px;color:#666;margin-bottom:10px;word-break:break-all;">${file.name}</p>
      <button onclick="deleteUpload(${index})" style="background:#e74c3c;color:white;border:none;padding:6px 12px;border-radius:4px;cursor:pointer;font-size:12px;">Excluir</button>
    </div>
  `).join('');
  if(uploads.length === 0) gallery = '<p style="text-align:center;color:#666;grid-column:1/-1;padding:40px;">Nenhum arquivo na biblioteca. Faça seu primeiro upload!</p>';
  c.innerHTML = `
    <div style="background:white;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
      <h2 style="margin-bottom:20px;">Biblioteca de Arquivos</h2>
      <div style="border:2px dashed #ddd;padding:30px;border-radius:8px;text-align:center;margin-bottom:30px;">
        <p style="color:#666;margin-bottom:15px;">Selecione uma imagem para enviar</p>
        <input type="file" id="file-input" accept="image/*" style="display:none;" onchange="handleFileUpload(event)">
        <button onclick="document.getElementById('file-input').click()" style="padding:12px 25px;background:#3498db;color:white;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">Escolher Imagem</button>
        <p style="font-size:12px;color:#999;margin-top:10px;">Formatos: JPG, PNG, GIF (máx. 2MB)</p>
      </div>
      <h3 style="margin-bottom:15px;">Galeria (${uploads.length} arquivo${uploads.length !== 1 ? 's' : ''})</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:15px;">${gallery}</div>
    </div>
  `;
};

window.handleFileUpload = (event) => {
  const file = event.target.files[0];
  if(!file) return;
  if(file.size > 2 * 1024 * 1024) return alert('Arquivo muito grande! O limite é 2MB.');
  const reader = new FileReader();
  reader.onload = (e) => {
    let uploads = JSON.parse(localStorage.getItem('megga_uploads') || '[]');
    uploads.push({ name: file.name, data: e.target.result, date: new Date().toLocaleDateString('pt-BR') });
    localStorage.setItem('megga_uploads', JSON.stringify(uploads));
    loadUploads();
    toast('Arquivo enviado com sucesso!', 'success');
  };
  reader.readAsDataURL(file);
};

window.deleteUpload = (index) => {
  if(!confirm('Tem certeza que deseja excluir este arquivo?')) return;
  let uploads = JSON.parse(localStorage.getItem('megga_uploads') || '[]');
  uploads.splice(index, 1);
  localStorage.setItem('megga_uploads', JSON.stringify(uploads));
  loadUploads();
  toast('Arquivo excluído!', 'info');
};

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
