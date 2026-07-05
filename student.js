/* ============================================================
   Logika formulir absen siswa
   ============================================================ */

let selectedStatus = 'Hadir';

function toast(msg, type=''){
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type==='err' ? ' err' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(), 300); }, 3000);
}

function initForm(){
  const settings = ABSEN.getSettings();
  document.getElementById('schoolName').textContent = settings.namaSekolah || 'Absensi Siswa';
  const kelasSelect = document.getElementById('fKelas');
  kelasSelect.innerHTML = settings.kelasList.map(k => `<option value="${k}">${k}</option>`).join('');
  selectStatus('Hadir');
  fillNow();
}

function selectStatus(s){
  selectedStatus = s;
  document.querySelectorAll('.status-opt').forEach(el => {
    el.classList.toggle('active', el.dataset.s === s);
  });
}

function fillNow(){
  const now = new Date();
  const hh = String(now.getHours()).padStart(2,'0');
  const mm = String(now.getMinutes()).padStart(2,'0');
  document.getElementById('fJam').value = `${hh}:${mm}`;
}

function submitAbsen(){
  const nama = document.getElementById('fNama').value.trim();
  const kelas = document.getElementById('fKelas').value;
  const noAbsen = document.getElementById('fNoAbsen').value;
  const jamHadir = document.getElementById('fJam').value;
  const keterangan = document.getElementById('fKet').value;

  if(!nama) return toast('Nama wajib diisi.', 'err');
  if(!noAbsen) return toast('Nomor absen wajib diisi.', 'err');
  if(!jamHadir) return toast('Jam hadir wajib diisi.', 'err');
  if((selectedStatus==='Izin' || selectedStatus==='Sakit') && !keterangan.trim()){
    return toast('Isi keterangan untuk status Izin/Sakit.', 'err');
  }

  const res = ABSEN.addRecord({ nama, kelas, noAbsen, status: selectedStatus, jamHadir, keterangan });
  if(!res.ok) return toast(res.message, 'err');

  document.getElementById('formCard').style.display = 'none';
  document.getElementById('successCard').style.display = 'block';
  document.getElementById('successDetail').textContent =
    `${nama} · Kelas ${kelas} · ${selectedStatus} · ${jamHadir}`;
}

function resetForm(){
  document.getElementById('fNama').value = '';
  document.getElementById('fNoAbsen').value = '';
  document.getElementById('fKet').value = '';
  selectStatus('Hadir');
  fillNow();
  document.getElementById('formCard').style.display = 'block';
  document.getElementById('successCard').style.display = 'none';
}

initForm();
