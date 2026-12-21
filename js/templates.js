async function loadTemplates() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const templates = await api('/api/templates');
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-palette"></i> Modelos Prontos</h3>
          <button class="btn btn-primary" onclick="createTemplate()"><i class="fas fa-plus"></i> Novo Modelo</button>
        </div>
        <div class="toolbar">
          <select id="filter-category" onchange="filterTemplates()">
            <option value="">Todas as categorias</option>
            <option value="promocoes">Promoções</option>
            <option value="lancamentos">Lançamentos</option>
            <option value="servicos">Serviços</option>
            <option value="marketing">Marketing Digital</option>
            <option value="comercial">Comercial</option>
            <option value="lojas">Lojas</option>
          </select>
        </div>
        <div id="templates-grid" class="templates-grid"></div>
      </div>
    `;
    window._allTemplates = templates;
    renderTemplates(templates);
  } catch (err) {
    content.innerHTML = `<div class="card" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}

function renderTemplates(templates) {
  const grid = document.getElementById('templates-grid');
  if (templates.length === 0) {
    grid.innerHTML = '<p class="text-center" style="color:var(--gray);padding:40px;grid-column:1/-1;">Nenhum modelo</p>';
    return;
  }
  grid.innerHTML = templates.map(t => `
    <div class="template-card">
      <div class="template-preview"><iframe srcdoc="${(t.html_content || '').replace(/"/g, '&quot;')}"></iframe></div>
      <div class="template-info">
        <h4>${t.name}</h4>
        <div class="category">${t.category || 'Geral'}</div>
        <div class="flex gap-10 mt-10">
          <button class="btn btn-primary btn-sm" onclick="useTemplate(${t.id})"><i class="fas fa-check"></i> Usar</button>
          <button class="btn btn-ghost btn-sm" onclick="editTemplate(${t.id})"><i class="fas fa-edit"></i></button>
          <button class="btn btn-ghost btn-sm" onclick="deleteTemplate(${t.id})" style="color:var(--danger);"><i class="fas fa-trash"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterTemplates() {
  const cat = document.getElementById('filter-category').value;
  renderTemplates(cat ? window._allTemplates.filter(t => t.category === cat) : window._allTemplates);
}

async function useTemplate(id) {
  const t = await api(`/api/templates/${id}`);
  localStorage.setItem('editing_campaign', JSON.stringify({ html_content: t.html_content, name: '', subject: '' }));
  navigate('editor');
}

async function editTemplate(id) {
  const t = await api(`/api/templates/${id}`);
  openModal('Editar Modelo', `
    <form id="template-form">
      <div class="form-group"><label>Nome</label><input type="text" name="name" value="${t.name}" required></div>
      <div class="form-group"><label>Categoria</label>
        <select name="category">
          <option value="promocoes" ${t.category === 'promocoes' ? 'selected' : ''}>Promoções</option>
          <option value="lancamentos" ${t.category === 'lancamentos' ? 'selected' : ''}>Lançamentos</option>
          <option value="servicos" ${t.category === 'servicos' ? 'selected' : ''}>Serviços</option>
          <option value="marketing" ${t.category === 'marketing' ? 'selected' : ''}>Marketing Digital</option>
          <option value="comercial" ${t.category === 'comercial' ? 'selected' : ''}>Comercial</option>
          <option value="lojas" ${t.category === 'lojas' ? 'selected' : ''}>Lojas</option>
        </select>
      </div>
      <div class="form-group"><label>HTML</label><textarea name="html_content" rows="15" required>${t.html_content}</textarea></div>
      <button type="submit" class="btn btn-primary btn-full">Salvar</button>
    </form>
  `, true);
  document.getElementById('template-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api(`/api/templates/${id}`, { method: 'PUT', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Atualizado!', 'success'); closeModal(); loadTemplates();
    } catch (err) { toast(err.message, 'error'); }
  };
}

function createTemplate() {
  openModal('Novo Modelo', `
    <form id="template-form">
      <div class="form-group"><label>Nome</label><input type="text" name="name" required></div>
      <div class="form-group"><label>Categoria</label>
        <select name="category">
          <option value="promocoes">Promoções</option>
          <option value="lancamentos">Lançamentos</option>
          <option value="servicos">Serviços</option>
          <option value="marketing">Marketing Digital</option>
          <option value="comercial">Comercial</option>
          <option value="lojas">Lojas</option>
        </select>
      </div>
      <div class="form-group"><label>HTML</label><textarea name="html_content" rows="15" required></textarea></div>
      <button type="submit" class="btn btn-primary btn-full">Criar</button>
    </form>
  `, true);
  document.getElementById('template-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/templates', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Criado!', 'success'); closeModal(); loadTemplates();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteTemplate(id) {
  if (!confirm('Excluir?')) return;
  try { await api(`/api/templates/${id}`, { method: 'DELETE' }); toast('Excluído', 'success'); loadTemplates(); }
  catch (err) { toast(err.message, 'error'); }
}
