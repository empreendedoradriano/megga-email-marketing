let editingCampaign = null;
let selectedContactIds = [];

async function loadEditor() {
  const content = document.getElementById('page-content');
  const saved = localStorage.getItem('editing_campaign');
  editingCampaign = saved ? JSON.parse(saved) : null;
  if (saved) localStorage.removeItem('editing_campaign');

  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3><i class="fas fa-pen-fancy"></i> ${editingCampaign ? 'Editar Campanha' : 'Nova Campanha'}</h3>
        <div class="flex gap-10">
          <button class="btn btn-ghost" onclick="navigate('templates')"><i class="fas fa-palette"></i> Modelos</button>
          <button class="btn btn-warning" onclick="previewEmail()"><i class="fas fa-eye"></i> Visualizar</button>
          <button class="btn btn-primary" onclick="testSend()"><i class="fas fa-vial"></i> Teste</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-bottom:20px;">
        <div class="form-group"><label>Nome da Campanha *</label><input type="text" id="campaign-name" value="${editingCampaign?.name || ''}"></div>
        <div class="form-group"><label>Assunto *</label><input type="text" id="campaign-subject" value="${editingCampaign?.subject || ''}"></div>
        <div class="form-group"><label>Nome do Remetente</label><input type="text" id="campaign-from-name" value="${editingCampaign?.from_name || ''}"></div>
        <div class="form-group"><label>E-mail do Remetente</label><input type="email" id="campaign-from-email" value="${editingCampaign?.from_email || ''}"></div>
      </div>
      <div class="editor-container">
        <div class="editor-toolbar">
          <button onclick="execCmd('bold')"><i class="fas fa-bold"></i></button>
          <button onclick="execCmd('italic')"><i class="fas fa-italic"></i></button>
          <button onclick="execCmd('underline')"><i class="fas fa-underline"></i></button>
          <button onclick="execCmd('justifyLeft')"><i class="fas fa-align-left"></i></button>
          <button onclick="execCmd('justifyCenter')"><i class="fas fa-align-center"></i></button>
          <button onclick="execCmd('justifyRight')"><i class="fas fa-align-right"></i></button>
          <button onclick="insertHeading(1)">H1</button>
          <button onclick="insertHeading(2)">H2</button>
          <button onclick="insertLink()"><i class="fas fa-link"></i></button>
          <button onclick="insertImage()"><i class="fas fa-image"></i></button>
          <button onclick="insertVideo()"><i class="fas fa-video"></i></button>
          <button onclick="insertButton()">Botão</button>
          <button onclick="insertWhatsApp()"><i class="fab fa-whatsapp"></i> WhatsApp</button>
          <button onclick="insertVariable()">{x}</button>
          <button onclick="changeColor()"><i class="fas fa-palette"></i></button>
        </div>
        <div id="editor" class="editor-area" contenteditable="true">${editingCampaign?.html_content || '<p>Comece a escrever seu e-mail aqui...</p>'}</div>
      </div>
      <div class="form-group mt-20">
        <label>Destinatários</label>
        <select id="campaign-group" style="width:100%;"><option value="">Selecione um grupo...</option></select>
        <div id="selected-contacts" style="margin-top:10px;color:var(--gray);font-size:13px;"></div>
      </div>
      <div class="flex gap-10 mt-20">
        <button class="btn btn-primary" onclick="saveCampaign('draft')"><i class="fas fa-save"></i> Salvar Rascunho</button>
        <button class="btn btn-warning" onclick="scheduleFromEditor()"><i class="fas fa-clock"></i> Agendar</button>
        <button class="btn btn-success" onclick="saveAndSend()"><i class="fas fa-paper-plane"></i> Salvar e Enviar</button>
      </div>
    </div>
  `;

  const groups = await api('/api/contacts/groups');
  const select = document.getElementById('campaign-group');
  groups.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g.name; opt.textContent = `${g.name} (${g.contact_count})`;
    select.appendChild(opt);
  });
  select.onchange = () => loadContactsForCampaign(select.value);
}

async function loadContactsForCampaign(group) {
  if (!group) return;
  const data = await api(`/api/contacts?group=${encodeURIComponent(group)}&limit=10000`);
  selectedContactIds = data.contacts.filter(c => !c.unsubscribed).map(c => c.id);
  document.getElementById('selected-contacts').innerHTML = `<strong>${selectedContactIds.length}</strong> contatos selecionados (apenas ativos)`;
}

function execCmd(cmd, value = null) { document.execCommand(cmd, false, value); }
function insertHeading(level) { execCmd('formatBlock', `h${level}`); }
function insertLink() { const url = prompt('URL:'); if (url) execCmd('createLink', url); }
function changeColor() { const c = prompt('Cor (ex: #0066ff):', '#0066ff'); if (c) execCmd('foreColor', c); }

function insertImage() {
  openModal('Inserir Imagem', `
    <div class="form-group">
      <label>URL da imagem</label>
      <input type="url" id="img-url" placeholder="https://...">
    </div>
    <p style="color:var(--gray);font-size:13px;">💡 Dica: Faça upload na aba "Biblioteca" e copie o link</p>
    <button class="btn btn-primary btn-full mt-20" onclick="doInsertImage()">Inserir</button>
  `);
}

function doInsertImage() {
  const url = document.getElementById('img-url').value;
  if (!url) return;
  document.getElementById('editor').innerHTML += `<img src="${url}" style="max-width:100%;">`;
  closeModal();
}

function insertVideo() {
  openModal('Inserir Vídeo', `
    <div class="form-group">
      <label>URL do vídeo (YouTube ou Vimeo)</label>
      <input type="url" id="video-url" placeholder="https://youtube.com/watch?v=...">
    </div>
    <div class="form-group">
      <label><input type="checkbox" id="video-thumb" checked> Usar miniatura clicável (recomendado)</label>
    </div>
    <button class="btn btn-primary btn-full" onclick="doInsertVideo()">Inserir</button>
  `);
}

function doInsertVideo() {
  const url = document.getElementById('video-url').value;
  const thumb = document.getElementById('video-thumb').checked;
  if (!url) return;
  
  let videoId = null;
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/)?.[1];
  }
  
  if (thumb && videoId) {
    document.getElementById('editor').innerHTML += `
      <div style="text-align:center;margin:20px 0;">
        <a href="${url}" target="_blank">
          <img src="https://img.youtube.com/vi/${videoId}/maxresdefault.jpg" style="max-width:100%;border-radius:8px;">
          <div style="background:rgba(0,0,0,0.7);color:#fff;padding:10px;border-radius:0 0 8px 8px;">▶ Clique para assistir</div>
        </a>
      </div>`;
  } else {
    let embedUrl = url;
    if (videoId) embedUrl = `https://www.youtube.com/embed/${videoId}`;
    else if (url.includes('vimeo.com')) {
      const vid = url.match(/vimeo\.com\/(\d+)/)?.[1];
      if (vid) embedUrl = `https://player.vimeo.com/video/${vid}`;
    }
    document.getElementById('editor').innerHTML += `<iframe src="${embedUrl}" style="width:100%;max-width:560px;height:315px;border:0;" allowfullscreen></iframe>`;
  }
  closeModal();
}

