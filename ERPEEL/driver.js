import { state, formatTimer } from './state.js';

export function renderDriverDashboard() {
  switch (state.tab) {
    case 'driver-trip':
      return renderDriverTrip();
    case 'driver-history':
      return renderDriverHistory();
    case 'driver-report':
      return renderDriverReport();
    case 'driver-profile':
      return renderDriverProfile();
    case 'driver-home':
    default:
      return renderDriverHome();
  }
}

function renderDriverHome() {
  const d = state.driverState;
  const corridor = state.corridors.find((c) => c.id === d.corridorId) || state.corridors[0];

  return `
    <div class="dashboard-container">
      <div class="dashboard-hero">
        <div style="display:flex;align-items:center;gap:16px">
          <div class="avatar-circle" style="width:52px;height:52px;font-size:18px;background:#0056A3;color:#FFFFFF">${d.initials}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px">
              <h1 style="font-size:20px;font-weight:800;color:#0F1B2D">${d.name}</h1>
              <span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#0F1B2D">
                <span style="width:10px;height:10px;border-radius:50%;background:${d.online ? '#22C55E' : '#94A3B8'}"></span>
                ${d.online ? 'Online' : 'Offline'}
              </span>
            </div>
            <p style="font-size:12.5px;color:#1F2937;margin-top:3px">
              ID ${d.driverId} • Armada <strong>${d.fleetId}</strong> • <span style="background:#0056A3;color:#FFFFFF;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">${corridor.name}</span>
            </p>
            <p style="font-size:11.5px;color:#5B6776;margin-top:3px">
              ${d.online ? 'Lokasimu dibagikan ke penumpang secara real-time' : 'Aktifkan status Online untuk membagikan lokasi armada'}
            </p>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:12px">
          <div style="display:flex;align-items:center;gap:8px;background:#FFFFFF;border:1px solid #E5E7EB;padding:8px 14px;border-radius:10px">
            <span style="font-size:12.5px;font-weight:700;color:#0F1B2D">${d.online ? 'Online' : 'Offline'}</span>
            <button class="toggle-switch ${d.online ? 'on' : ''}" data-action="driver-toggle-online" aria-label="Toggle Online"></button>
          </div>
          <button class="btn btn-primary" data-action="driver-start-trip">
            <i data-lucide="play"></i> ${d.tripActive ? 'Lanjutkan Perjalanan' : 'Mulai Perjalanan'}
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon blue"><i data-lucide="bus-front"></i></div>
          <div>
            <div class="kpi-val">${d.fleetId}</div>
            <div class="kpi-label">Armada Bertugas • Plat B 1866 AA</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green"><i data-lucide="route"></i></div>
          <div>
            <div class="kpi-val">${state.driverHistory.length} Trip</div>
            <div class="kpi-label">Perjalanan Selesai</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber"><i data-lucide="gauge"></i></div>
          <div>
            <div class="kpi-val">${d.roadCondition}</div>
            <div class="kpi-label">Kondisi Jalan Dilaporkan</div>
          </div>
        </div>
      </div>

      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Pengumuman Admin</h2>
            <span class="tag-pill blue">${state.announcements.length} Aktif</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${state.announcements.map((a) => `
              <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:#FFFFFF;border:1px solid #E9EDF2">
                <div style="width:40px;height:40px;border-radius:8px;background:#0056A3;color:#FFFFFF;display:grid;place-items:center;flex-shrink:0">
                  <i data-lucide="bell" style="width:19px;height:19px"></i>
                </div>
                <div style="flex:1;min-width:0">
                  <strong style="font-size:13.5px;color:#0F1B2D">${a.title}</strong>
                  <div style="font-size:11.5px;color:#5B6776;margin-top:3px;line-height:1.4">
                    ${a.time} • ${a.body}
                  </div>
                </div>
                <i data-lucide="chevron-right" style="width:16px;height:16px;color:#0056A3;flex-shrink:0"></i>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Ringkasan Koridor ${corridor.code}</h2>
            <button class="btn btn-sm btn-secondary" data-action="go-tab" data-tab="driver-trip">Buka Perjalanan</button>
          </div>
          <div class="timeline-list">
            ${corridor.stops.map((s, idx) => `
              <div class="timeline-item ${idx === d.currentStopIdx ? 'active' : ''}">
                <div class="timeline-node"></div>
                <div class="timeline-card">
                  <div class="timeline-stop-name">
                    <span>${s.name}</span>
                    <span style="font-size:11px;color:var(--tt-text-muted)">${idx < d.currentStopIdx ? 'Selesai' : idx === d.currentStopIdx ? 'Tujuan Berikutnya' : s.code}</span>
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

function renderDriverTrip() {
  const d = state.driverState;
  const corridor = state.corridors.find((c) => c.id === d.corridorId) || state.corridors[0];
  const nextStop = corridor.stops[Math.min(d.currentStopIdx, corridor.stops.length - 1)];
  const conditions = ['Lancar', 'Padat', 'Macet'];

  return `
    <div class="dashboard-container">
      <div class="figma-route-blue" style="padding:20px 24px;cursor:default">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px">
          <div>
            <h1 style="font-size:22px;font-weight:800;color:#FFFFFF">${corridor.name}</h1>
            <p style="font-size:12.5px;color:rgba(255,255,255,0.9);margin-top:2px">${corridor.direction}</p>
          </div>
          <div style="text-align:right">
            <div id="driver-trip-timer" style="font-size:28px;font-weight:800;color:#FFFFFF;font-variant-numeric:tabular-nums">${formatTimer(d.tripSeconds)}</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.85)">Waktu jalan</div>
          </div>
        </div>
      </div>

      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Progres Halte (${d.currentStopIdx + 1}/${corridor.stops.length})</h2>
            <span class="tag-pill ${d.tripActive ? 'green' : 'amber'}">${d.tripActive ? 'Aktif' : 'Standby'}</span>
          </div>

          <div class="timeline-list" style="margin-bottom:16px">
            ${corridor.stops.map((s, idx) => `
              <div class="timeline-item ${idx === d.currentStopIdx ? 'active' : ''}">
                <div class="timeline-node" style="${idx < d.currentStopIdx ? 'background:var(--tt-green);border-color:var(--tt-green)' : ''}"></div>
                <div class="timeline-card">
                  <div class="timeline-stop-name">
                    <span>${s.name}</span>
                    <span class="tag-pill ${idx < d.currentStopIdx ? 'green' : idx === d.currentStopIdx ? 'blue' : ''}" style="${idx > d.currentStopIdx ? 'color:var(--tt-text-muted)' : ''}">
                      ${idx < d.currentStopIdx ? 'Dilewati' : idx === d.currentStopIdx ? 'Berikutnya' : 'Menunggu'}
                    </span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${d.tripActive ? `
              <button class="btn btn-primary" style="flex:1" data-action="driver-arrive-stop">
                <i data-lucide="check-circle-2"></i> Tiba di ${nextStop.name}
              </button>
              <button class="btn btn-danger" data-action="driver-end-trip">
                <i data-lucide="square"></i> Akhiri Perjalanan
              </button>
            ` : `
              <button class="btn btn-primary btn-block" data-action="driver-start-trip">
                <i data-lucide="play"></i> Mulai Perjalanan Sekarang
              </button>
            `}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="surface-card">
            <div class="surface-card-header">
              <h2 class="surface-card-title">Kondisi Jalan</h2>
              <span style="font-size:12px;color:var(--tt-text-muted)">Tampil real-time ke penumpang</span>
            </div>
            <div class="chip-group">
              ${conditions.map((c) => `
                <button class="choice-chip ${d.roadCondition === c ? 'active' : ''}" data-action="driver-set-condition" data-value="${c}">${c}</button>
              `).join('')}
            </div>
          </div>

          <div class="surface-card">
            <div class="surface-card-header">
              <h2 class="surface-card-title">Lapor Kendala Cepat</h2>
            </div>
            <p style="font-size:13px;color:var(--tt-text-muted);margin-bottom:12px">
              Laporkan kendala teknis kendaraan, penutupan jalan, atau kemacetan parah langsung ke Admin TransTrack.
            </p>
            <button class="btn btn-outline btn-block" data-action="go-tab" data-tab="driver-report">
              <i data-lucide="alert-triangle"></i> Buka Form Lapor Kendala
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderDriverHistory() {
  return `
    <div class="dashboard-container">
      <div class="surface-card">
        <div class="surface-card-header">
          <div>
            <h2 class="surface-card-title">Riwayat Perjalanan</h2>
            <p style="font-size:12.5px;color:var(--tt-text-muted)">Rekap trip harian supir ${state.driverState.name} (${state.driverState.driverId})</p>
          </div>
          <span class="tag-pill blue">${state.driverHistory.length} Perjalanan</span>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>ID Trip</th>
              <th>Koridor</th>
              <th>Waktu</th>
              <th>Durasi</th>
              <th>Kondisi Jalan</th>
              <th>Est. Penumpang</th>
            </tr>
          </thead>
          <tbody>
            ${state.driverHistory.map((h) => `
              <tr>
                <td><strong>${h.id}</strong></td>
                <td>${h.route}</td>
                <td>${h.date}</td>
                <td><strong>${h.duration}</strong></td>
                <td><span class="tag-pill ${h.condition === 'Lancar' ? 'green' : h.condition === 'Padat' ? 'amber' : 'red'}">${h.condition}</span></td>
                <td>${h.passengers} org</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderDriverReport() {
  const types = ['Kendaraan Bermasalah', 'Jalan ditutup', 'Macet parah', 'Kecelakaan', 'Lainnya'];
  const driverReports = state.reports.filter((r) => r.reporterRole === 'Supir');

  return `
    <div class="dashboard-container">
      <div class="dash-grid-2">
        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Lapor Masalah (Supir)</h2>
            <span class="tag-pill blue">${state.driverState.fleetId} • Dago - Kalapa</span>
          </div>
          <form id="driver-report-form" style="display:flex;flex-direction:column;gap:14px">
            <div class="form-group">
              <label class="form-label">Jenis Laporan</label>
              <div class="chip-group">
                ${types.map((t) => `
                  <button type="button" class="choice-chip ${state.driverState.reportType === t ? 'active' : ''}" data-action="driver-set-report-type" data-value="${t}">${t}</button>
                `).join('')}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="driver-report-desc">Deskripsi Kendala</label>
              <textarea id="driver-report-desc" class="form-textarea" placeholder="Jelaskan kendala yang anda alami di lapangan..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-block">
              <i data-lucide="send"></i> Kirim Laporan ke Admin
            </button>
          </form>
        </div>

        <div class="surface-card">
          <div class="surface-card-header">
            <h2 class="surface-card-title">Riwayat Laporan Supir</h2>
            <span class="tag-pill blue">${driverReports.length} Laporan</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${driverReports.map((r) => `
              <div style="padding:12px;border:1px solid var(--tt-border);border-radius:12px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="font-size:13.5px">${r.type} — ${r.routeLabel}</strong>
                  <span class="tag-pill ${r.status === 'Selesai' ? 'green' : r.status === 'Diproses' ? 'blue' : 'amber'}">${r.status}</span>
                </div>
                <p style="font-size:12.5px;color:var(--tt-text-muted);margin-top:4px">${r.description}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderDriverProfile() {
  const d = state.driverState;
  return `
    <div class="dashboard-container" style="max-width:760px">
      <div class="surface-card">
        <div class="surface-card-header">
          <h2 class="surface-card-title">Data Diri Supir</h2>
          <span class="tag-pill green">ID ${d.driverId} • Aktif</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
          <div class="form-group">
            <label class="form-label">Nama Lengkap</label>
            <input class="form-input" value="${d.name}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input class="form-input" value="${d.email}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">No. Telp</label>
            <input class="form-input" value="${d.phone}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Nomor SIM</label>
            <input class="form-input" value="${d.sim}" readonly />
          </div>
        </div>
      </div>

      <div class="surface-card" style="display:flex;flex-direction:column;gap:14px">
        <h2 class="surface-card-title">Perjalanan & Notifikasi</h2>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:13.5px;font-weight:700">Bagikan lokasi saat bertugas</div>
            <div style="font-size:12px;color:var(--tt-text-muted)">Dibutuhkan agar armada terlacak real-time</div>
          </div>
          <button class="toggle-switch ${d.shareLocation ? 'on' : ''}" data-action="driver-toggle-share"></button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:13.5px;font-weight:700">Notifikasi dari admin</div>
            <div style="font-size:12px;color:var(--tt-text-muted)">Pengumuman dan perubahan jadwal</div>
          </div>
          <button class="toggle-switch ${d.adminNotif ? 'on' : ''}" data-action="driver-toggle-notif"></button>
        </div>
      </div>
    </div>
  `;
}
