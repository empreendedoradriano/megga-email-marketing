async function loadDashboard() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const data = await api('/api/reports/dashboard');
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon blue"><i class="fas fa-users"></i></div><div class="stat-info"><h4>Total de Contatos</h4><div class="value">${formatNumber(data.totalContacts)}</div></div></div>
        <div class="stat-card"><div class="stat-icon purple"><i class="fas fa-bullhorn"></i></div><div class="stat-info"><h4>Campanhas</h4><div class="value">${formatNumber(data.totalCampaigns)}</div></div></div>
        <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-paper-plane"></i></div><div class="stat-info"><h4>E-mails Enviados</h4><div class="value">${formatNumber(data.totalSent)}</div></div></div>
        <div class="stat-card"><div class="stat-icon green"><i class="fas fa-check-circle"></i></div><div class="stat-info"><h4>E-mails Entregues</h4><div class="value">${formatNumber(data.totalDelivered)}</div></div></div>
        <div class="stat-card"><div class="stat-icon blue"><i class="fas fa-envelope-open"></i></div><div class="stat-info"><h4>Aberturas</h4><div class="value">${formatNumber(data.totalOpened)}</div></div></div>
        <div class="stat-card"><div class="stat-icon purple"><i class="fas fa-mouse-pointer"></i></div><div class="stat-info"><h4>Cliques</h4><div class="value">${formatNumber(data.totalClicked)}</div></div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3><i class="fas fa-chart-pie"></i> Estatísticas</h3></div>
        <div style="height:300px;"><canvas id="statsChart"></canvas></div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3><i class="fas fa-history"></i> Campanhas Recentes</h3>
          <button class="btn btn-primary btn-sm" onclick="navigate('campaigns')"><i class="fas fa-plus"></i> Nova Campanha</button>
        </div>
        <div class="table-container">
          <table>
            <thead><tr><th>Nome</th><th>Status</th><th>Destinatários</th><th>Enviados</th><th>Entregues</th><th>Data</th></tr></thead>
            <tbody id="recent-campaigns"></tbody>
          </table>
        </div>
      </div>
    `;
    const tbody = document.getElementById('recent-campaigns');
    if (data.recentCampaigns.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="color:var(--gray);padding:40px;">Nenhuma campanha ainda</td></tr>';
    } else {
      tbody.innerHTML = data.recentCampaigns.map(c => `
        <tr>
          <td><strong>${c.name}</strong></td>
          <td>${getStatusBadge(c.status)}</td>
          <td>${formatNumber(c.total_recipients)}</td>
          <td>${formatNumber(c.sent_count)}</td>
          <td>${formatNumber(c.delivered_count)}</td>
          <td>${formatDate(c.created_at)}</td>
        </tr>
      `).join('');
    }
    const ctx = document.getElementById('statsChart');
    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Entregues', 'Abertos', 'Clicados', 'Falhas'],
        datasets: [{ data: [data.totalDelivered, data.totalOpened, data.totalClicked, data.totalFailed], backgroundColor: ['#00c853', '#0066ff', '#9c27b0', '#ff3d57'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
  } catch (err) {
    content.innerHTML = `<div class="card text-center" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}

function getStatusBadge(status) {
  const map = {
    draft: '<span class="badge badge-gray">Rascunho</span>',
    scheduled: '<span class="badge badge-info">Agendada</span>',
    sending: '<span class="badge badge-warning">Enviando</span>',
    completed: '<span class="badge badge-success">Concluída</span>',
    failed: '<span class="badge badge-danger">Falhou</span>'
  };
  return map[status] || '<span class="badge badge-gray">' + status + '</span>';
}
