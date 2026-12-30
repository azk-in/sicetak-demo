const ADMIN_CODE = 'SICETAK2026';
const KEY = 'sicetak-v4';

const AKUN_DEMO = [
  { id: 1, username: 'azka', password: 'azka123', nama: 'Azka', email: 'azka@demo.com', no_hp: '081200000001' },
  { id: 2, username: 'mahesa', password: 'mahesa123', nama: 'Mahesa', email: 'mahesa@demo.com', no_hp: '081200000002' }
];

const PRODUK = [
  { id: 1, nama: 'Brosur A4', harga: 1500 },
  { id: 2, nama: 'Kartu Nama', harga: 250 },
  { id: 3, nama: 'Banner 60x160 cm', harga: 85000 }
];
const STATUS = ['menunggu pembayaran', 'lunas', 'diproduksi', 'selesai'];
const SUDAH_LUNAS = ['lunas', 'diproduksi', 'selesai'];

function kosong() {
  return { pesanan: [], detail: [], nextId: { pesanan: 1, detail: 1 } };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) return d;
  } catch (e) {}
  return kosong();
}
function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }

function transaksi(fn) {
  const salinan = JSON.parse(JSON.stringify(db));
  const hasil = fn(salinan);
  db = salinan;
  save(db);
  return hasil;
}

let db = load();
let mode = null;
let adminOk = false;
let pelangganAktif = null;
let subView = 'pesan';
let items = [{ produk: 1, jumlah: 1 }];
let invoiceId = null;
let fStatus = 'semua';
let fCari = '';
let hapusTarget = null;

function akunAktif() { return AKUN_DEMO.find(a => a.id === pelangganAktif); }

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rupiah(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }
function val(id) { return document.getElementById(id).value.trim(); }
function msg(teks, ok) {
  const el = document.getElementById('msg');
  el.innerHTML = `<div class="msg ${ok ? 'ok' : 'err'}">${esc(teks)}</div>`;
  setTimeout(() => { el.innerHTML = ''; }, 4000);
}

function resetState() {
  adminOk = false;
  pelangganAktif = null;
  subView = 'pesan';
  items = [{ produk: 1, jumlah: 1 }];
  invoiceId = null;
  fStatus = 'semua';
  fCari = '';
  hapusTarget = null;
}

function render() {
  document.body.classList.toggle('menu-page', !mode);
  const app = document.getElementById('app');
  if (!mode) app.innerHTML = viewPilihMode();
  else if (mode === 'pelanggan') {
    if (!pelangganAktif) app.innerHTML = viewLoginPelanggan();
    else {
      app.innerHTML = viewDashPelanggan();
      if (subView === 'pesan') renderItems();
    }
  }
  else if (mode === 'admin' && !adminOk) app.innerHTML = viewLoginAdmin();
  else { app.innerHTML = viewAdmin(); renderTabelAdmin(); }
}

function pilihMode(m) {
  mode = m;
  resetState();
  render();
}
function keluar() {
  mode = null;
  resetState();
  render();
}

function viewPilihMode() {
  return `
    <div class="menu-wrap">
      <div class="menu-card">
        <img src="logo.png" alt="Logo SICETAK" class="logo-menu">
        <button class="menu-btn utama" onclick="pilihMode('pelanggan')">Masuk Sebagai Pelanggan</button>
        <button class="menu-btn admin" onclick="pilihMode('admin')">Masuk Sebagai Admin</button>
      </div>
    </div>`;
}

function viewLoginPelanggan() {
  return `
    <div class="login-card">
      <div class="login-head">
        <img src="logo.png" alt="Logo SICETAK" class="login-logo">
        <div>
          <div class="login-judul">SICETAK</div>
          <div class="login-sub">Sistem Informasi Pemesanan Percetakan Digital</div>
        </div>
      </div>
      <label>Username</label>
      <input id="p_nama" placeholder="Masukkan username">
      <label>Password</label>
      <input id="p_pass" type="password" placeholder="Masukkan password">
      <button class="login-btn" onclick="masukPelanggan()">Masuk</button>
      <hr>
      <div class="demo-judul">Akun Demo</div>
      <div class="demo-akun">azka / azka123</div>
      <div class="demo-akun">mahesa / mahesa123</div>
      <button class="ghost" onclick="keluar()">Kembali ke menu</button>
    </div>`;
}

