async function loadIntegrations() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const integrations = await api('/api/integrations');
    const active = integrations.find(i => i.is_active);
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-plug"></i> Integrações de Envio</h3>
          ${active ? `<span class="badge badge-success">Ativo: ${active.provider.toUpperCase()}</span>` : '<span class="badge badge-warning">Nenhuma ativa</span>'}
        </div>
        <div style="padding:15px;background:#fff3e0;border-radius:8px;border-left:4px solid var(--warning);margin-bottom:20px;">
          <strong>⚠️ Importante:</strong> Você precisa configurar um serviço de envio (Brevo, SendGrid ou SES) para enviar e-mails de verdade. Sem isso, o sistema não consegue disparar campanhas.
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
          ${renderCard('brevo', 'Brevo (Recomendado)', 'fas fa-envelope', active)}
          ${renderCard('sendgrid', 'SendGrid', 'fas fa-paper-plane', active)}
          ${renderCard('ses', 'Amazon SES', 'fab fa-aws', active)}
        </div>
      </div>
    `;
  } catch (err) {
    content.innerHTML = `<div class="card" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}

function renderCard(provider, name, icon, active) {
  const isActive = active?.provider === provider;
  return `
    <div class="card" style="border:2px solid ${isActive ? 'var(--success)' : 'var(--gray-light)'};">
      <div style="display:flex;align-items:center;gap:15px;margin-bottom:15px;">
        <div style="width:50px;height:50px;background:var(--primary);color:#fff;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px;">
          <i class="${icon}"></i>
        </div>
        <div style="flex:1;">
          <h4>${name}</h4>
          ${isActive ? '<span class="badge badge-success">ATIVO</span>' : ''}
        </div>
      </div>
      <button class="btn btn-primary btn-full" onclick="configureIntegration('${provider}')">
        <i class="fas fa-cog"></i> Configurar
      </button>
    </div>
  `;
}

function configureIntegration(provider) {
  const forms = {
    brevo: `
      <div style="padding:15px;background:#e3f2fd;border-radius:8px;margin-bottom:15px;">
        <strong>📖 Como obter a API Key do Brevo:</strong>
        <ol style="margin-top:10px;padding-left:20px;color:var(--gray);font-size:13px;">
          <li>Acesse <a href="https://app.brevo.com" target="_blank">app.brevo.com</a></li>
          <li>Clique no seu nome (canto superior esquerdo)</li>
          <li>Vá em "SMTP & API" → "API Keys"</li>
          <li>Clique em "Generate a new API key"</li>
          <li>Copie a chave e cole abaixo</li>
        </ol>
      </div>
      <div class="form-group"><label>API Key</label><input type="text" name="api_key" placeholder="xkeysib-..." required></div>
    `,
    sendgrid: `
      <div style="padding:15px;background:#e3f2fd;border-radius:8px;margin-bottom:15px;">
        <strong>📖 Como obter a API Key do SendGrid:</strong>
        <ol style="margin-top:10px;padding-left:20px;color:var(--gray);font-size:13px;">
          <li>Acesse <a href="https://app.sendgrid.com" target="_blank">app.sendgrid.com</a></li>
          <li>Vá em Settings → API Keys</li>
          <li>Clique em "Create API Key"</li>
          <li>Dê permissão "Full Access" e crie</li>
          <li>Copie a chave (ela só aparece uma vez!)</li>
        </ol>
      </div>
      <div class="form-group"><label>API Key</label><input type="text" name="api_key" placeholder="SG...." required></div>
    `,
    ses: `
      <div style="padding:15px;background:#fff3e0;border-radius:8px;margin-bottom:15px;">
        <strong>⚠️ Amazon SES:</strong> Requer conta AWS configurada. Recomendado apenas para usuários avançados.
      </div>
      <div class="form-group"><label>Access Key ID</label><input type="text" name="access_key" required></div>
      <div class="form-group"><label>Secret Access Key</label><input type="password" name="secret_key" required></div>
      <div class="form-group"><label>Região</label><input type="text" name="region" value="us-east-1" required></div>
    `
  };
  
  openModal(`Configurar ${provider.toUpperCase()}`, `
    <form id="integration-form">
      ${forms[provider]}
      <div class="flex gap-10">
        <button type="button" class="btn btn-warning" onclick="testIntegration('${provider}')">
          <i class="fas fa-vial"></i> Testar
        </button>
        <button type="submit" class="btn btn-primary" style="flex:1;">
          <i class="fas fa-save"></i> Salvar e Ativar
        </button>
      </div>
    </form>
  `);
  
  api('/api/integrations').then(list => {
    const existing = list.find(i => i.provider === provider);
    if (existing?.config) {
      const form = document.getElementById('integration-form');
      Object.entries(existing.config).forEach(([k, v]) => {
        const input = form.querySelector(`[name="${k}"]`);
        if (input) input.value = v;
      });
    }
  });
  
  document.getElementById('integration-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const config = Object.fromEntries(fd);
    try {
      await api(`/api/integrations/${provider}`, { method: 'POST', body: JSON.stringify(config) });
      await api(`/api/integrations/${provider}/activate`, { method: 'POST' });
      toast('✅ Integração salva e ativada!', 'success');
      closeModal(); loadIntegrations();
    } catch (err) { toast('❌ ' + err.message, 'error'); }
  };
}

