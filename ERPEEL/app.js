import { getAllStops } from './data.js';
import { state, subscribe, notify, formatTimer, saveStateToStorage, loadStateFromStorage } from './state.js';
import {
  initMap,
  invalidateMapSize,
  renderMapCorridorsAndStops,
  renderMapBuses,
  panToStop,
  panToCorridor,
  panToBus,
  centerOnUser,
  fitAllCorridors,
} from './map.js';
import { renderAuthScreen } from './auth.js';
import { renderPassengerPanel } from './passenger.js';
import { renderDriverDashboard } from './driver.js';
import { renderAdminDashboard } from './admin.js';
import {
  openAboutModal,
  openEditProfileModal,
  openAddFleetModal,
  openAddRouteModal,
  closeModal,
  showToast,
  openSecurityModal, 
  openChangePasswordModal,
} from './modals.js';

// Strict per-role navigation matching TransTrack.fig exactly
const NAV_CONFIG = {
  passenger: [
    { id: 'home', label: 'Beranda', icon: 'home' },
    { id: 'routes', label: 'Rute', icon: 'route' },
    { id: 'saved', label: 'Tersimpan', icon: 'bookmark' },
    { id: 'profile', label: 'Profil', icon: 'user' },
  ],
  driver: [
    { id: 'driver-home', label: 'Beranda', icon: 'home' },
    { id: 'driver-trip', label: 'Perjalanan', icon: 'navigation' },
    { id: 'driver-history', label: 'Riwayat', icon: 'clock' },
    { id: 'driver-profile', label: 'Profil', icon: 'user' },
  ],
  admin: [
    { id: 'admin-home', label: 'Beranda', icon: 'home' },
    { id: 'admin-fleet', label: 'Armada', icon: 'bus' },
    { id: 'admin-routes', label: 'Rute', icon: 'route' },
    { id: 'admin-reports', label: 'Laporan', icon: 'inbox' },
    { id: 'admin-accounts', label: 'Profil', icon: 'user' },
  ],
};

function renderNavigation() {
  const items = NAV_CONFIG[state.role] || NAV_CONFIG.passenger;
  const newReportCount = state.reports.filter((r) => r.status === 'Baru').length;

  const primaryNav = document.getElementById('primary-nav');
  const mobileNav = document.getElementById('mobile-nav');

  const buildTabHtml = (item, isMobile) => {
    const active = state.tab === item.id ? 'active' : '';
    const badge =
      !isMobile && item.id === 'admin-reports' && newReportCount > 0
        ? `<span class="badge-count">${newReportCount}</span>`
        : '';
    return `
      <button class="${isMobile ? 'mobile-nav-btn' : 'nav-tab'} ${active}" data-action="go-tab" data-tab="${item.id}">
        <i data-lucide="${item.icon}"></i>
        <span>${item.label}</span>
        ${badge}
      </button>
    `;
  };

  if (primaryNav) primaryNav.innerHTML = items.map((i) => buildTabHtml(i, false)).join('');
  if (mobileNav) mobileNav.innerHTML = items.map((i) => buildTabHtml(i, true)).join('');

  // Role switcher highlight
  document.querySelectorAll('.role-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.role === state.role);
  });

  // Header user identity + Figma SUPIR / ADMIN badge
  const avatarEl = document.getElementById('header-avatar');
  const nameEl = document.getElementById('header-user-name');
  const roleEl = document.getElementById('header-user-role');
  const roleBadgeEl = document.getElementById('header-role-badge');
  if (state.role === 'passenger') {
    avatarEl.textContent = state.passengerProfile.initials;
    nameEl.textContent = state.passengerProfile.name;
    roleEl.textContent = 'Penumpang';
    roleBadgeEl?.classList.add('hidden');
  } else if (state.role === 'driver') {
    avatarEl.textContent = state.driverState.initials;
    nameEl.textContent = state.driverState.name;
    roleEl.textContent = `Supir • ${state.driverState.fleetId}`;
    if (roleBadgeEl) {
      roleBadgeEl.textContent = 'SUPIR';
      roleBadgeEl.classList.remove('hidden');
    }
  } else {
    avatarEl.textContent = 'AD';
    nameEl.textContent = 'Admin TransTrack';
    roleEl.textContent = 'Operator Bandung';
    if (roleBadgeEl) {
      roleBadgeEl.textContent = 'ADMIN';
      roleBadgeEl.classList.remove('hidden');
    }
  }
}

