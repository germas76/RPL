import { state, formatRp } from './state.js';

export function renderAdminDashboard() {
  switch (state.tab) {
    case 'admin-fleet':
      return renderAdminFleet();
    case 'admin-routes':
      return renderAdminRoutes();
    case 'admin-reports':
      return renderAdminReports();
    case 'admin-accounts':
      return renderAdminAccounts();
    case 'admin-home':
    default:
      return renderAdminHome();
  }
}

function renderAdminHome() {
  const activeFleet = state.fleet.filter((f) => f.status === 'Aktif').length;
  const newReports = state.reports.filter((r) => r.status === 'Baru');

  return `
    <div class="dashboard-container">
      <div class="dashboard-hero">
        <div>
          <h1 style="font-size:22px;font-weight:800;color:#0F1B2D">Pelacakan Armada & Halte</h1>
          <p style="font-size:13px;color:#5B6776;margin-top:3px">Pantau operasional bus Bandung, rute aktif, dan tindak lanjut laporan secara real-time.</p>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-primary btn-sm" data-action="open-add-fleet">
            <i data-lucide="plus"></i> + Tambah
          </button>
          <button class="btn btn-secondary btn-sm" data-action="open-add-route">
            <i data-lucide="route"></i> + Rute
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon blue"><i data-lucide="bus"></i></div>
          <div>
            <div class="kpi-val">${activeFleet}/${state.fleet.length}</div>
            <div class="kpi-label">Armada Aktif</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green"><i data-lucide="users"></i></div>
          <div>
            <div class="kpi-val">${state.accounts.drivers.length}</div>
            <div class="kpi-label">Supir Bertugas</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon" style="background:#FDE8E8;color:#BF514C"><i data-lucide="bell-ring"></i></div>
          <div>
            <div class="kpi-val" style="color:#BF514C">${newReports.length}</div>
            <div class="kpi-label">Laporan Baru</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber"><i data-lucide="map"></i></div>
          <div>
            <div class="kpi-val">${state.corridors.length}</div>
            <div class="kpi-label">Koridor Beroperasi</div>
          </div>
        </div>
      </div>

      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Perlu Ditindaklanjuti</h2>
            <button class="section-link" data-action="go-tab" data-tab="admin-reports">Lihat semua laporan</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${state.reports.slice(0, 4).map((r) => `
              <div style="padding:12px 14px;background:#F3F8FF;border:1px solid #E9EDF2;border-radius:10px;cursor:pointer" data-action="admin-open-report" data-id="${r.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <strong style="font-size:13.5px;color:#0F1B2D">${r.routeLabel}</strong>
                  <span style="padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${r.status === 'Baru' ? '#FDE8E8' : r.status === 'Diproses' ? '#FFFDD0' : '#E1F5EA'};color:${r.status === 'Baru' ? '#BF514C' : r.status === 'Diproses' ? '#B45309' : '#15803D'}">${r.status}</span>
                </div>
                <div style="font-size:12px;color:#5B6776;margin-top:3px">
                  ${r.reporter} (${r.reporterRole}) - ${r.createdAt}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Status Armada Live</h2>
            <button class="section-link" data-action="go-tab" data-tab="admin-fleet">Lihat semua armada</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${state.fleet.slice(0, 4).map((f, i) => `
              <div class="figma-route-blue" style="padding:12px 14px;cursor:default">
                <div class="figma-route-top">
                  <div class="route-left">
                    <div class="figma-white-badge" style="width:42px;height:42px;font-size:17px">0${i + 1}</div>
                    <div>
                      <div style="font-size:14.5px;font-weight:800;color:#FFFFFF">${f.routeName}</div>
                      <div style="font-size:11.5px;color:rgba(255,255,255,0.88)">${f.code} ${f.plate}</div>
                    </div>
                  </div>
                  <div style="text-align:right">
                    <div style="font-size:14px;font-weight:800;color:#FFFFFF">${f.etaMin || 3} Menit</div>
                    <div style="font-size:10.5px;color:rgba(255,255,255,0.85)">${f.status}</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAdminFleet() {
  const filters = ['Semua', 'Aktif', 'Servis', 'Nonaktif'];
  const q = state.adminState.fleetSearch.trim().toLowerCase();
  const filtered = state.fleet.filter((f) => {
    const matchStatus = state.adminState.fleetFilter === 'Semua' || f.status === state.adminState.fleetFilter;
    const matchSearch =
      !q ||
      f.code.toLowerCase().includes(q) ||
      f.routeName.toLowerCase().includes(q) ||
      f.plate.toLowerCase().includes(q) ||
      f.driver.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return `
    <div class="dashboard-container">
      <div class="surface-card">
        <div class="surface-card-header" style="flex-wrap:wrap">
          <div>
            <h2 class="surface-card-title">Kelola Armada</h2>
            <p style="font-size:12.5px;color:var(--tt-text-muted)">Tambah, ubah status, atau hapus unit bus TransTrack</p>
          </div>
          <button class="btn btn-primary btn-sm" data-action="open-add-fleet">
            <i data-lucide="plus"></i> + Tambah Armada
          </button>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px">
          <div class="chip-group">
            ${filters.map((fl) => `
              <button class="choice-chip ${state.adminState.fleetFilter === fl ? 'active' : ''}" data-action="admin-fleet-filter" data-value="${fl}">${fl}</button>
            `).join('')}
          </div>
          <input type="text" class="form-input" style="max-width:290px" placeholder="Cari kode, rute, plat, supir..." value="${state.adminState.fleetSearch}" data-input="admin-fleet-search" />
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Rute</th>
              <th>Plat Nomor</th>
              <th>Supir</th>
              <th>Kapasitas</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((f) => `
              <tr>
                <td><strong>${f.code}</strong></td>
                <td>${f.routeName}</td>
                <td>${f.plate}</td>
                <td>${f.driver}</td>
                <td>${f.capacity} org</td>
                <td>
                  <span class="tag-pill ${f.status === 'Aktif' ? 'green' : f.status === 'Servis' ? 'amber' : 'red'}">${f.status}</span>
                </td>
                <td>
                  <div style="display:flex;gap:6px">
                    <button class="btn btn-secondary btn-sm" data-action="admin-cycle-fleet-status" data-id="${f.id}">Ubah Status</button>
                    <button class="btn btn-danger btn-sm" data-action="admin-delete-fleet" data-id="${f.id}">Hapus</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAdminRoutes() {
  const selected = state.corridors.find((c) => c.id === state.adminState.selectedAdminRouteId) || state.corridors[0];

  return `
    <div class="dashboard-container">
      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Rute & Halte (${state.corridors.length})</h2>
            <button class="btn btn-primary btn-sm" data-action="open-add-route"><i data-lucide="plus"></i> + Rute</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${state.corridors.map((c) => `
              <div class="route-card ${selected.id === c.id ? 'featured' : ''}" data-action="admin-select-route" data-id="${c.id}">
                <div class="route-card-top">
                  <div class="route-left">
                    <div class="corridor-badge" style="background:${c.color}">${c.code}</div>
                    <div>
                      <div class="route-name">${c.name}</div>
                      <div class="route-sub">${c.stops.length} Halte • ${c.hours}</div>
                    </div>
                  </div>
                  <div class="eta-block">
                    <div class="eta-time">${formatRp(c.fare)}</div>
                    <div style="font-size:11px;color:var(--tt-text-muted)">Tarif</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="surface-card">
          <div class="surface-card-header">
            <div>
              <h2 class="surface-card-title">Detail Rute: ${selected.code} — ${selected.name}</h2>
              <p style="font-size:12px;color:var(--tt-text-muted)">Atur tarif dan urutan halte pada koridor ini</p>
            </div>
          </div>

          <form id="admin-update-fare-form" style="display:flex;gap:10px;align-items:flex-end;margin-bottom:18px">
            <div class="form-group" style="flex:1">
              <label class="form-label" for="admin-fare-input">Tarif (Rp)</label>
              <input id="admin-fare-input" type="number" class="form-input" value="${selected.fare}" min="1000" step="500" />
            </div>
            <button type="submit" class="btn btn-primary">Simpan Tarif</button>
          </form>

          <div class="section-label" style="margin-bottom:10px">
            <span>Urutan Halte (${selected.stops.length})</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:7px;max-height:260px;overflow-y:auto;margin-bottom:14px">
            ${selected.stops.map((s, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--tt-bg);border-radius:10px;font-size:13px">
                <div><strong>${idx + 1}.</strong> ${s.name} <span style="color:var(--tt-text-muted);font-size:11px">(${s.code})</span></div>
                <button class="icon-btn" style="width:28px;height:28px;color:var(--tt-red)" data-action="admin-remove-stop" data-route="${selected.id}" data-stop="${s.id}" title="Hapus halte">
                  <i data-lucide="x"></i>
                </button>
              </div>
            `).join('')}
          </div>

          <form id="admin-add-stop-form" style="display:flex;gap:8px">
            <input id="admin-new-stop-name" type="text" class="form-input" placeholder="Nama halte baru..." required />
            <button type="submit" class="btn btn-secondary">Tambah</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

function renderAdminReports() {
  const counts = {
    Semua: state.reports.length,
    Baru: state.reports.filter((r) => r.status === 'Baru').length,
    Diproses: state.reports.filter((r) => r.status === 'Diproses').length,
    Selesai: state.reports.filter((r) => r.status === 'Selesai').length,
  };
  const filtered = state.reports.filter((r) => state.adminState.reportFilter === 'Semua' || r.status === state.adminState.reportFilter);
  const selected = state.reports.find((r) => r.id === state.adminState.selectedReportId) || filtered[0] || state.reports[0];

  return `
    <div class="dashboard-container">
      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Daftar Laporan</h2>
          </div>
          <div class="chip-group" style="margin-bottom:14px">
            ${Object.entries(counts).map(([k, v]) => `
              <button class="choice-chip ${state.adminState.reportFilter === k ? 'active' : ''}" data-action="admin-report-filter" data-value="${k}">${k} (${v})</button>
            `).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${filtered.map((r) => `
              <div class="route-card ${selected && selected.id === r.id ? 'featured' : ''}" data-action="admin-select-report" data-id="${r.id}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:13.5px">${r.id} • ${r.type}</strong>
                  <span class="tag-pill ${r.status === 'Baru' ? 'red' : r.status === 'Diproses' ? 'blue' : r.status === 'Selesai' ? 'green' : 'amber'}">${r.status}</span>
                </div>
                <div style="font-size:12px;color:var(--tt-text-muted);margin-top:3px">${r.routeLabel} • Oleh ${r.reporter} (${r.reporterRole})</div>
              </div>
            `).join('')}
          </div>
        </div>

        ${selected ? `
          <div class="surface-card">
            <div class="surface-card-header">
              <div>
                <h2 class="surface-card-title">Detail Laporan ${selected.id}</h2>
                <p style="font-size:12px;color:var(--tt-text-muted)">Oleh ${selected.reporter} (${selected.reporterRole}) — ${selected.createdAt}</p>
              </div>
              <span class="tag-pill ${selected.status === 'Baru' ? 'red' : selected.status === 'Diproses' ? 'blue' : selected.status === 'Selesai' ? 'green' : 'amber'}">${selected.status}</span>
            </div>

            <div style="padding:12px 14px;background:var(--tt-blue-50);border-radius:12px;margin-bottom:14px">
              <div style="font-size:13.5px;font-weight:800">${selected.type} — ${selected.fleetCode}</div>
              <p style="font-size:13px;color:var(--tt-text);margin-top:4px;line-height:1.45">${selected.description}</p>
            </div>

            <div class="section-label" style="margin-bottom:10px"><span>Riwayat Status</span></div>
            <div class="timeline-list" style="margin-bottom:16px">
              ${selected.history.map((h) => `
                <div class="timeline-item active">
                  <div class="timeline-node"></div>
                  <div class="timeline-card" style="padding:4px 10px">
                    <div style="display:flex;justify-content:space-between;font-size:12.5px">
                      <strong>${h.status}</strong>
                      <span style="color:var(--tt-text-muted);font-size:11px">${h.time}</span>
                    </div>
                    <div style="font-size:12px;color:var(--tt-text-muted)">${h.note}</div>
                  </div>
                </div>
              `).join('')}
            </div>

            ${selected.status !== 'Selesai' && selected.status !== 'Ditolak' ? `
              <div class="form-group" style="margin-bottom:12px">
                <label class="form-label" for="admin-report-note">Catatan Admin</label>
                <textarea id="admin-report-note" class="form-textarea" placeholder="Tulis tindak lanjut atau alasan penolakan...">${selected.adminNote || ''}</textarea>
              </div>
              <div style="display:flex;gap:8px">
                ${selected.status === 'Baru' ? `
                  <button class="btn btn-primary" style="flex:1" data-action="admin-update-report" data-id="${selected.id}" data-status="Diproses">Proses Laporan</button>
                ` : `
                  <button class="btn btn-success" style="flex:1" data-action="admin-update-report" data-id="${selected.id}" data-status="Selesai">Tandai Selesai</button>
                `}
                <button class="btn btn-danger" data-action="admin-update-report" data-id="${selected.id}" data-status="Ditolak">Tolak</button>
              </div>
            ` : `
              <div style="padding:10px 12px;background:var(--tt-green-bg);color:var(--tt-green);border-radius:10px;font-size:12.5px;font-weight:700">
                Laporan ini telah berstatus ${selected.status}.
              </div>
            `}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderAdminAccounts() {
  const sub = state.adminState.accountSubTab;
  return `
    <div class="dashboard-container">
      <div class="surface-card">
        <div class="surface-card-header">
          <div>
            <h2 class="surface-card-title">Kelola Akun</h2>
            <p style="font-size:12.5px;color:var(--tt-text-muted)">Daftar akun Supir & Pengguna terdaftar di ekosistem TransTrack</p>
          </div>
          <div class="chip-group">
            <button class="choice-chip ${sub === 'drivers' ? 'active' : ''}" data-action="admin-account-subtab" data-value="drivers">Supir (${state.accounts.drivers.length})</button>
            <button class="choice-chip ${sub === 'passengers' ? 'active' : ''}" data-action="admin-account-subtab" data-value="passengers">Pengguna (${state.accounts.passengers.length})</button>
          </div>
        </div>

        ${sub === 'drivers' ? `
          <table class="data-table">
            <thead>
              <tr><th>ID Supir</th><th>Nama</th><th>Armada</th><th>Koridor</th><th>No. Telp</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${state.accounts.drivers.map((d) => `
                <tr>
                  <td><strong>${d.id}</strong></td>
                  <td>${d.name}</td>
                  <td><span class="tag-pill blue">${d.fleet}</span></td>
                  <td>${d.route}</td>
                  <td>${d.phone}</td>
                  <td><span class="tag-pill green">${d.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : `
          <table class="data-table">
            <thead>
              <tr><th>ID</th><th>Nama</th><th>Email</th><th>No. Telp</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${state.accounts.passengers.map((u) => `
                <tr>
                  <td><strong>${u.id}</strong></td>
                  <td>${u.name}</td>
                  <td>${u.email}</td>
                  <td>${u.phone}</td>
                  <td><span class="tag-pill green">${u.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    </div>
  `;
}
