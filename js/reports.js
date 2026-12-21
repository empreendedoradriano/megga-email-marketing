async function loadReports() {
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="text-center"><i class="fas fa-spinner fa-spin fa-2x"></i></div>';
  try {
    const [dashboard, history] = await Promise.all([
      api('/api/reports/dashboard'),
      api('/api/reports/history')
    ]);
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon blue"><i class="fas fa-paper-plane"></i></div><div class="stat-info"><h4>Enviados</h4><div class="value">${formatNumber(dashboard.totalSent)}</div></div></div>
        <div class="stat-card"><div class="stat-icon green"><i class="fas fa-check"></i></div><div class="stat-info"><h4>Entregues</h4><div class="value">${formatNumber(dashboard.totalDelivered)}</div></div></div>
        <div class="stat-card"><div class="stat-icon orange"><i class="fas fa-envelope-open"></i></div><div class="stat-info"><h4>Abertos</h4><div class="value">${formatNumber(dashboard.totalOpened)}</div></div></div>
        <div class="stat-card"><div class="stat-icon purple"><i class="fas fa-mouse-pointer"></i></div><div class="stat-info"><h4>Cliques</h4><div class="value">${formatNumber(dashboard.totalClicked)}</div></div></div>
        <div class="stat-card"><div class="stat-icon red"><i class="fas fa-times-circle"></i></div><div class="stat-info"><h4>Falhas</h4><div class="value">${formatNumber(dashboard.totalFailed)}</div></div></div>
      </div>
      <div class="card">
        <div class="card-header"><h3><i class="fas fa-history"></i> Histórico de Campanhas</h3></div>
        <div class="table-container">
          <table>
            <thead><tr><th>Campanha</th><th>Status</th><th>Enviados</th><th>Entregues</th><th>Falhas</th><th>Abertos</th><th>Cliques</th><th>Data</th></tr></thead>
            <tbody id="history-tbody"></tbody>
          </table>
        </div>
      </div>
    `;
    const tbody = document.getElementById('history-tbody');
    if (history.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="padding:40px;color:var(--gray);">Nenhuma campanha ainda</td></tr>';
    } else {
      tbody.innerHTML = history.map(c => `
        <tr>
          <td><strong>${c.name}</strong></td>
          <td>${getStatusBadge(c.status)}</td>
          <td>${formatNumber(c.sent_count)}</td>
          <td>${formatNumber(c.delivered_count)}</td>
          <td>${formatNumber(c.failed_count)}</td>
          <td>${formatNumber(c.opened_count)}</td>
          <td>${formatNumber(c.clicked_count)}</td>
          <td>${formatDate(c.sent_at || c.created_at)}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    content.innerHTML = `<div class="card" style="color:var(--danger);">Erro: ${err.message}</div>`;
  }
}