function renderMapCorridorChips() {
  const container = document.getElementById('map-corridor-chips');
  if (!container) return;

  const allBtn = `
    <button class="map-corridor-pill ${state.mapFilterCorridor === 'ALL' ? 'active' : ''}" data-action="map-filter-corridor" data-id="ALL">
      Semua Koridor
    </button>
  `;
  const corridorBtns = state.corridors
    .map(
      (c) => `
      <button class="map-corridor-pill ${state.mapFilterCorridor === c.id ? 'active' : ''}" data-action="map-filter-corridor" data-id="${c.id}">
        <span class="swatch" style="background:${c.color}"></span>
        ${c.code}
      </button>
    `
    )
    .join('');

  container.innerHTML = allBtn + corridorBtns;
}

let mapInitialized = false;

function ensureMapInitialized() {
  if (mapInitialized) return;
  mapInitialized = true;
  initMap({
    onSelectStop: (stopId, corridorId) => {
      if (state.role !== 'passenger') return;
      state.selectedHalteId = stopId;
      state.selectedCorridorId = corridorId;
      state.selectedFleetId = null;
      notify();
      panToStop(stopId);
    },
    onSelectBus: (fleetId) => {
      if (state.role !== 'passenger') return;
      state.selectedFleetId = fleetId;
      notify();
      panToBus(fleetId);
    },
    onSelectCorridor: (corridorId) => {
      if (state.role !== 'passenger') return;
      state.selectedCorridorId = corridorId;
      state.selectedHalteId = null;
      state.selectedFleetId = null;
      notify();
      panToCorridor(corridorId);
    },
  });
}

function renderWorkspace() {
  const authRoot = document.getElementById('auth-root');
  const appShell = document.getElementById('app');

  if (!state.authenticated) {
    authRoot.classList.remove('hidden');
    appShell.classList.add('hidden');
    authRoot.innerHTML = renderAuthScreen();
    if (window.lucide) window.lucide.createIcons();
    if (state.authStep === 'otp') {
      requestAnimationFrame(() => document.querySelector('.otp-box')?.focus());
    }
    return;
  }

  authRoot.classList.add('hidden');
  appShell.classList.remove('hidden');

  const sidePanel = document.getElementById('side-panel');
  const mapSection = document.getElementById('map-section');
  const dashSection = document.getElementById('dashboard-section');

  if (state.role === 'passenger') {
    sidePanel.classList.remove('hidden');
    mapSection.classList.remove('hidden');
    dashSection.classList.add('hidden');
    sidePanel.innerHTML = renderPassengerPanel();
    ensureMapInitialized();
    renderMapCorridorChips();
    renderMapCorridorsAndStops();
    renderMapBuses();
    invalidateMapSize();
  } else {
    sidePanel.classList.add('hidden');
    mapSection.classList.add('hidden');
    dashSection.classList.remove('hidden');
    dashSection.innerHTML = state.role === 'driver' ? renderDriverDashboard() : renderAdminDashboard();
  }

  renderNavigation();
  if (window.lucide) window.lucide.createIcons();
}

function enterRole(newRole) {
  state.authenticated = true;
  state.role = newRole;
  state.selectedCorridorId = null;
  state.selectedHalteId = null;
  state.selectedFleetId = null;
  state.expandedStopId = null;
  if (newRole === 'passenger') state.tab = 'home';
  if (newRole === 'driver') state.tab = 'driver-home';
  if (newRole === 'admin') state.tab = 'admin-home';
  notify();
}