function masukPelanggan() {
  const username = val('p_nama').toLowerCase();
  const pass = document.getElementById('p_pass').value;
  const akun = AKUN_DEMO.find(a => a.username === username && a.password === pass);
  if (!akun) { msg('Username atau password salah', false); return; }
  pelangganAktif = akun.id;
  subView = 'pesan';
  items = [{ produk: 1, jumlah: 1 }];
  msg('Selamat datang, ' + akun.nama, true);
  render();
}

function viewDashPelanggan() {
  const p = akunAktif();
  const tombol = (id, label) => `<button class="${subView === id ? '' : 'ghost'}" onclick="gantiSub('${id}')">${label}</button>`;
  return `
    <div class="card">
      <div class="row" style="align-items:center">
        <h3 style="flex:1;margin:0">Halo, ${esc(p ? p.nama : '')}</h3>
        ${tombol('pesan', 'Buat Pesanan')} ${tombol('status', 'Status Pesanan')}
        <button class="danger" onclick="keluar()">Keluar</button>
      </div>
    </div>
    ${subView === 'pesan' ? viewPesan() : viewStatusSaya()}
    ${invoiceHTML()}`;
}

function gantiSub(s) {
  subView = s;
  if (s === 'pesan') items = [{ produk: 1, jumlah: 1 }];
  render();
}

function viewPesan() {
  return `
    <div class="card">
      <h3>Form Pesanan</h3>
      <div id="items"></div>
      <button class="ghost" onclick="tambahItem()">+ Tambah item</button>
      <p><b>Total: <span id="total"></span></b></p>
      <button onclick="kirimPesanan()">Kirim pesanan</button>
    </div>`;
}

function viewStatusSaya() {
  const daftar = db.pesanan.filter(o => o.id_pelanggan === pelangganAktif).slice().reverse();
  if (daftar.length === 0) return `<div class="card"><p>Belum ada pesanan.</p></div>`;
  const baris = daftar.map(o => {
    const det = db.detail.filter(x => x.id_pesanan === o.id).map(x => `${esc(x.nama_produk)} x${x.jumlah}`).join('<br>');
    return `
      <tr>
        <td>${esc(o.kode)}</td>
        <td>${esc(o.tanggal)}</td>
        <td>${det}</td>
        <td>${rupiah(o.total)}</td>
        <td><b>${esc(o.status)}</b></td>
        <td><button class="ghost" onclick="bukaInvoice(${o.id})">Invoice</button></td>
      </tr>`;
  }).join('');
  return `
    <div class="card">
      <h3>Status Pesanan Saya</h3>
      <table>
        <tr><th>ID</th><th>Tanggal</th><th>Item</th><th>Total</th><th>Status</th><th></th></tr>
        ${baris}
      </table>
    </div>`;
}

function renderItems() {
  const wadah = document.getElementById('items');
  if (!wadah) return;
  wadah.innerHTML = items.map((it, i) => `
    <div class="row">
      <div>
        <select onchange="setItem(${i}, 'produk', this.value)">
          ${PRODUK.map(p => `<option value="${p.id}" ${p.id === it.produk ? 'selected' : ''}>${esc(p.nama)} (${rupiah(p.harga)})</option>`).join('')}
        </select>
      </div>
      <div><input type="number" min="1" value="${it.jumlah}" onchange="setItem(${i}, 'jumlah', this.value)"></div>
      <div><button class="danger" onclick="hapusItem(${i})">Hapus</button></div>
    </div>`).join('');
  const total = items.reduce((s, it) => {
    const pr = PRODUK.find(p => p.id === it.produk);
    return s + (pr ? pr.harga * (Number(it.jumlah) || 0) : 0);
  }, 0);
  document.getElementById('total').textContent = rupiah(total);
}

function setItem(i, field, v) { items[i][field] = Number(v); renderItems(); }
function tambahItem() { items.push({ produk: 1, jumlah: 1 }); renderItems(); }
function hapusItem(i) { if (items.length > 1) items.splice(i, 1); renderItems(); }