function insertButton() {
  openModal('Criar Botão', `
    <div class="form-group"><label>Texto</label><input type="text" id="btn-text" value="Clique aqui"></div>
    <div class="form-group"><label>URL</label><input type="url" id="btn-url" placeholder="https://..."></div>
    <div class="form-group"><label>Cor de fundo</label><input type="color" id="btn-bg" value="#0066ff"></div>
    <button class="btn btn-primary btn-full" onclick="doInsertButton()">Inserir</button>
  `);
}

function doInsertButton() {
  const text = document.getElementById('btn-text').value;
  const url = document.getElementById('btn-url').value || '#';
  const bg = document.getElementById('btn-bg').value;
  document.getElementById('editor').innerHTML += `
    <div style="text-align:center;margin:20px 0;">
      <a href="${url}" style="display:inline-block;background:${bg};color:#fff;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;">${text}</a>
    </div>`;
  closeModal();
}

function insertWhatsApp() {
  openModal('Link do WhatsApp', `
    <div class="form-group"><label>Número (com DDI)</label><input type="tel" id="wa-num" placeholder="5511999999999"></div>
    <div class="form-group"><label>Mensagem</label><input type="text" id="wa-msg" value="Olá!"></div>
    <button class="btn btn-success btn-full" onclick="doInsertWhatsApp()">Inserir</button>
  `);
}

function doInsertWhatsApp() {
  const num = document.getElementById('wa-num').value;
  const msg = encodeURIComponent(document.getElementById('wa-msg').value);
  if (!num) return;
  document.getElementById('editor').innerHTML += `
    <div style="text-align:center;margin:20px 0;">
      <a href="https://wa.me/${num}?text=${msg}" style="display:inline-block;background:#25D366;color:#fff;padding:14px 32px;text-decoration:none;border-radius:6px;font-weight:bold;">📱 Falar no WhatsApp</a>
    </div>`;
  closeModal();
}