// Event delegation for clicks
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) {
    // Close modal if clicking backdrop
    if (e.target.id === 'modal-root') closeModal();
    return;
  }

  const action = target.dataset.action;

  // Stop propagation for nested icon buttons inside cards
  if (['toggle-save-route', 'toggle-save-stop', 'admin-remove-stop'].includes(action)) {
    e.stopPropagation();
  }

  switch (action) {
    // Split-Screen Auth Flow
    case 'auth-go-step': {
      const nextStep = target.dataset.step;
      const applyStep = () => { state.authStep = nextStep; notify(); };
      window.navigateWithTransition ? window.navigateWithTransition(applyStep) : applyStep();
      break;
    }
    case 'auth-select-role': {
      const nextRole = target.dataset.role;
      const applyRole = () => { state.authRole = nextRole; state.authStep = 'login'; notify(); };
      window.navigateWithTransition ? window.navigateWithTransition(applyRole) : applyRole();
      break;
    }
    case 'resend-otp':
      window.showPopup?.({
        title: 'Kode OTP Dikirim Ulang',
        message: 'Cek kembali kotak masuk email atau SMS pada nomor yang terdaftar.',
        type: 'success',
        buttonText: 'Oke',
      });
      break;
    case 'auth-enter-role':
      enterRole(target.dataset.role);
      showToast('Selamat datang di TransTrack!', 'success');
      break;
    case 'logout':
      state.authenticated = false;
      state.authStep = 'start';
      closeModal();
      showToast('Anda telah keluar dari akun');
      notify();
      break;

    case 'go-role-home':
      enterRole(state.role);
      break;
    case 'go-role-profile':
      state.selectedCorridorId = null;
      state.selectedHalteId = null;
      state.selectedFleetId = null;
      state.tab = state.role === 'passenger' ? 'profile' : state.role === 'driver' ? 'driver-profile' : 'admin-accounts';
      notify();
      break;
    case 'go-tab':
      state.tab = target.dataset.tab;
      state.selectedCorridorId = null;
      state.selectedHalteId = null;
      state.selectedFleetId = null;
      state.expandedStopId = null;
      notify();
      break;
    case 'dismiss-banner':
      state.bannerDismissed = true;
      notify();
      break;

    // Route Planner
    case 'swap-planner': {
      const tmp = state.plannerOrigin;
      state.plannerOrigin = state.plannerDest;
      state.plannerDest = tmp === 'Lokasi Anda (Cibiru, Bandung)' ? 'UNPAD Dipatiukur' : tmp;
      notify();
      break;
    }
    case 'set-planner-filter':
      state.plannerFilter = target.dataset.value;
      notify();
      break;

    // Passenger Details
    case 'open-corridor':
      state.selectedCorridorId = target.dataset.id;
      state.selectedHalteId = null;
      state.selectedFleetId = null;
      state.expandedStopId = null;
      notify();
      panToCorridor(target.dataset.id);
      break;
    case 'expand-stop':
      state.expandedStopId = state.expandedStopId === target.dataset.id ? null : target.dataset.id;
      notify();
      if (state.expandedStopId) panToStop(target.dataset.id);
      break;
    case 'open-halte':
      state.selectedHalteId = target.dataset.id;
      if (target.dataset.corridor) state.selectedCorridorId = target.dataset.corridor;
      state.selectedFleetId = null;
      notify();
      panToStop(target.dataset.id);
      break;
    case 'open-fleet':
      state.selectedFleetId = target.dataset.id;
      notify();
      panToBus(target.dataset.id);
      break;
    case 'focus-bus-map':
      panToBus(target.dataset.id);
      showToast('Peta difokuskan ke posisi bus live');
      break;
    case 'close-detail':
      state.selectedCorridorId = null;
      state.expandedStopId = null;
      notify();
      break;
    case 'close-halte':
      state.selectedHalteId = null;
      notify();
      break;
    case 'close-fleet':
      state.selectedFleetId = null;
      notify();
      break;
    case 'open-security-modal':
      openSecurityModal();
      break;
    case 'open-change-password':
      openChangePasswordModal();
      break;
    case 'modal-toggle-location': {
      const nextVal = !state.passengerProfile.locationEnabled;
      state.passengerProfile.locationEnabled = nextVal;
      target.classList.toggle('on', nextVal);
      saveStateToStorage(state);
      showToast(nextVal ? 'Izin akses lokasi diaktifkan' : 'Izin akses lokasi dimatikan');
      break;
    }

    // Bookmarks
    case 'toggle-save-route': {
      const id = target.dataset.id;
      if (state.savedRouteIds.includes(id)) {
        state.savedRouteIds = state.savedRouteIds.filter((r) => r !== id);
        showToast('Rute dihapus dari Tersimpan');
      } else {
        state.savedRouteIds.push(id);
        showToast('Rute disimpan ke favorit', 'success');
      }
      notify();
      break;
    }
    case 'toggle-save-stop': {
      const id = target.dataset.id;
      if (state.savedStopIds.includes(id)) {
        state.savedStopIds = state.savedStopIds.filter((s) => s !== id);
        showToast('Halte dihapus dari Tersimpan');
      } else {
        state.savedStopIds.push(id);
        showToast('Halte disimpan ke favorit', 'success');
      }
      notify();
      break;
    }
    case 'set-saved-subtab':
      state.savedSubTab = target.dataset.value;
      notify();
      break;

    case 'toggle-password': {
      const inputId = target.dataset.target;
      const input = inputId ? document.getElementById(inputId) : target.previousElementSibling;
      if (!input) break;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      target.innerHTML = `<i data-lucide="${show ? 'eye-off' : 'eye'}"></i>`;
      target.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      if (window.lucide) window.lucide.createIcons();
      break;
    }

    // Passenger Reports
    case 'go-report-with':
      state.selectedCorridorId = null;
      state.selectedHalteId = null;
      state.selectedFleetId = null;
      state.tab = 'report';
      state.reportSubTab = 'form';
      notify();
      break;
    case 'set-report-subtab':
      state.reportSubTab = target.dataset.value;
      notify();
      break;
    case 'set-report-type':
      state.reportType = target.dataset.value;
      notify();
      break;

    // Passenger Profile
    case 'toggle-passenger-notif':
        target.classList.toggle('on');
        state.passengerProfile.notificationsEnabled = !state.passengerProfile.notificationsEnabled;
        setTimeout(() => notify(), 320);
    break;
    case 'toggle-passenger-loc':
        target.classList.toggle('on');
        state.passengerProfile.locationEnabled = !state.passengerProfile.locationEnabled;
        setTimeout(() => notify(), 320);
        break;

    case 'open-edit-profile':
      openEditProfileModal();
      break;

    // Map Controls
    case 'map-filter-corridor':
      state.mapFilterCorridor = target.dataset.id;
      notify();
      if (target.dataset.id === 'ALL') fitAllCorridors();
      else panToCorridor(target.dataset.id);
      break;
    case 'map-center-user':
      centerOnUser();
      showToast('Peta dipusatkan ke Cibiru, Bandung');
      break;
    case 'map-fit-all':
      state.mapFilterCorridor = 'ALL';
      notify();
      fitAllCorridors();
      break;
    case 'toggle-live-buses':
      state.showLiveBuses = !state.showLiveBuses;
      document.getElementById('toggle-live-buses-btn')?.classList.toggle('active', state.showLiveBuses);
      renderMapBuses();
      break;

    // Driver Actions
    case 'driver-toggle-online':
      state.driverState.online = !state.driverState.online;
      showToast(state.driverState.online ? 'Status Online — lokasi dibagikan live' : 'Status Offline');
      notify();
      break;
    case 'driver-start-trip':
      state.driverState.tripActive = true;
      state.tab = 'driver-trip';
      showToast('Perjalanan dimulai! Lokasi armada aktif terlacak.', 'success');
      notify();
      break;
    case 'driver-arrive-stop': {
      const corridor = state.corridors.find((c) => c.id === state.driverState.corridorId) || state.corridors[0];
      if (state.driverState.currentStopIdx < corridor.stops.length - 1) {
        state.driverState.currentStopIdx += 1;
        showToast(`Tiba di ${corridor.stops[state.driverState.currentStopIdx].name}`, 'success');
      } else {
        showToast('Sudah mencapai halte terakhir! Silakan akhiri perjalanan.');
      }
      notify();
      break;
    }
    case 'driver-end-trip': {
      const mins = Math.max(1, Math.round(state.driverState.tripSeconds / 60) || 24);
      state.driverHistory.unshift({
        id: 'TRP-' + (state.driverHistory.length + 1),
        route: 'Dago - Kalapa',
        date: 'Baru saja',
        duration: `${mins} Menit`,
        condition: state.driverState.roadCondition,
        passengers: 34,
      });
      state.driverState.tripActive = false;
      state.driverState.tripSeconds = 0;
      state.driverState.currentStopIdx = 0;
      state.tab = 'driver-history';
      showToast('Perjalanan berhasil diakhiri & tersimpan di riwayat!', 'success');
      notify();
      break;
    }
    case 'driver-set-condition':
      state.driverState.roadCondition = target.dataset.value;
      showToast(`Kondisi jalan diperbarui: ${target.dataset.value}`);
      notify();
      break;
    case 'driver-set-report-type':
      state.driverState.reportType = target.dataset.value;
      notify();
      break;
    case 'driver-toggle-share':
      state.driverState.shareLocation = !state.driverState.shareLocation;
      notify();
      break;
    case 'driver-toggle-notif':
      state.driverState.adminNotif = !state.driverState.adminNotif;
      notify();
      break;

    // Admin Actions
    case 'admin-fleet-filter':
      state.adminState.fleetFilter = target.dataset.value;
      notify();
      break;
    case 'admin-cycle-fleet-status': {
      const bus = state.fleet.find((f) => f.id === target.dataset.id);
      if (bus) {
        const order = ['Aktif', 'Servis', 'Nonaktif'];
        bus.status = order[(order.indexOf(bus.status) + 1) % order.length];
        showToast(`Status ${bus.code} diubah menjadi ${bus.status}`, 'success');
        notify();
      }
      break;
    }
    case 'admin-delete-fleet':
      state.fleet = state.fleet.filter((f) => f.id !== target.dataset.id);
      showToast(`Armada ${target.dataset.id} dihapus dari daftar`, 'error');
      notify();
      break;
    case 'admin-select-route':
      state.adminState.selectedAdminRouteId = target.dataset.id;
      notify();
      break;
    case 'admin-remove-stop': {
      const c = state.corridors.find((r) => r.id === target.dataset.route);
      if (c && c.stops.length > 2) {
        c.stops = c.stops.filter((s) => s.id !== target.dataset.stop);
        showToast('Halte dihapus dari koridor');
        notify();
      } else {
        showToast('Minimal harus ada 2 halte per koridor', 'error');
      }
      break;
    }
    case 'admin-open-report':
      state.tab = 'admin-reports';
      state.adminState.selectedReportId = target.dataset.id;
      notify();
      break;
    case 'admin-select-report':
      state.adminState.selectedReportId = target.dataset.id;
      notify();
      break;
    case 'admin-report-filter':
      state.adminState.reportFilter = target.dataset.value;
      notify();
      break;
    case 'admin-update-report': {
      const rep = state.reports.find((r) => r.id === target.dataset.id);
      const note = document.getElementById('admin-report-note')?.value?.trim() || '';
      if (rep) {
        rep.status = target.dataset.status;
        if (note) rep.adminNote = note;
        rep.history.push({
          status: target.dataset.status,
          note: note || `Status diperbarui menjadi ${target.dataset.status} oleh Admin`,
          time: 'Baru saja',
        });
        showToast(`Laporan ${rep.id} ditandai ${rep.status}`, 'success');
        notify();
      }
      break;
    }
    case 'admin-account-subtab':
      state.adminState.accountSubTab = target.dataset.value;
      notify();
      break;

    // Modals
    case 'open-about':
      openAboutModal();
      break;
    case 'open-add-fleet':
      openAddFleetModal();
      break;
    case 'open-add-route':
      openAddRouteModal();
      break;
    case 'close-modal':
      closeModal();
      break;
  }
});