function kirimPesanan() {
  const pel = pelangganAktif;
  try {
    const noBaru = transaksi(d => {
      const p = AKUN_DEMO.find(x => x.id === pel);
      if (!p) throw new Error('Sesi tidak valid, silakan masuk ulang');
      if (items.length === 0) throw new Error('Minimal satu item');
      if (items.some(it => !(it.jumlah > 0))) throw new Error('Jumlah setiap item harus lebih dari 0');

      const id = d.nextId.pesanan++;
      let total = 0;
      items.forEach(it => {
        const pr = PRODUK.find(x => x.id === it.produk);
        total += pr.harga * it.jumlah;
        d.detail.push({ id: d.nextId.detail++, id_pesanan: id, id_produk: pr.id, nama_produk: pr.nama, jumlah: it.jumlah, harga_satuan: pr.harga });
      });
      d.pesanan.push({
        id, kode: String(1000 + id), id_pelanggan: pel,
        nama: p.nama, email: p.email, no_hp: p.no_hp,
        tanggal: new Date().toISOString().slice(0, 10), total, status: 'menunggu pembayaran'
      });
      return String(1000 + id);
    });
    items = [{ produk: 1, jumlah: 1 }];
    const o = db.pesanan.find(x => x.kode === noBaru);
    invoiceId = o ? o.id : null;
    msg('Pesanan berhasil dikirim. ID pesanan: ' + noBaru + ' (tersimpan di Status Pesanan Anda)', true);
    render();
  } catch (e) { msg(e.message, false); }
}

function invoiceHTML() {
  if (invoiceId === null) return '';
  const o = db.pesanan.find(x => x.id === invoiceId);
  if (!o) return '';
  const baris = db.detail.filter(x => x.id_pesanan === o.id).map(x =>
    `<tr><td>${esc(x.nama_produk)}</td><td>${x.jumlah}</td><td>${rupiah(x.harga_satuan)}</td><td>${rupiah(x.jumlah * x.harga_satuan)}</td></tr>`).join('');
  return `
    <div class="card invoice" id="invoice">
      <div class="row noprint">
        <button onclick="window.print()">Cetak</button>
        <button class="ghost" onclick="tutupInvoice()">Tutup</button>
      </div>
      <h2 style="margin:8px 0">INVOICE</h2>
      <p><b>No. Pesanan:</b> ${esc(o.kode)}<br><b>Tanggal:</b> ${esc(o.tanggal)}<br><b>Status:</b> ${esc(o.status)}</p>
      <p><b>Kepada:</b><br>${esc(o.nama)}<br>${esc(o.email)}<br>${esc(o.no_hp)}</p>
      <table>
        <tr><th>Produk</th><th>Jumlah</th><th>Harga Satuan</th><th>Subtotal</th></tr>
        ${baris}
        <tr><td colspan="3"><b>Total</b></td><td><b>${rupiah(o.total)}</b></td></tr>
      </table>
      <p><small>SICETAK - Pemesanan &amp; Produksi Percetakan Digital</small></p>
    </div>`;
}
function bukaInvoice(id) { invoiceId = id; render(); window.scrollTo(0, 0); }
function tutupInvoice() { invoiceId = null; render(); }


function viewLoginAdmin() {
  return `
    <div class="card">
      <h3>Login Admin</h3>
      <label>Kode admin</label>
      <input id="a_kode" type="password">
      <button onclick="loginAdmin()">Masuk</button>
      <button class="ghost" onclick="keluar()">Kembali</button>
      <p style="margin-top:16px"><small>Kode admin: <b>${ADMIN_CODE}</b></small></p>
    </div>`;
}

function loginAdmin() {
  if (val('a_kode') !== ADMIN_CODE) { msg('Kode admin salah', false); return; }
  adminOk = true;
  render();
}

function ringkasanHTML() {
  const hariIni = new Date().toISOString().slice(0, 10);
  const pesananHariIni = db.pesanan.filter(o => o.tanggal === hariIni).length;
  const pendapatan = db.pesanan.filter(o => SUDAH_LUNAS.includes(o.status)).reduce((s, o) => s + o.total, 0);
  const belumLunas = db.pesanan.filter(o => o.status === 'menunggu pembayaran').length;
  return `
    <div class="kartu"><small>Pesanan hari ini</small><b>${pesananHariIni}</b></div>
    <div class="kartu"><small>Total pendapatan (sudah lunas)</small><b>${rupiah(pendapatan)}</b></div>
    <div class="kartu"><small>Belum lunas</small><b>${belumLunas}</b></div>
    <div class="kartu"><small>Total pesanan</small><b>${db.pesanan.length}</b></div>`;
}