function insertVariable() {
  openModal('Variáveis Disponíveis', `
    <p style="color:var(--gray);margin-bottom:15px;">Clique para inserir:</p>
    <div style="display:grid;gap:10px;">
      <button class="btn btn-ghost" onclick="doInsertVar('{{name}}')">👤 Nome do contato</button>
      <button class="btn btn-ghost" onclick="doInsertVar('{{email}}')">📧 E-mail do contato</button>
      <button class="btn btn-ghost" onclick="doInsertVar('{{unsubscribe_url}}')">🚫 Link de descadastro</button>
      <button class="btn btn-ghost" onclick="doInsertVar('{{campaign_name}}')">📢 Nome da campanha</button>
    </div>
  `);
}

function doInsertVar(v) {
  document.getElementById('editor').innerHTML += `<span style="background:#fff3cd;padding:2px 6px;border-radius:3px;">${v}</span>`;
  closeModal();
}

function previewEmail() {
  const html = getFullHtml();
  openModal('Pré-visualização', `<iframe id="preview-frame" style="width:100%;height:500px;border:1px solid var(--gray-light);border-radius:8px;"></iframe>`, true);
  document.getElementById('preview-frame').srcdoc = html;
}

function getFullHtml() {
  const editorHtml = document.getElementById('editor').innerHTML;
  if (editorHtml.includes('<!DOCTYPE') || editorHtml.includes('<html')) return editorHtml;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="margin:0;padding:0;font-family:Arial;background:#f4f4f4;"><div style="max-width:600px;margin:0 auto;background:#fff;">${editorHtml}<div style="background:#f4f4f4;padding:20px;text-align:center;font-size:12px;color:#666;"><p>© MEGGA | <a href="{{unsubscribe_url}}" style="color:#0066ff;">Cancelar inscrição</a></p></div></div></body></html>`;
}

async function testSend() {
  openModal('Enviar E-mail de Teste', `
    <p style="color:var(--gray);margin-bottom:15px;">Envie uma cópia para você mesmo antes do disparo em massa.</p>
    <form id="test-form">
      <div class="form-group"><label>Seu e-mail</label><input type="email" id="test-email" required></div>
      <button type="submit" class="btn btn-primary btn-full"><i class="fas fa-vial"></i> Enviar Teste</button>
    </form>
  `);
  document.getElementById('test-form').onsubmit = async (e) => {
    e.preventDefault();
    const testEmail = document.getElementById('test-email').value;
    const data = buildCampaignData();
    data.name = data.name || 'Teste';
    try {
      let campaignId = editingCampaign?.id;
      if (!campaignId) {
        const res = await api('/api/campaigns', { method: 'POST', body: JSON.stringify(data) });
        campaignId = res.id;
        editingCampaign = { id: campaignId };
      } else {
        await api(`/api/campaigns/${campaignId}`, { method: 'PUT', body: JSON.stringify(data) });
      }
      await api(`/api/send/test/${campaignId}`, { method: 'POST', body: JSON.stringify({ test_email: testEmail }) });
      toast('✅ E-mail de teste enviado!', 'success');
      closeModal();
    } catch (err) { toast('❌ Erro: ' + err.message, 'error'); }
  };
}

function buildCampaignData() {
  return {
    name: document.getElementById('campaign-name').value,
    subject: document.getElementById('campaign-subject').value,
    from_name: document.getElementById('campaign-from-name').value,
    from_email: document.getElementById('campaign-from-email').value,
    html_content: getFullHtml(),
    contact_ids: selectedContactIds
  };
}

async function saveCampaign() {
  const data = buildCampaignData();
  if (!data.name || !data.subject) return toast('Preencha nome e assunto', 'error');
  try {
    if (editingCampaign?.id) {
      await api(`/api/campaigns/${editingCampaign.id}`, { method: 'PUT', body: JSON.stringify(data) });
      toast('Atualizada!', 'success');
    } else {
      const res = await api('/api/campaigns', { method: 'POST', body: JSON.stringify(data) });
      editingCampaign = { id: res.id };
      toast('Salva!', 'success');
    }
  } catch (err) { toast('Erro: ' + err.message, 'error'); }
}

async function scheduleFromEditor() {
  await saveCampaign();
  if (editingCampaign?.id) {
    await scheduleCampaign(editingCampaign.id);
  }
}

async function saveAndSend() {
  await saveCampaign();
  if (editingCampaign?.id && confirm('Enviar agora?')) {
    try {
      await api(`/api/send/campaign/${editingCampaign.id}`, { method: 'POST' });
      toast('Envio iniciado!', 'success');
      navigate('campaigns');
    } catch (err) { toast('Erro: ' + err.message, 'error'); }
  }
}