// Change / Input listeners
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.change === 'planner-origin') {
    state.plannerOrigin = el.value;
    notify();
  } else if (el.dataset.change === 'planner-dest') {
    state.plannerDest = el.value;
    notify();
  }
});

document.addEventListener('input', (e) => {
    const otpBox = e.target.closest('.otp-box');
  if (otpBox) {
    otpBox.value = otpBox.value.replace(/\D/g, '').slice(0, 1);
    const boxes = [...document.querySelectorAll('.otp-box')];
    const idx = boxes.indexOf(otpBox);
    if (otpBox.value && idx < boxes.length - 1) boxes[idx + 1].focus();
    const hidden = document.getElementById('otp-input');
    if (hidden) hidden.value = boxes.map((b) => b.value).join('');
    return;
  }

    const el = e.target;
    if (el.dataset.input === 'route-search') {
    state.routeSearchQuery = el.value;
    const pos = el.selectionStart;
    notify();
    const restored = document.getElementById('route-search-input');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(pos, pos);
    }
  } else if (el.dataset.input === 'admin-fleet-search') {
    state.adminState.fleetSearch = el.value;
    const pos = el.selectionStart;
    notify();
    const restored = document.querySelector('[data-input="admin-fleet-search"]');
    if (restored) {
      restored.focus();
      restored.setSelectionRange(pos, pos);
    }
  } else if (el.id === 'map-quick-search') {
    handleQuickSearch(el.value);
  }
});

