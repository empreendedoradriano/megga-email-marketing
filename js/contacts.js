let contactsState = { page: 1, search: '', group: '', status: '' };

async function loadContacts() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const [contactsData, groups] = await Promise.all([
      api(`/api/contacts?page=${contactsState.page}&search=${encodeURIComponent(contactsState.search)}&group=${encodeURIComponent(contactsState.group)}&status=${contactsState.status}`),
      api('/api/contacts/groups')
    ]);
    content.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <input type="text" id="search-contacts" placeholder="🔍 Buscar..." value="${contactsState.search}" style="flex:1;min-width:200px;">
          <select id="filter-group">
            <option value="">Todos os grupos</option>
            ${groups.map(g => `<option value="${g.name}" ${contactsState.group === g.name ? 'selected' : ''}>${g.name} (${g.contact_count})</option>`).join('')}
          </select>
          <button class="btn btn-primary" onclick="openAddContactModal()"><i class="fas fa-plus"></i> Novo</button>
          <button class="btn btn-success" onclick="openImportModal()"><i class="fas fa-upload"></i> Importar</button>
          <button class="btn btn-ghost" onclick="openGroupModal()"><i class="fas fa-layer-group"></i> Grupos</button>
        </div>
        <div class="table-container">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Grupo</th><th>Status</th><th>Cadastro</th><th>Ações</th></tr></thead>
            <tbody id="contacts-tbody"></tbody>
          </table>
        </div>
        <div class="flex-between mt-20">
          <span style="color:var(--gray);">Total: ${formatNumber(contactsData.total)}</span>
          <div class="flex gap-10">
            <button class="btn btn-ghost btn-sm" ${contactsState.page === 1 ? 'disabled' : ''} onclick="changePage(-1)"><i class="fas fa-chevron-left"></i></button>
            <span style="padding:6px 12px;">Página ${contactsState.page}</span>
            <button class="btn btn-ghost btn-sm" onclick="changePage(1)"><i class="fas fa-chevron-right"></i></button>
          </div>
        </div>
      </div>
    `;
    renderContacts(contactsData.contacts);
    document.getElementById('search-contacts').addEventListener('input', (e) => { contactsState.search = e.target.value; contactsState.page = 1; loadContacts(); });
    document.getElementById('filter-group').addEventListener('change', (e) => { contactsState.group = e.target.value; contactsState.page = 1; loadContacts(); });
  } catch (err) {
    content.innerHTML = `<div class="card" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}

function renderContacts(contacts) {
  const tbody = document.getElementById('contacts-tbody');
  if (contacts.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="padding:40px;color:var(--gray);">Nenhum contato</td></tr>';
    return;
  }
  tbody.innerHTML = contacts.map(c => `
    <tr>
      <td><strong>${c.name || '-'}</strong></td>
      <td>${c.email}</td>
      <td>${c.phone || '-'}</td>
      <td><span class="badge badge-info">${c.group_name}</span></td>
      <td>${c.unsubscribed ? '<span class="badge badge-danger">Descadastrado</span>' : '<span class="badge badge-success">Ativo</span>'}</td>
      <td>${formatDate(c.created_at)}</td>
      <td>
        <button class="btn-icon" onclick="editContact(${c.id})"><i class="fas fa-edit"></i></button>
        <button class="btn-icon" onclick="deleteContact(${c.id})" style="color:var(--danger);"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

function changePage(delta) { contactsState.page += delta; loadContacts(); }

function openAddContactModal() {
  openModal('Novo Contato', `
    <form id="contact-form">
      <div class="form-group"><label>E-mail *</label><input type="email" name="email" required></div>
      <div class="form-group"><label>Nome</label><input type="text" name="name"></div>
      <div class="form-group"><label>Telefone</label><input type="tel" name="phone"></div>
      <div class="form-group"><label>Grupo</label><input type="text" name="group_name" value="Geral"></div>
      <button type="submit" class="btn btn-primary btn-full">Salvar</button>
    </form>
  `);
  document.getElementById('contact-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/contacts', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Contato adicionado!', 'success');
      closeModal(); loadContacts();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function editContact(id) {
  const contacts = await api('/api/contacts?limit=10000');
  const c = contacts.contacts.find(x => x.id === id);
  if (!c) return;
  openModal('Editar Contato', `
    <form id="contact-form">
      <div class="form-group"><label>E-mail</label><input type="email" name="email" value="${c.email}" required></div>
      <div class="form-group"><label>Nome</label><input type="text" name="name" value="${c.name || ''}"></div>
      <div class="form-group"><label>Telefone</label><input type="tel" name="phone" value="${c.phone || ''}"></div>
      <div class="form-group"><label>Grupo</label><input type="text" name="group_name" value="${c.group_name}"></div>
      <button type="submit" class="btn btn-primary btn-full">Salvar</button>
    </form>
  `);
  document.getElementById('contact-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api(`/api/contacts/${id}`, { method: 'PUT', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Atualizado!', 'success'); closeModal(); loadContacts();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteContact(id) {
  if (!confirm('Excluir?')) return;
  try { await api(`/api/contacts/${id}`, { method: 'DELETE' }); toast('Excluído', 'success'); loadContacts(); }
  catch (err) { toast(err.message, 'error'); }
}

function openImportModal() {
  openModal('Importar CSV', `
    <p style="margin-bottom:15px;color:var(--gray);">Formato: email,name,phone,group</p>
    <form id="import-form">
      <div class="form-group"><label>Grupo padrão</label><input type="text" name="group_name" value="Geral"></div>
      <div class="form-group"><label>Conteúdo CSV</label>
        <textarea name="csv" rows="8" placeholder="email,name,phone,group
joao@email.com,João,11999999999,Clientes
maria@email.com,Maria,11888888888,Clientes"></textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Importar</button>
    </form>
  `);
  document.getElementById('import-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const result = await api('/api/contacts/import', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
      toast(`Importado: ${result.imported} | Duplicados: ${result.duplicates}`, 'success');
      closeModal(); loadContacts();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function openGroupModal() {
  const groups = await api('/api/contacts/groups');
  openModal('Gerenciar Grupos', `
    <form id="group-form" style="display:flex;gap:10px;margin-bottom:20px;">
      <input type="text" name="name" placeholder="Nome do grupo" required style="flex:1;">
      <button type="submit" class="btn btn-primary">Criar</button>
    </form>
    <div id="groups-list">
      ${groups.map(g => `
        <div class="flex-between" style="padding:12px;border-bottom:1px solid var(--gray-light);">
          <div><strong>${g.name}</strong><span style="color:var(--gray);font-size:12px;margin-left:10px;">${g.contact_count} contatos</span></div>
          <button class="btn-icon" onclick="deleteGroup(${g.id})" style="color:var(--danger);"><i class="fas fa-trash"></i></button>
        </div>
      `).join('')}
    </div>
  `);
  document.getElementById('group-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/contacts/groups', { method: 'POST', body: JSON.stringify(Object.fromEntries(fd)) });
      toast('Grupo criado!', 'success'); closeModal(); openGroupModal();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function deleteGroup(id) {
  if (!confirm('Excluir?')) return;
  try { await api(`/api/contacts/groups/${id}`, { method: 'DELETE' }); toast('Excluído', 'success'); openGroupModal(); }
  catch (err) { toast(err.message, 'error'); }
}
