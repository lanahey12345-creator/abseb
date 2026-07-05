/* ============================================================
   Logika Panel Guru (Admin) — Absensi
   ============================================================ */

function toast(msg, type=''){
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type==='err' ? ' err' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(), 300); }, 3000);
}

const ADMIN_SESSION_KEY = 'absen_admin_session';

async function initLockScreen(){
  const firstSetup = await ABSEN.isFirstSetup();
  document.getElementById('setupArea').style.display = firstSetup ? 'block' : 'none';
  document.getElementById('loginArea').style.display = firstSetup ? 'none' : 'block';
  document.getElementById('lockSub').textContent = firstSetup
    ? 'Belum ada password admin. Buat password baru untuk pertama kali.'
    : 'Masukkan password admin untuk melanjutkan';
}

async function doSetupPassword(){
  const p1 = document.getElementById('setupPass').value;
  const p2 = document.getElementById('setupPass2').value;
  if(p1.length < 4) return toast('Password minimal 4 karakter.', 'err');
  if(p1 !== p2) return toast('Password tidak sama.', 'err');
  await ABSEN.setupAdminPassword(p1);
  ABSEN.logAdmin('Setup password admin pertama kali', '');
  sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
  toast('Password admin berhasil dibuat ✅');
  showAdminPanel();
}

async function doAdminLogin(){
  const p = document.getElementById('loginPass').value;
  const ok = await ABSEN.checkAdminPassword(p);
  if(!ok) return toast('Password salah.', 'err');
  sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
  ABSEN.logAdmin('Login admin', '');
  showAdminPanel();
}

function doLogoutAdmin(){
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  document.getElementById('adminPanel').style.display = 'none';
  document.getElementById('lockScreen').style.display = 'flex';
  document.getElementById('loginPass').value = '';
}

function showAdminPanel(){
  document.getElementById('lockScreen').style.display = 'none';
  document.getElementById('adminPanel').style.display = 'block';
  populateFilterKelas();
  renderStats();
  renderTable();
}

/* ---------------- DATA TABLE ---------------- */
function populateFilterKelas(){
  const settings = ABSEN.getSettings();
  const sel = document.getElementById('filterKelas');
  sel.innerHTML = '<option value="">Semua Kelas</option>' + settings.kelasList.map(k=>`<option value="${k}">${k}</option>`).join('');
}

function renderStats(){
  const records = ABSEN.getRecords();
  const today = new Date().toISOString().slice(0,10);
  const todayRecords = records.filter(r=>r.tanggal===today);
  const counts = { Hadir:0, Izin:0, Sakit:0, Alpa:0 };
  todayRecords.forEach(r => counts[r.status] = (counts[r.status]||0)+1);

  const cards = [
    ['Total Data Absen', records.length],
    ['Absen Hari Ini', todayRecords.length],
    ['Hadir Hari Ini', counts.Hadir],
    ['Izin / Sakit Hari Ini', counts.Izin + counts.Sakit],
    ['Alpa Hari Ini', counts.Alpa],
  ];
  document.getElementById('statGrid').innerHTML = cards.map(([l,v])=>`
    <div class="card stat-card">
      <div class="stat-label">${l}</div>
      <div class="stat-value">${v}</div>
    </div>
  `).join('');
}

function getFiltered(){
  const tanggal = document.getElementById('filterTanggal').value;
  const kelas = document.getElementById('filterKelas').value;
  const status = document.getElementById('filterStatus').value;
  const nama = document.getElementById('filterNama').value.trim().toLowerCase();

  return ABSEN.getRecords().filter(r => {
    if(tanggal && r.tanggal !== tanggal) return false;
    if(kelas && r.kelas !== kelas) return false;
    if(status && r.status !== status) return false;
    if(nama && !r.nama.toLowerCase().includes(nama)) return false;
    return true;
  });
}

