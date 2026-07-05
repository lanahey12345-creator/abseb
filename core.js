/* ============================================================
   Absensi Core — penyimpanan data di localStorage browser
   ============================================================ */

const ABSEN = (() => {
  const K = {
    records: 'absen_records',
    settings: 'absen_settings',
    log: 'absen_admin_log'
  };

  const DEFAULT_SETTINGS = {
    adminPasswordHash: null, // diisi saat setup pertama kali
    namaSekolah: 'Sekolah Kita',
    kelasList: ['7A','7B','8A','8B','9A','9B']
  };

  const get = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch(e){ return fallback; } };
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  function init(){
    if(!localStorage.getItem(K.records)) set(K.records, []);
    if(!localStorage.getItem(K.settings)) set(K.settings, DEFAULT_SETTINGS);
    if(!localStorage.getItem(K.log)) set(K.log, []);
  }

  async function hash(text){
    if(window.crypto?.subtle){
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
    }
    let h = 0;
    for(let i=0;i<text.length;i++){ h = (h*31 + text.charCodeAt(i)) | 0; }
    return 'fallback_' + h;
  }

  function getSettings(){ return get(K.settings, DEFAULT_SETTINGS); }
  function saveSettings(s){ set(K.settings, s); }

  function getRecords(){ return get(K.records, []); }
  function saveRecords(r){ set(K.records, r); }

  function addRecord(rec){
    const list = getRecords();
    const today = new Date().toISOString().slice(0,10);
    const already = list.find(r => r.nama.toLowerCase()===rec.nama.toLowerCase() && r.kelas===rec.kelas && r.tanggal===today);
    if(already) return { ok:false, message:'Kamu sudah mengisi absen hari ini untuk kelas ini.' };

    const item = {
      id: 'ab_' + Date.now() + '_' + Math.floor(Math.random()*1000),
      nama: rec.nama.trim(),
      kelas: rec.kelas,
      noAbsen: rec.noAbsen,
      status: rec.status,
      jamHadir: rec.jamHadir,
      keterangan: rec.keterangan?.trim() || '',
      tanggal: today,
      timestamp: Date.now()
    };
    list.unshift(item);
    saveRecords(list);
    return { ok:true, item };
  }

  function deleteRecord(id){
    saveRecords(getRecords().filter(r=>r.id!==id));
  }

  function clearAll(){ saveRecords([]); }

  function logAdmin(action, detail){
    const log = get(K.log, []);
    log.unshift({ action, detail, ts: Date.now() });
    if(log.length>200) log.length=200;
    set(K.log, log);
  }
  function getLog(){ return get(K.log, []); }

  async function isFirstSetup(){
    const s = getSettings();
    return !s.adminPasswordHash;
  }

  async function setupAdminPassword(password){
    const s = getSettings();
    s.adminPasswordHash = await hash(password);
    saveSettings(s);
  }

  async function checkAdminPassword(password){
    const s = getSettings();
    if(!s.adminPasswordHash) return false;
    const h = await hash(password);
    return h === s.adminPasswordHash;
  }

  async function changeAdminPassword(oldPass, newPass){
    const ok = await checkAdminPassword(oldPass);
    if(!ok) return { ok:false, message:'Password lama salah.' };
    await setupAdminPassword(newPass);
    logAdmin('Ganti password admin', '');
    return { ok:true };
  }

  function timeAgo(ts){
    const diff = Math.floor((Date.now()-ts)/1000);
    if(diff<60) return diff+'d lalu';
    if(diff<3600) return Math.floor(diff/60)+'m lalu';
    if(diff<86400) return Math.floor(diff/3600)+'j lalu';
    return Math.floor(diff/86400)+'h lalu';
  }

  function toCSV(records){
    const header = ['Tanggal','Nama','Kelas','No Absen','Status','Jam Hadir','Keterangan'];
    const rows = records.map(r => [r.tanggal, r.nama, r.kelas, r.noAbsen, r.status, r.jamHadir, r.keterangan].map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(','));
    return [header.join(','), ...rows].join('\n');
  }

  init();

  return {
    K, get, set,
    getSettings, saveSettings,
    getRecords, saveRecords, addRecord, deleteRecord, clearAll,
    logAdmin, getLog,
    isFirstSetup, setupAdminPassword, checkAdminPassword, changeAdminPassword,
    timeAgo, toCSV
  };
})();