function pesananTerfilter() {
  const q = fCari.trim().toLowerCase();
  return db.pesanan.slice().reverse().filter(o => {
    if (fStatus !== 'semua' && o.status !== fStatus) return false;
    if (!q) return true;
    return [o.kode, o.nama, o.email, o.no_hp].some(v => String(v).toLowerCase().includes(q));
  });
}

function barisAdmin(o) {
  const det = db.detail.filter(x => x.id_pesanan === o.id).map(x =>
    `${esc(x.nama_produk)} x${x.jumlah} (${rupiah(x.harga_satuan)})`).join('<br>');
  return `
    <tr>
      <td>${esc(o.kode)}</td>
      <td>${esc(o.nama)}<br><small>${esc(o.email)}<br>${esc(o.no_hp)}</small></td>
      <td>${det}</td>
      <td>${esc(o.tanggal)}</td>
      <td>${rupiah(o.total)}</td>
      <td>
        <select onchange="ubahStatus(${o.id}, this.value)">
          ${STATUS.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
      <td>
        <button class="ghost" onclick="bukaInvoice(${o.id})">Invoice</button>
        ${hapusTarget === o.id
          ? `<button class="danger" onclick="hapusPesanan(${o.id})">Ya, hapus</button> <button class="ghost" onclick="batalHapus()">Batal</button>`
          : `<button class="danger" onclick="mintaHapus(${o.id})">Hapus</button>`}
      </td>
    </tr>`;
}

function renderTabelAdmin() {
  const ring = document.getElementById('ringkasan');
  if (ring) ring.innerHTML = ringkasanHTML();
  const tb = document.getElementById('tbody-admin');
  if (!tb) return;
  const daftar = pesananTerfilter();
  tb.innerHTML = daftar.map(barisAdmin).join('') || '<tr><td colspan="7">Tidak ada pesanan yang cocok</td></tr>';
}

function ubahFilter() {
  fStatus = document.getElementById('f_status').value;
  fCari = document.getElementById('f_cari').value;
  renderTabelAdmin();
}

function viewAdmin() {
  return `
    ${invoiceHTML()}
    <div class="card">
      <div class="row">
        <h3 style="flex:1; margin:0">Dashboard Admin</h3>
        <button class="ghost" onclick="keluar()">Keluar</button>
      </div>
      <div id="ringkasan" class="ringkasan"></div>
    </div>
    <div class="card">
      <div class="row">
        <div><label>Cari (ID, nama, email, no HP)</label><input id="f_cari" value="${esc(fCari)}" oninput="ubahFilter()"></div>
        <div><label>Filter status</label>
          <select id="f_status" onchange="ubahFilter()">
            <option value="semua">Semua status</option>
            ${STATUS.map(s => `<option value="${s}" ${fStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <table>
        <tr><th>ID</th><th>Pemesan</th><th>Item</th><th>Tanggal</th><th>Total</th><th>Status</th><th></th></tr>
        <tbody id="tbody-admin"></tbody>
      </table>
    </div>`;
}

function mintaHapus(id) { hapusTarget = id; render(); }
function batalHapus() { hapusTarget = null; render(); }

function ubahStatus(id, status) {
  try {
    let kode = '';
    transaksi(d => {
      const o = d.pesanan.find(x => x.id === id);
      if (!o) throw new Error('Pesanan tidak ditemukan');
      o.status = status;
      kode = o.kode;
    });
    msg('Status pesanan ' + kode + ' diubah menjadi "' + status + '"', true);
    render();
  } catch (e) { msg(e.message, false); }
}

function hapusPesanan(id) {
  hapusTarget = null;
  try {
    transaksi(d => {
      d.detail = d.detail.filter(x => x.id_pesanan !== id);
      d.pesanan = d.pesanan.filter(o => o.id !== id);
    });
    msg('Pesanan dihapus', true);
    render();
  } catch (e) { msg(e.message, false); }
}

render();