document.addEventListener('keydown', (e) => {
  const box = e.target.closest('.otp-box');
  if (!box) return;
  const boxes = [...document.querySelectorAll('.otp-box')];
  const idx = boxes.indexOf(box);
  if (e.key === 'Backspace' && !box.value && idx > 0) {
    boxes[idx - 1].focus();
  }
});

document.addEventListener('paste', (e) => {
  const box = e.target.closest('.otp-box');
  if (!box) return;
  const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
  if (!text) return;
  e.preventDefault();
  const boxes = [...document.querySelectorAll('.otp-box')];
  text.split('').forEach((ch, i) => { if (boxes[i]) boxes[i].value = ch; });
  const hidden = document.getElementById('otp-input');
  if (hidden) hidden.value = boxes.map((b) => b.value).join('');
  boxes[Math.min(text.length, boxes.length) - 1]?.focus();
});

function handleQuickSearch(query) {
  const dropdown = document.getElementById('map-quick-results');
  if (!dropdown) return;
  const q = query.trim().toLowerCase();
  if (!q) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
    return;
  }

  const matchedCorridors = state.corridors.filter(
    (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
  );
  const matchedStops = getAllStops(state.corridors)
    .filter((s) => s.name.toLowerCase().includes(q))
    .slice(0, 6);

  const items = [
    ...matchedCorridors.map(
      (c) => `
      <button class="quick-result-item" data-action="open-corridor" data-id="${c.id}">
        <span><strong>${c.code}</strong> — ${c.name}</span>
        <span class="tag-pill blue">Koridor</span>
      </button>
    `
    ),
    ...matchedStops.map(
      (s) => `
      <button class="quick-result-item" data-action="open-halte" data-id="${s.id}" data-corridor="${s.corridorId}">
        <span>${s.name}</span>
        <span class="tag-pill green">${s.corridorCode}</span>
      </button>
    `
    ),
  ];

  dropdown.innerHTML = items.length
    ? items.join('')
    : '<div style="padding:12px 14px;font-size:12.5px;color:var(--tt-text-muted)">Tidak ditemukan hasil di Bandung.</div>';
  dropdown.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.map-search-quick')) {
    document.getElementById('map-quick-results')?.classList.add('hidden');
  }
});