function clearFilters(){
  document.getElementById('filterTanggal').value = '';
  document.getElementById('filterKelas').value = '';
  document.getElementById('filterStatus').value = '';
  document.getElementById('filterNama').value = '';
  renderTable();
}

const BADGE_CLASS = { Hadir:'badge-hadir', Izin:'badge-izin', Sakit:'badge-sakit', Alpa:'badge-alpa' };

function renderTable(){
  const records = getFiltered();
  const rows = records.map(r => `
    <tr>
      <td>${r.tanggal}</td>
      <td><b>${r.nama}</b></td>
      <td>${r.kelas}</td>
      <td>${r.noAbsen}</td>
      <td><span class="badge ${BADGE_CLASS[r.status]}">${r.status}</span></td>
      <td>${r.jamHadir}</td>
      <td style="white-space:normal; min-width:160px; color:var(--muted);">${r.keterangan || '-'}</td>
      <td><button class="btn btn-ghost btn-sm" onclick="deleteOne('${r.id}')">Hapus</button></td>
    </tr>
  `).join('');
  document.getElementById('recordTable').innerHTML = `
    <thead><tr><th>Tanggal</th><th>Nama</th><th>Kelas</th><th>Absen</th><th>Status</th><th>Jam</th><th>Keterangan</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="8" class="empty-state">Belum ada data absen yang cocok.</td></tr>'}</tbody>
  `;
}

function deleteOne(id){
  if(!confirm('Hapus data absen ini?')) return;
  ABSEN.deleteRecord(id);
  ABSEN.logAdmin('Hapus 1 data absen', id);
  renderStats();
  renderTable();
}

function confirmClearAll(){
  if(!confirm('Yakin ingin menghapus SEMUA data absen? Tindakan ini tidak bisa dibatalkan.')) return;
  ABSEN.clearAll();
  ABSEN.logAdmin('Hapus semua data absen', '');
  renderStats();
  renderTable();
  toast('Semua data absen telah dihapus.');
}

function exportCSV(){
  const records = getFiltered();
  if(records.length === 0) return toast('Tidak ada data untuk diexport.', 'err');
  const csv = ABSEN.toCSV(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `absensi_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  ABSEN.logAdmin('Export CSV', `${records.length} baris`);
}

/* ---------------- SETTINGS MODAL ---------------- */
function openSettings(){
  const s = ABSEN.getSettings();
  document.getElementById('setSchoolName').value = s.namaSekolah;
  document.getElementById('setKelasList').value = s.kelasList.join(', ');
  document.getElementById('oldPass').value = '';
  document.getElementById('newPass').value = '';
  document.getElementById('settingsModal').style.display = 'flex';
}
function closeSettings(){ document.getElementById('settingsModal').style.display = 'none'; }

function saveGeneralSettings(){
  const s = ABSEN.getSettings();
  s.namaSekolah = document.getElementById('setSchoolName').value.trim() || s.namaSekolah;
  s.kelasList = document.getElementById('setKelasList').value.split(',').map(x=>x.trim()).filter(Boolean);
  ABSEN.saveSettings(s);
  ABSEN.logAdmin('Ubah pengaturan umum', '');
  populateFilterKelas();
  toast('Pengaturan disimpan ✅');
}

async function doChangePassword(){
  const oldPass = document.getElementById('oldPass').value;
  const newPass = document.getElementById('newPass').value;
  if(newPass.length < 4) return toast('Password baru minimal 4 karakter.', 'err');
  const res = await ABSEN.changeAdminPassword(oldPass, newPass);
  if(!res.ok) return toast(res.message, 'err');
  toast('Password admin berhasil diganti ✅');
  document.getElementById('oldPass').value = '';
  document.getElementById('newPass').value = '';
}

/* ---------------- INIT ---------------- */
(async function init(){
  await initLockScreen();
  if(sessionStorage.getItem(ADMIN_SESSION_KEY) === '1'){
    showAdminPanel();
  }
})();
