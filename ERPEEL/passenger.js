import { getAllStops } from './data.js';
import { state, formatRp } from './state.js';

function getOccupancyTag(occupancy) {
  if (occupancy === 'Lancar') return '<span class="tag-pill green">Lancar</span>';
  if (occupancy === 'Normal') return '<span class="tag-pill blue">Normal</span>';
  return '<span class="tag-pill amber">Padat</span>';
}

function getReportStatusTag(status) {
  if (status === 'Selesai') return '<span class="tag-pill green">Selesai</span>';
  if (status === 'Diproses') return '<span class="tag-pill blue">Diproses</span>';
  if (status === 'Ditolak') return '<span class="tag-pill red">Ditolak</span>';
  return '<span class="tag-pill amber">Baru</span>';
}

export function renderPassengerPanel() {
  if (state.selectedFleetId) return renderFleetDetail();
  if (state.selectedHalteId) return renderHalteDetail();
  if (state.selectedCorridorId) return renderRouteDetail();

  switch (state.tab) {
    case 'routes':
      return renderRoutesTab();
    case 'saved':
      return renderSavedTab();
    case 'report':
      return renderReportTab();
    case 'profile':
      return renderProfileTab();
    case 'home':
    default:
      return renderHomeTab();
  }
}

function renderHomeTab() {
  // Exact Figma BERANDA screen: Search box ("Mau kemana hari ini?") + Halte Terdekat (NO admin elements)
  const nearbyCards = [
    {
      id: 'H-SUMMARECON',
      corridorId: 'K4',
      name: 'Summarecon Bandung',
      distance: '120 m dari Anda',
      walk: '2 menit jalan',
      active: true,
      lines: [
        { code: 'A1', color: '#C62828', route: 'Cileunyi - Cibiru', eta: '3 Menit' },
        { code: 'A2', color: '#F2B01E', route: 'Cibiru - Summarecon', eta: '3 Menit' },
      ],
    },
    {
      id: 'H-CIBIRU',
      corridorId: 'R5',
      name: 'Bundaran Cibiru',
      distance: '120 m dari Anda',
      walk: '2 menit jalan',
      active: false,
      lines: [
        { code: 'B1', color: '#0F766E', route: 'UNPAD Dipatiukur - Jatinangor', eta: '5 Menit' },
        { code: 'B2', color: '#15803D', route: 'Cibiru - Alun-Alun', eta: '3 Menit' },
      ],
    },
    {
      id: 'H-ALMASOEM',
      corridorId: 'R5',
      name: 'Halte Al-Masoem',
      distance: '450 m dari Anda',
      walk: '5 menit jalan',
      active: false,
      lines: [
        { code: 'R5', color: '#0F766E', route: 'UNPAD Dipatiukur - UNPAD Jatinangor', eta: '4 Menit' },
      ],
    },
  ];

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <div class="figma-search-box" data-action="go-tab" data-tab="routes" style="cursor:pointer">
        <i data-lucide="search"></i>
        <input type="text" placeholder="Mau kemana hari ini?" readonly style="cursor:pointer" />
      </div>
    </div>

    <div class="panel-body">
      <div class="section-label">
        <span style="font-size:18px;font-weight:800;color:#0F1B2D">Halte Terdekat</span>
        <button class="section-link" data-action="go-tab" data-tab="routes">Cari Rute →</button>
      </div>

      ${nearbyCards.map((h) => `
        <div class="figma-halte-card" data-action="open-halte" data-id="${h.id}" data-corridor="${h.corridorId}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <div class="figma-halte-icon"><i data-lucide="map-pin" style="width:18px;height:18px"></i></div>
              <div style="min-width:0">
                <div style="font-size:15px;font-weight:800;color:#000000">${h.name}</div>
                <div style="display:flex;align-items:center;gap:7px;margin-top:3px;flex-wrap:wrap">
                  <span style="font-size:11px;color:#5B6776;font-weight:600">${h.distance}</span>
                  <span class="figma-walk-pill">${h.walk}</span>
                </div>
              </div>
            </div>
            <div class="figma-chevron-circle"><i data-lucide="chevron-right" style="width:16px;height:16px"></i></div>
          </div>

          <div class="halte-arrivals">
            ${h.lines.map((ln) => `
              <div class="figma-arrival-row">
                <div class="arrival-row-left">
                  <span class="figma-line-pill" style="background:${ln.color}">${ln.code}</span>
                  <span style="font-weight:600;color:#000000">${ln.route}</span>
                </div>
                <span style="font-weight:800;color:#0056A3;white-space:nowrap">${ln.eta}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderRoutesTab() {
  const allStops = getAllStops(state.corridors);
  const stopNames = [...new Set(['Lokasi Anda (Cibiru, Bandung)', ...allStops.map((s) => s.name)])];

  let ranked = [...state.corridors].map((c, idx) => {
    const activeBus = state.fleet.find((b) => b.corridorId === c.id && b.status === 'Aktif');
    return {
      corridor: c,
      etaMin: activeBus ? activeBus.etaMin : 6 + idx * 2,
      walkM: idx === 0 ? 120 : 250 + idx * 40,
      walkMin: idx === 0 ? 2 : 3 + idx,
      live: Boolean(activeBus),
    };
  });

  if (state.plannerFilter === 'fastest') {
    ranked.sort((a, b) => a.etaMin - b.etaMin);
  } else if (state.plannerFilter === 'cheapest') {
    ranked.sort((a, b) => a.corridor.fare - b.corridor.fare);
  }

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <!-- Exact Figma RUTE: Input lokasi card -->
      <div class="figma-input-lokasi">
        <div class="lokasi-rail">
          <span class="lokasi-dot-origin"></span>
          <span class="lokasi-rail-line"></span>
          <span class="lokasi-pin-dest"><i data-lucide="map-pin"></i></span>
        </div>

        <div class="lokasi-fields">
          <div class="lokasi-row">
            <label for="planner-origin">Titik berangkat</label>
            <select id="planner-origin" data-change="planner-origin">
              ${stopNames.map((n) => `<option value="${n}" ${state.plannerOrigin === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
          <div class="lokasi-row">
            <label for="planner-dest">Tujuan</label>
            <select id="planner-dest" data-change="planner-dest">
              ${stopNames.filter((n) => n !== 'Lokasi Anda (Cibiru, Bandung)').map((n) => `<option value="${n}" ${state.plannerDest === n ? 'selected' : ''}>${n}</option>`).join('')}
            </select>
          </div>
        </div>

        <button class="figma-swap-btn" data-action="swap-planner" title="Tukar asal & tujuan">
          <i data-lucide="arrow-up-down"></i>
        </button>
      </div>
    </div>

    <div class="panel-body">
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h2 style="font-size:18px;font-weight:800;color:#0F1B2D">Pilihan Rute</h2>
          <div style="display:flex;gap:5px">
            <button class="choice-chip ${state.plannerFilter === 'fastest' ? 'active' : ''}" style="padding:4px 10px;font-size:11px;background:${state.plannerFilter === 'fastest' ? '#0056A3' : '#F3F8FF'};color:${state.plannerFilter === 'fastest' ? '#FFFFFF' : '#0056A3'};border-color:#DCEAFB" data-action="set-planner-filter" data-value="fastest">Tercepat</button>
            <button class="choice-chip ${state.plannerFilter === 'cheapest' ? 'active' : ''}" style="padding:4px 10px;font-size:11px;background:${state.plannerFilter === 'cheapest' ? '#0056A3' : '#F3F8FF'};color:${state.plannerFilter === 'cheapest' ? '#FFFFFF' : '#0056A3'};border-color:#DCEAFB" data-action="set-planner-filter" data-value="cheapest">Termurah</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#5B6776;margin-top:4px;font-weight:600">
          <i data-lucide="check-circle-2" style="width:13px;height:13px"></i>
          <span>Rekomendasi • Paling Cepat ke ${state.plannerDest}</span>
        </div>
      </div>

      ${ranked.map((item) => `
        <div class="figma-route-blue" data-action="open-corridor" data-id="${item.corridor.id}">
          <div class="figma-route-top">
            <div class="route-left">
              <div class="figma-white-badge">${item.corridor.code}</div>
              <div>
                <div style="font-size:15px;font-weight:800;color:#FFFFFF;line-height:1.25">${item.corridor.name}</div>
                <div style="font-size:11.5px;color:rgba(255,255,255,0.88);margin-top:2px">
                  ${item.corridor.direction} • ${formatRp(item.corridor.fare)}
                </div>
              </div>
            </div>
            <div class="eta-block">
              <div style="font-size:15px;font-weight:800;color:#FFFFFF">${item.etaMin} Menit</div>
              <div class="figma-live-indicator">${item.live ? 'Terlacak langsung' : 'Perkiraan'}</div>
            </div>
          </div>

          <div class="figma-route-expand">
            <div class="figma-route-expand-inner">
              <div class="figma-route-divider"></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                <div style="display:flex;flex-direction:column;gap:3px;font-size:11px;color:#FFFFFF">
                  <span style="display:inline-flex;align-items:center;gap:5px;font-weight:600">
                    <i data-lucide="footprints" style="width:13px;height:13px"></i> ${item.walkM} m • ${item.walkMin} Menit jalan
                  </span>
                  <span style="opacity:0.9">Tarif mulai dari ${formatRp(item.corridor.fare)}</span>
                </div>
                <span class="figma-lihat-btn">Lihat Lengkap <i data-lucide="arrow-up-right" style="width:14px;height:14px"></i></span>
              </div>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderRouteDetail() {
  const corridor = state.corridors.find((c) => c.id === state.selectedCorridorId);
  if (!corridor) return renderRoutesTab();

  const isSaved = state.savedRouteIds.includes(corridor.id);
  const activeBuses = state.fleet.filter((b) => b.corridorId === corridor.id && b.status === 'Aktif');
  const nearestBus = activeBuses[0];
  const firstStop = corridor.stops[0]?.name || 'Titik awal';
  const lastStop = corridor.stops[corridor.stops.length - 1]?.name || 'Tujuan akhir';

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
        <button class="back-btn" style="margin-bottom:0;background:#EBF5FE;padding:6px 10px" data-action="close-detail"><i data-lucide="arrow-left"></i> Kembali</button>
        <button class="btn btn-sm ${isSaved ? 'btn-primary' : 'btn-secondary'}" data-action="toggle-save-route" data-id="${corridor.id}">
          <i data-lucide="bookmark"></i> ${isSaved ? 'Tersimpan' : 'Simpan'}
        </button>
      </div>

      <!-- Exact Figma DETAIL RUTE solid #0056A3 header banner -->
      <div class="figma-route-blue" style="cursor:default">
        <div class="figma-route-top">
          <div>
            <div style="font-size:17px;font-weight:800;color:#FFFFFF">Route - ${corridor.code}</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.9);margin-top:3px">↳ Operasional: ${corridor.hours} • ${formatRp(corridor.fare)}</div>
            <div style="font-size:11.5px;color:#DCEAFB;margin-top:2px;font-weight:600">${corridor.name}</div>
          </div>
          <div class="figma-white-badge" style="width:42px;height:42px;font-size:16px">${corridor.code}</div>
        </div>
      </div>
    </div>

    <div class="panel-body">
      <div class="figma-input-lokasi" style="padding:8px 12px">
        <div class="lokasi-rail">
          <span class="lokasi-dot-origin"></span>
          <span class="lokasi-rail-line"></span>
          <span class="lokasi-pin-dest"><i data-lucide="map-pin"></i></span>
        </div>
        <div class="lokasi-fields">
          <div class="lokasi-row" style="padding-right:8px">
            <label>Titik berangkat</label>
            <div style="font-size:13px;font-weight:700;color:#0056A3">${firstStop}</div>
          </div>
          <div class="lokasi-row" style="padding-right:8px">
            <label>Tujuan</label>
            <div style="font-size:13px;font-weight:700;color:#0056A3">${lastStop}</div>
          </div>
        </div>
      </div>

      <div class="figma-stops-box">
        <div class="section-label" style="margin-bottom:10px;padding:0 4px">
          <span style="color:#003B5C">Urutan Halte (${corridor.stops.length} Halte)</span>
          <span style="font-size:11px;color:#5B6776">Ketuk halte untuk detail</span>
        </div>

        <div class="timeline-list">
          ${corridor.stops.map((stop, idx) => {
            const isExpanded = state.expandedStopId === stop.id;
            return `
              <div class="timeline-item ${isExpanded ? 'active' : ''}" data-action="expand-stop" data-id="${stop.id}">
                <div class="timeline-node" style="border-color:#0056A3;${isExpanded ? 'background:#0056A3' : ''}"></div>
                <div class="timeline-card" style="${isExpanded ? 'background:#FFFFFF;border-color:#0056A3' : ''}">
                  <div class="timeline-stop-name" style="color:#003B5C">
                    <span>${stop.name}</span>
                    <span style="font-size:11px;font-weight:700;color:#5B6776">${stop.code}</span>
                  </div>
                  ${isExpanded ? `
                    <div class="timeline-expand">
                      <div style="font-size:11.5px;color:#5B6776;font-weight:600">
                        Halte ${idx + 1} dari ${corridor.stops.length} di Route ${corridor.code}
                      </div>
                      <div class="mini-stats-grid">
                        <div class="mini-stat">
                          <div class="mini-stat-label">Estimasi Tiba</div>
                          <div class="mini-stat-val">09.${String(30 + stop.etaMin).slice(-2)}</div>
                        </div>
                        <div class="mini-stat">
                          <div class="mini-stat-label">Dari Berangkat</div>
                          <div class="mini-stat-val">${stop.kmFromStart.toFixed(1)} km</div>
                        </div>
                        <div class="mini-stat">
                          <div class="mini-stat-label">Armada Terdekat</div>
                          <div class="mini-stat-val">${nearestBus ? `${nearestBus.badge} - ${nearestBus.etaMin} mnt` : '5 mnt'}</div>
                        </div>
                      </div>
                      <button class="btn btn-primary btn-sm btn-block" data-action="open-halte" data-id="${stop.id}" data-corridor="${corridor.id}">
                        Lihat Detail <i data-lucide="chevron-right"></i>
                      </button>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderHalteDetail() {
  const allStops = getAllStops(state.corridors);
  const stop = allStops.find((s) => s.id === state.selectedHalteId);
  if (!stop) return renderHomeTab();

  const isSaved = state.savedStopIds.includes(stop.id);
  const buses = state.fleet.filter((b) => b.corridorId === stop.corridorId && b.status === 'Aktif');

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <button class="back-btn" style="margin-bottom:0;background:#EBF5FE;padding:6px 10px" data-action="close-halte"><i data-lucide="arrow-left"></i></button>
        <h1 class="panel-title" style="font-size:18px;color:#0F1B2D">Detail Halte</h1>
      </div>

      <!-- Exact Figma DETAIL HALTE solid #0056A3 card -->
      <div class="figma-route-blue" style="cursor:default">
        <div class="figma-route-top">
          <div class="route-left">
            <div class="figma-white-badge" style="width:45px;height:45px;font-size:18px">${stop.code}</div>
            <div>
              <div style="font-size:16px;font-weight:800;color:#FFFFFF">${stop.name}</div>
              <div style="font-size:11.5px;color:rgba(255,255,255,0.9);margin-top:2px">Halte ke ${stop.stopOrder} dari ${stop.totalStops} di Rute ${stop.corridorCode}</div>
            </div>
          </div>
          <div class="eta-block">
            <div style="font-size:16px;font-weight:800;color:#FFFFFF">9.49</div>
            <div style="font-size:10.5px;color:rgba(255,255,255,0.88)">Estimasi Tiba</div>
          </div>
        </div>
        <div class="figma-route-divider"></div>
        <div style="font-size:11.5px;color:#FFFFFF;font-weight:600">${stop.kmFromStart.toFixed(1)} km dari titik berangkat</div>
      </div>
    </div>

    <div class="panel-body">
      <div class="section-label">
        <span>Anda menuju halte ini</span>
        <span style="font-size:11px;color:#5B6776">Ketuk armada yang akan kamu naiki</span>
      </div>

      ${buses.map((bus, idx) => `
        <div class="figma-halte-card" data-action="open-fleet" data-id="${bus.id}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <span class="figma-line-pill" style="height:34px;min-width:42px;font-size:13px;background:${idx === 0 ? '#C62828' : '#F2B01E'}">${bus.badge}</span>
              <div>
                <div style="font-size:13.5px;font-weight:800;color:#0F1B2D">${bus.routeName}</div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:3px">
                  <span class="tag-pill ${bus.punctuality === 'Tepat Waktu' ? 'green' : 'amber'}">${bus.punctuality}</span>
                  ${idx === 0 ? '<span class="tag-pill blue">Terdekat</span>' : ''}
                </div>
              </div>
            </div>
            <div style="text-align:right">
              <div style="font-size:15px;font-weight:800;color:#0056A3">${bus.etaMin} mnt</div>
              <div style="font-size:11px;color:#5B6776">9.49</div>
            </div>
          </div>
        </div>
      `).join('')}

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
        ${buses[0] ? `
          <button class="btn btn-primary btn-block" data-action="open-fleet" data-id="${buses[0].id}">
            Lihat detail armada terpilih <i data-lucide="chevron-right"></i>
          </button>
        ` : ''}
        <button class="btn btn-block" style="background:#FFFFFF;border:1.5px solid #0F1B2D;color:#0F1B2D" data-action="toggle-save-stop" data-id="${stop.id}">
          <i data-lucide="bookmark"></i> ${isSaved ? 'Halte Tersimpan' : 'Simpan Halte'}
        </button>
        <button style="font-size:12px;color:#1F2937;font-weight:600;padding:6px;text-align:center" data-action="go-report-with" data-corridor="${stop.corridorId}">
          Ada kendala? <span style="color:#0056A3;text-decoration:underline">Lapor masalah</span>
        </button>
      </div>
    </div>
  `;
}

function renderFleetDetail() {
  const bus = state.fleet.find((b) => b.id === state.selectedFleetId);
  if (!bus) return renderHomeTab();
  const corridor = state.corridors.find((c) => c.id === bus.corridorId);

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <button class="back-btn" style="margin-bottom:0;background:#EBF5FE;padding:6px 10px" data-action="close-fleet"><i data-lucide="arrow-left"></i></button>
        <h1 class="panel-title" style="font-size:18px;color:#0F1B2D">Detail Armada</h1>
      </div>

      <!-- Exact Figma DETAIL ARMADA (Pengguna) solid #0056A3 card -->
      <div class="figma-route-blue" style="cursor:default">
        <div class="figma-route-top">
          <div class="route-left">
            <div class="figma-white-badge" style="width:45px;height:45px;font-size:18px">${bus.badge}</div>
            <div>
              <div style="font-size:16px;font-weight:800;color:#FFFFFF">${bus.routeName}</div>
              <div style="font-size:11.5px;color:rgba(255,255,255,0.9);margin-top:2px">↳ ${corridor ? corridor.direction : ''}</div>
            </div>
          </div>
          <div class="eta-block">
            <div style="font-size:16px;font-weight:800;color:#FFFFFF">${bus.etaMin} Menit</div>
            <div class="figma-live-indicator">Terlacak langsung</div>
          </div>
        </div>
        <div class="figma-route-divider"></div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;color:#FFFFFF">
          <span>${bus.busType}</span>
          <span>Plat ${bus.plate}</span>
        </div>
      </div>
    </div>

    <div class="panel-body">
      <div style="background:#F3F8FF;border:1px solid #E9EDF2;border-radius:12px;padding:18px 14px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center">
        <div>
          <div style="font-size:17px;font-weight:800;color:#0056A3">09.30</div>
          <div style="font-size:11px;color:#5B6776;margin-top:2px">Estimasi tiba</div>
        </div>
        <div>
          <div style="font-size:17px;font-weight:800;color:#0056A3">${formatRp(corridor ? corridor.fare : 5000)}</div>
          <div style="font-size:11px;color:#5B6776;margin-top:2px">Tarif</div>
        </div>
        <div>
          <div style="font-size:17px;font-weight:800;color:#0056A3">1,2 km</div>
          <div style="font-size:11px;color:#5B6776;margin-top:2px">Jarak</div>
        </div>
      </div>

      <div>
        <div style="font-size:13.5px;font-weight:800;color:#0F1B2D;margin-bottom:8px">Fasilitas</div>
        <div class="chip-group">
          <span style="padding:5px 12px;border-radius:8px;background:#F8FAFC;border:1px solid #E9EDF2;font-size:12px;font-weight:600;color:#0F1B2D">Kursi Prioritas</span>
        </div>
      </div>
    </div>
  `;
}

function renderSavedTab() {
  const savedRoutes = state.corridors.filter((c) => state.savedRouteIds.includes(c.id));
  const savedStops = getAllStops(state.corridors).filter((s) => state.savedStopIds.includes(s.id));

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <h1 class="panel-title">Tersimpan</h1>
      <div class="chip-group" style="margin-top:12px">
        <button class="choice-chip ${state.savedSubTab === 'routes' ? 'active' : ''}" data-action="set-saved-subtab" data-value="routes">Rute</button>
        <button class="choice-chip ${state.savedSubTab === 'stops' ? 'active' : ''}" data-action="set-saved-subtab" data-value="stops">Halte</button>
      </div>
    </div>

    <div class="panel-body">
      ${state.savedSubTab === 'routes' ? (
        savedRoutes.length ? savedRoutes.map((c) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:#F3F8FF;border:1px solid #E9EDF2;border-radius:10px;cursor:pointer" data-action="open-corridor" data-id="${c.id}">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <i data-lucide="star" style="width:16px;height:16px;color:#F2B01E;fill:#F2B01E;flex-shrink:0"></i>
              <div style="min-width:0">
                <div style="font-size:13.5px;font-weight:800;color:#0F1B2D">${c.name}</div>
                <div style="font-size:11.5px;color:#5B6776">Rute favorit - 3 Menit</div>
              </div>
            </div>
            <button class="icon-btn" data-action="toggle-save-route" data-id="${c.id}" style="width:30px;height:30px;color:#BF514C;background:#FFFFFF">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        `).join('') : '<p style="text-align:center;color:var(--tt-text-muted);padding:24px 0">Belum ada rute tersimpan.</p>'
      ) : (
        savedStops.length ? savedStops.map((s) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:#F3F8FF;border:1px solid #E9EDF2;border-radius:10px;cursor:pointer" data-action="open-halte" data-id="${s.id}" data-corridor="${s.corridorId}">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              <i data-lucide="star" style="width:16px;height:16px;color:#F2B01E;fill:#F2B01E;flex-shrink:0"></i>
              <div style="min-width:0">
                <div style="font-size:13.5px;font-weight:800;color:#0F1B2D">${s.name}</div>
                <div style="font-size:11.5px;color:#5B6776">Halte favorit • Rute ${s.corridorCode}</div>
              </div>
            </div>
            <button class="icon-btn" data-action="toggle-save-stop" data-id="${s.id}" style="width:30px;height:30px;color:#BF514C;background:#FFFFFF">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        `).join('') : '<p style="text-align:center;color:var(--tt-text-muted);padding:24px 0">Belum ada halte tersimpan.</p>'
      )}
    </div>
  `;
}

function renderReportTab() {
  const types = ['Armada Telat', 'Penuh Sesak', 'Rute Salah', 'Lainnya'];
  const myReports = state.reports.filter((r) => r.reporterRole === 'Pengguna');

  return `
    <div class="panel-header" style="background:#FFFFFF">
      <div style="display:flex;align-items:center;gap:10px">
        <button class="back-btn" style="margin-bottom:0;background:#EBF5FE;padding:6px 10px" data-action="go-tab" data-tab="home"><i data-lucide="arrow-left"></i></button>
        <h1 class="panel-title">${state.reportSubTab === 'form' ? 'Lapor Masalah' : 'Riwayat Laporan'}</h1>
      </div>
    </div>

    <div class="panel-body">
      ${state.reportSubTab === 'form' ? `
        <form id="passenger-report-form" style="display:flex;flex-direction:column;gap:14px">
          <div class="form-group">
            <label class="form-label">Jenis Laporan</label>
            <div class="chip-group">
              ${types.map((t) => `
                <button type="button" class="choice-chip ${state.reportType === t ? 'active' : ''}" data-action="set-report-type" data-value="${t}">${t}</button>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="report-fleet">Armada</label>
            <select id="report-fleet" class="form-select" style="background:#F3F8FF;border-color:#E5E7EB" required>
              ${state.fleet.map((f) => `<option value="${f.code}">${f.badge} - ${f.routeName}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="report-desc">Deskripsi</label>
            <textarea id="report-desc" class="form-textarea" style="background:#F3F8FF;border-color:#E5E7EB" placeholder="Ceritakan kendala yang kamu alami..." required></textarea>
          </div>

          <button type="submit" class="btn btn-primary btn-block">Kirim Laporan</button>
          <button type="button" class="btn btn-block" style="background:#FFFFFF;color:#0F1B2D;font-weight:700" data-action="set-report-subtab" data-value="history">
            Lihat riwayat laporan
          </button>
        </form>
      ` : `
        <div style="display:flex;flex-direction:column;gap:10px">
          ${myReports.map((r) => {
            const stColor = r.status === 'Selesai' ? '#15803D' : r.status === 'Ditolak' ? '#C62828' : '#F2B01E';
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;background:#F3F8FF;border:1px solid #E5E7EB;border-radius:10px">
                <div style="font-size:13px;font-weight:700;color:#0F1B2D">${r.type} - ${r.routeLabel}</div>
                <span style="font-size:12.5px;font-weight:800;color:${stColor};white-space:nowrap">${r.status}</span>
              </div>
            `;
          }).join('')}
          <button class="btn btn-primary btn-block" style="margin-top:6px" data-action="set-report-subtab" data-value="form">
            + Buat Laporan Baru
          </button>
        </div>
      `}
    </div>
  `;
}

function renderProfileTab() {
  const p = state.passengerProfile;
  return `
    <div class="panel-header" style="background:#FFFFFF">
      <h1 class="panel-title">Akun</h1>
      <p class="panel-subtitle">Teman Perjalananmu di Bandung</p>
    </div>

    <div class="panel-body">
      <!-- Exact Figma PROFIL card (#F3F8FF + #E9EDF2 + #0056A3 avatar) -->
      <div style="background:#F3F8FF;border:1px solid #E9EDF2;border-radius:10px;padding:16px">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="avatar-circle" style="width:44px;height:44px;font-size:16px;background:#0056A3;color:#FFFFFF">${p.initials}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:15px;font-weight:800;color:#0F1B2D">${p.name}</div>
            <div style="font-size:11.5px;color:#1F2937">${p.email}</div>
          </div>
        </div>
        <div style="height:1px;background:#E5E7EB;margin:12px 0 10px"></div>
        <button style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#0F1B2D" data-action="open-edit-profile">
          <i data-lucide="pencil" style="width:13px;height:13px;color:#0056A3"></i> Edit profil
        </button>
      </div>

      <div class="section-label"><span>Pengaturan akun</span></div>
      <div style="border:1px solid #E9EDF2;border-radius:10px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;background:#F8FAFC">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:34px;height:34px;border-radius:10px;background:#EBF5FE;color:#0056A3;display:grid;place-items:center">
            <i data-lucide="shield" style="width:16px;height:16px"></i>
          </div>
          <div>
            <div style="font-size:13px;font-weight:700;color:#0F1B2D">Keamanan & privasi</div>
            <div style="font-size:11px;color:#5B6776">Kelola kata sandi dan izin lokasi</div>
          </div>
        </div>
        <button type="button" class="settings-row-btn" data-action="open-security-modal">
          <div class="settings-row-left">
          <i data-lucide="chevron-right" class="settings-chevron"></i>
        </button>
      </div> 

      <div class="section-label"><span>Perjalanan & notifikasi</span></div>
      <div style="border:1px solid #E9EDF2;border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:12px;background:#FFFFFF">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:34px;height:34px;border-radius:10px;background:#EBF5FE;color:#0056A3;display:grid;place-items:center">
            <i data-lucide="sliders-horizontal" style="width:16px;height:16px"></i>
          </div>
          <div>
            <div style="font-size:13px;font-weight:700;color:#0F1B2D">Preferensi perjalanan</div>
            <div style="font-size:11px;color:#5B6776">${p.preference}</div>
          </div>
        </div>
        <div style="height:1px;background:#E5E7EB"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:34px;height:34px;border-radius:10px;background:#EBF5FE;color:#0056A3;display:grid;place-items:center">
              <i data-lucide="bell" style="width:16px;height:16px"></i>
            </div>
            <div>
              <div style="font-size:13px;font-weight:700;color:#0F1B2D">Notifikasi perjalanan</div>
              <div style="font-size:11px;color:#5B6776">Pengingat tiba dan pembaruan rute aktif</div>
            </div>
          </div>
          <button class="toggle-switch ${p.notificationsEnabled ? 'on' : ''}" data-action="toggle-passenger-notif" aria-label="Toggle Notifikasi"></button>
        </div>
      </div>

      <div class="section-label"><span>Informasi</span></div>
      <button style="border:1px solid #E9EDF2;border-radius:10px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;background:#FFFFFF;width:100%" data-action="open-about">
        <span style="display:flex;align-items:center;gap:12px">
          <span style="width:34px;height:34px;border-radius:10px;background:#EBF5FE;color:#0056A3;display:grid;place-items:center">
            <i data-lucide="info" style="width:16px;height:16px"></i>
          </span>
          <span style="font-size:13px;font-weight:700;color:#0F1B2D">Tentang TransTrack</span>
        </span>
        <i data-lucide="chevron-right" style="width:16px;height:16px;color:#0056A3"></i>
      </button>

      <!-- Exact Figma Keluar Akun button (#EFDCD9 fill + #BF514C border & text) -->
      <button class="btn btn-danger btn-block" data-action="logout">
        <i data-lucide="log-out"></i> Keluar Akun
      </button>
    </div>
  `;
}