async function testIntegration(provider) {
  const form = document.getElementById('integration-form');
  const fd = new FormData(form);
  const config = Object.fromEntries(fd);
  try {
    toast('Testando...', 'info');
    await api(`/api/integrations/${provider}/test`, { method: 'POST', body: JSON.stringify(config) });
    toast('✅ Conexão válida!', 'success');
  } catch (err) { toast('❌ ' + err.message, 'error'); }
}

async function loadSettings() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h3><i class="fas fa-shield-alt"></i> Segurança e LGPD</h3></div>
      <div style="display:grid;gap:15px;">
        <div style="padding:15px;background:#e8f5e9;border-radius:8px;border-left:4px solid var(--success);">
          <strong>✅ Conformidade LGPD</strong>
          <p style="margin-top:5px;color:var(--gray);font-size:13px;">Todos os e-mails incluem botão de descadastro automático. Contatos descadastrados são bloqueados automaticamente.</p>
        </div>
        <div style="padding:15px;background:#e3f2fd;border-radius:8px;border-left:4px solid var(--primary);">
          <strong>🔐 Credenciais Protegidas</strong>
          <p style="margin-top:5px;color:var(--gray);font-size:13px;">Suas chaves de API ficam armazenadas apenas no servidor, nunca expostas no navegador.</p>
        </div>
        <div style="padding:15px;background:#fff3e0;border-radius:8px;border-left:4px solid var(--warning);">
          <strong>⚠️ Uso Responsável</strong>
          <p style="margin-top:5px;color:var(--gray);font-size:13px;">Envie apenas para contatos que autorizaram o recebimento. Respeite a LGPD.</p>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-header"><h3><i class="fas fa-user-cog"></i> Alterar Senha</h3></div>
      <form id="password-form">
        <div class="form-group"><label>Senha Atual</label><input type="password" name="currentPassword" required></div>
        <div class="form-group"><label>Nova Senha</label><input type="password" name="newPassword" required minlength="6"></div>
        <button type="submit" class="btn btn-primary">Alterar Senha</button>
      </form>
    </div>
    <div class="card">
      <div class="card-header"><h3><i class="fas fa-info-circle"></i> Sobre</h3></div>
      <p><strong>MEGGA EMAIL MARKETING</strong> v1.0.0</p>
      <p style="color:var(--gray);margin-top:10px;">Plataforma profissional de e-mail marketing.</p>
    </div>
  `;
  document.getElementById('password-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/auth/change-password', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Senha alterada!', 'success');
      e.target.reset();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function loadUploads() {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h3><i class="fas fa-images"></i> Biblioteca de Arquivos</h3></div>
      <div class="upload-area" onclick="document.getElementById('file-upload').click()">
        <i class="fas fa-cloud-upload-alt"></i>
        <p><strong>Clique para enviar</strong> imagens</p>
        <p style="color:var(--gray);font-size:12px;">JPG, PNG, GIF, WEBP (máx. 5MB)</p>
        <input type="file" id="file-upload" accept="image/*" hidden>
      </div>
      <div id="files-grid" class="library-grid mt-20"></div>
    </div>
  `;
  const files = await api('/api/uploads');
  renderFiles(files);
  document.getElementById('file-upload').onchange = async (e) => {
    for (const file of e.target.files) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          await api('/api/uploads', {
            method: 'POST',
            body: JSON.stringify({
              filename: Date.now() + '-' + file.name,
              original_name: file.name,
              mime_type: file.type,
              size: file.size,
              data: ev.target.result.split(',')[1]
            })
          });
          toast('Enviado!', 'success');
          const files = await api('/api/uploads');
          renderFiles(files);
        } catch (err) { toast(err.message, 'error'); }
      };
      reader.readAsDataURL(file);
    }
  };
}

function renderFiles(files) {
  const grid = document.getElementById('files-grid');
  if (!files || files.length === 0) {
    grid.innerHTML = '<p class="text-center" style="color:var(--gray);padding:40px;grid-column:1/-1;">Nenhum arquivo</p>';
    return;
  }
  grid.innerHTML = files.map(f => `
    <div class="library-item" onclick="navigator.clipboard.writeText(location.origin + '${f.url}'); toast('Link copiado!', 'success');">
      <img src="${f.url}" alt="${f.original_name}">
      <button class="delete-btn" onclick="event.stopPropagation(); deleteFile(${f.id})"><i class="fas fa-times"></i></button>
    </div>
  `).join('');
}

async function deleteFile(id) {
  if (!confirm('Excluir?')) return;
  try { await api(`/api/uploads/${id}`, { method: 'DELETE' }); toast('Excluído', 'success'); loadUploads(); }
  catch (err) { toast(err.message, 'error'); }
}