function popupWarn(title, message, focusElement = null) {
  if (typeof window.showPopup === 'function') {
    window.showPopup({
      title,
      message,
      buttonText: 'Mengerti',
      type: 'warning',
      focusElement,
    });
  } else {
    alert(`${title}\n${message}`);
  }
}

function popupSuccess(title, message, onClose = null) {
  if (typeof window.showPopup === 'function') {
    window.showPopup({
      title,
      message,
      buttonText: 'Lanjutkan',
      type: 'success',
      onClose,
    });
  }
}

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const id = form?.id;
  if (!id) return;

  if (id === 'auth-login-form') {
    const identifierEl = form.querySelector('#auth-identifier');
    const passwordEl = form.querySelector('#auth-password');
    const targetRole = state.authRole || 'passenger';
    const rawId = (identifierEl?.value || '').trim();
    const rawPass = (passwordEl?.value || '').trim();

    if (!rawId) {
      popupWarn(
        'Data Belum Diisi',
        targetRole === 'driver'
          ? 'Silakan masukkan ID Supir terlebih dahulu (contoh: SPR-014).'
          : 'Silakan masukkan email (@gmail.com) atau nomor telepon (12–13 digit).',
        identifierEl
      );
      return;
    }

    if (targetRole !== 'driver') {
      const check = typeof window.validateEmailOrPhone === 'function'
        ? window.validateEmailOrPhone(rawId)
        : { valid: true, value: rawId };
      if (!check.valid) {
        popupWarn(
          check.title || 'Format Tidak Valid',
          check.message || 'Periksa kembali email atau nomor telepon.',
          identifierEl
        );
        return;
      }
    }

    if (!rawPass) {
      popupWarn('Kata Sandi Kosong', 'Silakan masukkan kata sandi terlebih dahulu.', passwordEl);
      return;
    }

    if (rawPass.length < 6) {
      popupWarn('Kata Sandi Terlalu Pendek', 'Kata sandi minimal 6 karakter.', passwordEl);
      return;
    }

    const finishLogin = () => {
      enterRole(targetRole);
      popupSuccess(
        'Berhasil Masuk',
        `Selamat datang di TransTrack (${targetRole}).`
      );
    };

    if (typeof window.navigateWithTransition === 'function') {
      window.navigateWithTransition(finishLogin);
    } else {
      finishLogin();
    }
    return;
  }

  if (id === 'auth-register-form') {
    const emailEl = form.querySelector('#reg-email');
    const pass1El = form.querySelector('#reg-pass');
    const pass2El = form.querySelector('#reg-pass2');

    const check = typeof window.validateEmailOrPhone === 'function'
      ? window.validateEmailOrPhone(emailEl?.value)
      : { valid: Boolean(emailEl?.value?.trim()) };
    if (!check.valid) {
      popupWarn(check.title || 'Data Belum Valid', check.message || 'Masukkan email atau no. telp yang valid.', emailEl);
      return;
    }

    const p1 = pass1El?.value || '';
    const p2 = pass2El?.value || '';
    if (p1.length < 6) {
      popupWarn('Kata Sandi Pendek', 'Kata sandi minimal 6 karakter.', pass1El);
      return;
    }
    if (p1 !== p2) {
      popupWarn('Sandi Tidak Sama', 'Konfirmasi kata sandi harus sama dengan kata sandi.', pass2El);
      return;
    }

    state.authRole = 'passenger';
    enterRole('passenger');
    popupSuccess('Akun Berhasil Dibuat', 'Selamat datang di TransTrack.');
    return;
  }

  if (id === 'auth-forgot-form') {
    const emailEl = form.querySelector('#forgot-email');
    const check = typeof window.validateEmailOrPhone === 'function'
      ? window.validateEmailOrPhone(emailEl?.value)
      : { valid: Boolean(emailEl?.value?.trim()) };
    if (!check.valid) {
      popupWarn(check.title || 'Data Belum Valid', check.message || 'Masukkan email atau no. telp terdaftar.', emailEl);
      return;
    }
    state.authStep = 'otp';
    notify();
    popupSuccess('Kode OTP Dikirim', 'Masukkan 4–6 digit kode OTP untuk melanjutkan.');
    return;
  }

  if (id === 'auth-otp-form') {
    const otpEl = form.querySelector('#otp-input');
    const otpVal = (otpEl?.value || '').trim();
    if (!/^\d{4,6}$/.test(otpVal)) {
      popupWarn('Kode OTP Tidak Valid', 'Masukkan 4–6 digit angka OTP.', otpEl);
      return;
    }
    state.authStep = 'updatepw';
    notify();
    popupSuccess('OTP Terverifikasi', 'Silakan atur kata sandi baru Anda.');
    return;
  }

  if (id === 'auth-updatepw-form') {
    const pw1El = form.querySelector('#new-pw');
    const pw2El = form.querySelector('#new-pw2');
    const p1 = pw1El?.value || '';
    const p2 = pw2El?.value || '';
    if (p1.length < 6) {
      popupWarn('Kata Sandi Pendek', 'Kata sandi baru minimal 6 karakter.', pw1El);
      return;
    }
    if (p1 !== p2) {
      popupWarn('Sandi Tidak Sama', 'Konfirmasi kata sandi baru tidak cocok.', pw2El);
      return;
    }
    state.authStep = 'login';
    notify();
    popupSuccess('Kata Sandi Diperbarui', 'Silakan masuk kembali dengan kata sandi baru.');
    return;
  }
  
  else if (id === 'passenger-report-form') {
    const fleetCode = document.getElementById('report-fleet').value;
    const desc = document.getElementById('report-desc').value.trim();
    const bus = state.fleet.find((f) => f.code === fleetCode);
    const newId = 'LP-0' + (128 + state.reports.length);
    state.reports.unshift({
      id: newId,
      type: state.reportType,
      fleetCode,
      routeLabel: bus ? `${bus.routeName} - ${bus.corridorId}` : fleetCode,
      reporter: state.passengerProfile.name,
      reporterRole: 'Pengguna',
      createdAt: 'Baru saja',
      description: desc,
      status: 'Baru',
      adminNote: '',
      history: [{ status: 'Baru', note: 'Laporan dibuat oleh pengguna', time: 'Baru saja' }],
    });
    state.reportSubTab = 'history';
    showToast(`Laporan ${newId} berhasil dikirim!`, 'success');
    notify();
  } else if (id === 'driver-report-form') {
    const desc = document.getElementById('driver-report-desc').value.trim();
    const newId = 'LP-0' + (128 + state.reports.length);
    state.reports.unshift({
      id: newId,
      type: state.driverState.reportType,
      fleetCode: state.driverState.fleetId,
      routeLabel: 'Dago - Kalapa - R1',
      reporter: state.driverState.name,
      reporterRole: 'Supir',
      createdAt: 'Baru saja',
      description: desc,
      status: 'Baru',
      adminNote: '',
      history: [{ status: 'Baru', note: 'Laporan dibuat oleh supir', time: 'Baru saja' }],
    });
    showToast(`Laporan kendala ${newId} dikirim ke Admin!`, 'success');
    notify();
  } else if (id === 'edit-profile-form') {
    state.passengerProfile.name = document.getElementById('edit-name').value.trim();
    state.passengerProfile.email = document.getElementById('edit-email').value.trim();
    state.passengerProfile.phone = document.getElementById('edit-phone').value.trim();
    state.passengerProfile.initials = state.passengerProfile.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    closeModal();
    showToast('Profil berhasil diperbarui!', 'success');
    notify();
  } else if (id === 'add-fleet-form') {
    const code = document.getElementById('new-fleet-code').value.trim().toUpperCase();
    const plate = document.getElementById('new-fleet-plate').value.trim().toUpperCase();
    const corridorId = document.getElementById('new-fleet-corridor').value;
    const driver = document.getElementById('new-fleet-driver').value.trim();
    const capacity = Number(document.getElementById('new-fleet-capacity').value);
    const corridor = state.corridors.find((c) => c.id === corridorId);
    state.fleet.unshift({
      id: code,
      code,
      badge: corridor ? corridor.code : 'R1',
      corridorId,
      routeName: corridor ? corridor.name : 'Dago - Kalapa',
      plate,
      driver,
      driverId: 'SPR-0' + (18 + state.fleet.length),
      capacity,
      occupancy: 'Lancar',
      status: 'Aktif',
      busType: 'BUS BRT',
      facilities: ['Kursi Prioritas', 'AC', 'CCTV'],
      etaMin: 4,
      punctuality: 'Tepat Waktu',
      progress: 0.15,
      direction: 1,
      speed: 0.007,
    });
    closeModal();
    showToast(`Armada ${code} berhasil ditambahkan!`, 'success');
    notify();
  } else if (id === 'add-route-form') {
    const code = document.getElementById('new-route-code').value.trim().toUpperCase();
    const name = document.getElementById('new-route-name').value.trim();
    const fare = Number(document.getElementById('new-route-fare').value);
    state.corridors.push({
      id: code,
      code,
      name,
      direction: `Ke ${name.split('-').pop().trim()}`,
      color: '#2563EB',
      fare,
      hours: '05.00 - 21.00',
      frequencyMin: 8,
      recommended: false,
      fastest: false,
      stops: [
        { id: `H-${code}-1`, code: `${code}-1`, name: `Halte Awal ${code}`, lat: -6.915, lng: 107.615, kmFromStart: 0, etaMin: 0 },
        { id: `H-${code}-2`, code: `${code}-2`, name: `Halte Akhir ${code}`, lat: -6.932, lng: 107.655, kmFromStart: 5.0, etaMin: 18 },
      ],
    });
    state.adminState.selectedAdminRouteId = code;
    closeModal();
    showToast(`Koridor ${code} berhasil ditambahkan!`, 'success');
    notify();
  } else if (id === 'admin-update-fare-form') {
    const c = state.corridors.find((r) => r.id === state.adminState.selectedAdminRouteId);
    if (c) {
      c.fare = Number(document.getElementById('admin-fare-input').value);
      showToast(`Tarif ${c.code} diperbarui!`, 'success');
      notify();
    }
  } else if (id === 'admin-add-stop-form') {
    const c = state.corridors.find((r) => r.id === state.adminState.selectedAdminRouteId);
    const name = document.getElementById('admin-new-stop-name').value.trim();
    if (c && name) {
      const last = c.stops[c.stops.length - 1];
      c.stops.push({
        id: `H-${c.code}-${Date.now()}`,
        code: `${c.code}-${c.stops.length + 1}`,
        name,
        lat: last ? last.lat + 0.005 : -6.92,
        lng: last ? last.lng + 0.005 : 107.63,
        kmFromStart: (last ? last.kmFromStart : 0) + 1.4,
        etaMin: (last ? last.etaMin : 0) + 5,
      });
      showToast(`Halte "${name}" ditambahkan ke ${c.code}`, 'success');
      notify();
    }
  } else if (id === 'change-password-form') {
    const currentPw = document.getElementById('current-pw')?.value || '';
    const newPw = document.getElementById('new-password')?.value || '';
    const confirmPw = document.getElementById('confirm-password')?.value || '';

    if (!currentPw) {
      popupWarn('Data Belum Lengkap', 'Masukkan kata sandi saat ini.', document.getElementById('current-pw'));
      return;
    }
    if (newPw.length < 6) {
      popupWarn('Sandi Terlalu Pendek', 'Kata sandi baru minimal 6 karakter.', document.getElementById('new-password'));
      return;
    }
    if (newPw !== confirmPw) {
      popupWarn('Sandi Tidak Sama', 'Konfirmasi kata sandi baru tidak cocok.', document.getElementById('confirm-password'));
      return;
    }

    state.passengerProfile.passwordUpdatedAt = new Date().toISOString();
    saveStateToStorage(state);
    openSecurityModal();
    popupSuccess('Kata Sandi Diperbarui', 'Kata sandi akun Anda berhasil diperbarui.');
}});

// Live bus movement simulation + Driver trip timer
setInterval(() => {
  for (const bus of state.fleet) {
    if (bus.status !== 'Aktif' || !bus.speed) continue;
    bus.progress += bus.speed * bus.direction;
    if (bus.progress >= 0.98) {
      bus.progress = 0.98;
      bus.direction = -1;
    } else if (bus.progress <= 0.02) {
      bus.progress = 0.02;
      bus.direction = 1;
    }
  }
  if (state.authenticated && state.role === 'passenger') {
    renderMapBuses();
  }

  if (state.driverState.tripActive) {
    state.driverState.tripSeconds += 1;
    const timerEl = document.getElementById('driver-trip-timer');
    if (timerEl) timerEl.textContent = formatTimer(state.driverState.tripSeconds);
  }
}, 1000);

// Subscribe and boot
subscribe(() => {
  saveStateToStorage(state);
  renderWorkspace();
});
window.addEventListener('DOMContentLoaded', () => {
  loadStateFromStorage(state);
  renderWorkspace();
});