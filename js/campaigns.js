async function loadCampaigns() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const campaigns = await api('/api/campaigns');
    content.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-paper-plane"></i> Minhas Campanhas</h3>
          <button class="btn btn-primary" onclick="navigate('editor')"><i class="fas fa-plus"></i> Nova Campanha</button>
        </div>
        <div class="table-container">
          <table>
            <thead><tr><th>Nome</th><th>Assunto</th><th>Status</th><th>Destinatários</th><th>Enviados</th><th>Entregues</th><th>Abertos</th><th>Ações</th></tr></thead>
            <tbody id="campaigns-tbody"></tbody>
          </table>
        </div>
      </div>
    `;
    const tbody = document.getElementById('campaigns-tbody');
    if (campaigns.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding:40px;color:var(--gray);">Nenhuma campanha</td></tr>';
      return;
    }
    tbody.innerHTML = campaigns.map(c => `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td>${c.subject}</td>
        <td>${getStatusBadge(c.status)}</td>
        <td>${formatNumber(c.total_recipients)}</td>
        <td>${formatNumber(c.sent_count)}</td>
        <td>${formatNumber(c.delivered_count)}</td>
        <td>${formatNumber(c.opened_count)}</td>
        <td>
          <button class="btn-icon" onclick="viewCampaign(${c.id})"><i class="fas fa-eye"></i></button>
          <button class="btn-icon" onclick="editCampaign(${c.id})"><i class="fas fa-edit"></i></button>
          ${c.status === 'draft' ? `<button class="btn-icon" onclick="sendCampaign(${c.id})" style="color:var(--success);"><i class="fas fa-paper-plane"></i></button>` : ''}
          ${c.status === 'scheduled' ? `<button class="btn-icon" onclick="cancelSchedule(${c.id})" style="color:var(--warning);"><i class="fas fa-clock"></i></button>` : ''}
          <button class="btn-icon" onclick="deleteCampaign(${c.id})" style="color:var(--danger);"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    content.innerHTML = `<div class="card" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}

async function viewCampaign(id) {
  const c = await api(`/api/campaigns/${id}`);
  openModal(`Campanha: ${c.name}`, `
    <div style="margin-bottom:20px;">
      <p><strong>Assunto:</strong> ${c.subject}</p>
      <p><strong>De:</strong> ${c.from_name} &lt;${c.from_email}&gt;</p>
      <p><strong>Status:</strong> ${getStatusBadge(c.status)}</p>
      <p><strong>Destinatários:</strong> ${formatNumber(c.total_recipients)}</p>
      <p><strong>Enviados:</strong> ${formatNumber(c.sent_count)}</p>
      <p><strong>Entregues:</strong> ${formatNumber(c.delivered_count)}</p>
      <p><strong>Abertos:</strong> ${formatNumber(c.opened_count)}</p>
      <p><strong>Cliques:</strong> ${formatNumber(c.clicked_count)}</p>
    </div>
    <h4>Pré-visualização:</h4>
    <iframe id="preview-frame" style="width:100%;height:400px;border:1px solid var(--gray-light);border-radius:8px;"></iframe>
  `, true);
  document.getElementById('preview-frame').srcdoc = c.html_content || '';
}

async function editCampaign(id) {
  const c = await api(`/api/campaigns/${id}`);
  localStorage.setItem('editing_campaign', JSON.stringify(c));
  navigate('editor');
}

async function sendCampaign(id) {
  if (!confirm('Enviar esta campanha agora?')) return;
  try {
    await api(`/api/send/campaign/${id}`, { method: 'POST' });
    toast('Envio iniciado!', 'success');
    loadCampaigns();
  } catch (err) { toast(err.message, 'error'); }
}

async function scheduleCampaign(id) {
  openModal('Agendar Campanha', `
    <form id="schedule-form">
      <div class="form-group">
        <label>Data e horário</label>
        <input type="datetime-local" name="scheduled_at" required>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Agendar</button>
    </form>
  `);
  document.getElementById('schedule-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/campaigns/${id}/schedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduled_at: e.target.scheduled_at.value })
      });
      toast('Campanha agendada!', 'success');
      closeModal(); loadCampaigns();
    } catch (err) { toast(err.message, 'error'); }
  };
}

async function cancelSchedule(id) {
  if (!confirm('Cancelar agendamento?')) return;
  try {
    await api(`/api/campaigns/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'draft', scheduled_at: null })
    });
    toast('Agendamento cancelado', 'success');
    loadCampaigns();
  } catch (err) { toast(err.message, 'error'); }
}

async function deleteCampaign(id) {
  if (!confirm('Excluir?')) return;
  try { await api(`/api/campaigns/${id}`, { method: 'DELETE' }); toast('Excluída', 'success'); loadCampaigns(); }
  catch (err) { toast(err.message, 'error'); }
}
