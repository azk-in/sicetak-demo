const ADMIN_CODE = 'SICETAK2026';
const KEY = 'sicetak-v2';

const PRODUK = [
  { id: 1, nama: 'Brosur A4', harga: 1500 },
  { id: 2, nama: 'Kartu Nama', harga: 250 },
  { id: 3, nama: 'Banner 60x160 cm', harga: 85000 }
];
const STATUS = ['menunggu pembayaran', 'lunas', 'diproduksi', 'selesai'];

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
let items = [{ produk: 1, jumlah: 1 }];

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

function render() {
  document.body.classList.toggle('menu-page', !mode);
  const app = document.getElementById('app');
  if (!mode) app.innerHTML = viewPilihMode();
  else if (mode === 'pelanggan') { app.innerHTML = viewPelanggan() + invoiceHTML(); renderItems(); }
  else if (mode === 'cek') app.innerHTML = viewCekStatus();
  else if (mode === 'admin' && !adminOk) app.innerHTML = viewLoginAdmin();
  else { app.innerHTML = viewAdmin(); renderTabelAdmin(); }
}

function pilihMode(m) {
  mode = m;
  invoiceId = null;
  fStatus = 'semua';
  fCari = '';
  adminOk = false;
  items = [{ produk: 1, jumlah: 1 }];
  render();
}
function keluar() {
  mode = null;
  invoiceId = null;
  fStatus = 'semua';
  fCari = '';
  adminOk = false;
  render();
}

function viewPilihMode() {
  return `
    <div class="menu-wrap">
      <div class="menu-card">
        <img src="logo.png" alt="Logo SICETAK" class="logo-menu">
        <button class="menu-btn utama" onclick="pilihMode('pelanggan')">Buat Pesanan</button>
        <button class="menu-btn cek" onclick="pilihMode('cek')">Cek Status Pesanan</button>
        <button class="menu-btn admin" onclick="pilihMode('admin')">Masuk Sebagai Admin</button>
      </div>
    </div>`;
}

function viewPelanggan() {
  return `
    <div class="card">
      <button class="ghost" onclick="keluar()">Kembali</button>
      <h3>Form Pesanan</h3>
      <div class="row">
        <div><label>Nama</label><input id="c_nama"></div>
        <div><label>Email</label><input id="c_email" type="email"></div>
        <div><label>No HP</label><input id="c_hp"></div>
      </div>
      <h4>Item pesanan</h4>
      <div id="items"></div>
      <button class="ghost" onclick="tambahItem()">+ Tambah item</button>
      <p><b>Total: <span id="total"></span></b></p>
      <button onclick="kirimPesanan()">Kirim pesanan</button>
    </div>`;
}

function viewCekStatus() {
  return `
    <div class="card">
      <button class="ghost" onclick="keluar()">Kembali</button>
      <h3>Cek Status Pesanan</h3>
      <div class="row">
        <div><label>ID pesanan</label><input id="cek_kode" placeholder="contoh: P001"></div>
        <div style="flex:0"><button onclick="cekStatus()">Cek</button></div>
      </div>
      <div id="hasil_cek"></div>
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
  const nama = val('c_nama');
  const email = val('c_email');
  const hp = val('c_hp');
  try {
    const noBaru = transaksi(d => {
      if (!nama) throw new Error('Nama wajib diisi');
      if (!email) throw new Error('Email wajib diisi');
      if (!/\S+@\S+\.\S+/.test(email)) throw new Error('Format email tidak valid');
      if (!hp) throw new Error('No HP wajib diisi');
      if (items.length === 0) throw new Error('Minimal satu item');
      if (items.some(it => !(it.jumlah > 0))) throw new Error('Jumlah setiap item harus lebih dari 0');

      const id = d.nextId.pesanan++;
      let total = 0;
      items.forEach(it => {
        const pr = PRODUK.find(p => p.id === it.produk);
        total += pr.harga * it.jumlah;
        d.detail.push({ id: d.nextId.detail++, id_pesanan: id, id_produk: pr.id, nama_produk: pr.nama, jumlah: it.jumlah, harga_satuan: pr.harga });
      });
      d.pesanan.push({ id, kode: String(1000 + id), nama, email, no_hp: hp, tanggal: new Date().toISOString().slice(0, 10), total, status: 'menunggu pembayaran' });
      return String(1000 + id);
    });
    items = [{ produk: 1, jumlah: 1 }];
    const oBaru = db.pesanan.find(x => x.kode === noBaru);
    invoiceId = oBaru ? oBaru.id : null;
    msg('Pesanan berhasil dikirim. ID pesanan Anda: ' + noBaru + ' (simpan untuk cek status)', true);
    render();
  } catch (e) { msg(e.message, false); }
}

function cekStatus() {
  const kode = val('cek_kode').toUpperCase();
  const wadah = document.getElementById('hasil_cek');
  if (!kode) { wadah.innerHTML = '<p>Masukkan ID pesanan terlebih dahulu.</p>'; return; }
  const o = db.pesanan.find(x => x.kode === kode);
  if (!o) { wadah.innerHTML = '<div class="msg err">ID pesanan tidak ditemukan</div>'; return; }
  const det = db.detail.filter(x => x.id_pesanan === o.id).map(x => `${esc(x.nama_produk)} x${x.jumlah}`).join('<br>');
  wadah.innerHTML = `
    <table>
      <tr><th>ID pesanan</th><td>${esc(o.kode)}</td></tr>
      <tr><th>Status</th><td><b>${esc(o.status)}</b></td></tr>
      <tr><th>Item</th><td>${det}</td></tr>
      <tr><th>Tanggal</th><td>${esc(o.tanggal)}</td></tr>
      <tr><th>Total</th><td>${rupiah(o.total)}</td></tr>
    </table>`;
}

function viewLoginAdmin() {
  return `
    <div class="card">
      <h3>Login Admin</h3>
      <label>Kode admin</label>
      <input id="a_kode" type="password">
      <button onclick="loginAdmin()">Masuk</button>
      <button class="ghost" onclick="keluar()">Kembali</button>
    </div>`;
}

function loginAdmin() {
  if (val('a_kode') !== ADMIN_CODE) { msg('Kode admin salah', false); return; }
  adminOk = true;
  render();
}

let invoiceId = null;
let fStatus = 'semua';
let fCari = '';
const SUDAH_LUNAS = ['lunas', 'diproduksi', 'selesai'];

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

let hapusTarget = null;

function mintaHapus(id) { hapusTarget = id; render(); }
function batalHapus() { hapusTarget = null; render(); }

function ubahStatus(id, status) {
  try {
    transaksi(d => {
      const o = d.pesanan.find(x => x.id === id);
      if (!o) throw new Error('Pesanan tidak ditemukan');
      o.status = status;
    });
    msg('Status pesanan #' + id + ' diubah menjadi "' + status + '"', true);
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
.logo-menu { display: block; width: 200px; height: auto; margin: 0 auto 60px; }
