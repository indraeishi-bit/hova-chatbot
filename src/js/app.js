/* Antarmuka dan alur dialog HOVA. */
{
const $ = s => document.querySelector(s), alur = $('#alur');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const motorDari = id => KATALOG.find(m => m.id === id);
const simpan = (k, v) => { try { localStorage.setItem('hova_' + k, JSON.stringify(v)); } catch (e) { /* mode privat */ } };
const ambil = (k, d) => { try { const v = localStorage.getItem('hova_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const tglID = iso => new Date(iso + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const tambahHari = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() + n); return isoLokal(d); };
const tambahBulan = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setMonth(d.getMonth() + n); return isoLokal(d); };
const NAMA_INTENT = { salam: 'Sapaan atau bantuan', harga: 'Info produk dan harga', simulasi: 'Simulasi cicilan', diskon: 'Cek diskon dari brosur', panduan: 'Panduan persyaratan dan pengajuan', status_spk: 'Cek status SPK', booking: 'Booking servis', status_booking: 'Cek status booking', pengingat: 'Pengingat servis', admin: 'Hubungi admin', terima_kasih: 'Ucapan terima kasih', luar_layanan: 'Di luar layanan HOVA' };
const IKON = { harga: 'M20 13l-7 7a2 2 0 0 1-3 0l-6-6V4h10l6 6a2 2 0 0 1 0 3zM8 8h.01', simulasi: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', status_spk: 'M7 4h10v17H7zM10 2h4v4h-4zM10 13l2 2 3-4', booking: 'M4 6h16v14H4zM4 11h16M8 3v5M16 3v5', diskon: 'M6 18L18 6M8 8h.01M16 16h.01M4 4h16v16H4z', panduan: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14' };
const MENU = [['harga', 'Katalog dan harga', 'Enam tipe motor, harga OTR'], ['simulasi', 'Simulasi kredit', 'Cicilan dari tabel FIF'], ['status_spk', 'Lacak status pengajuan', 'Kode SPK dan nama pemohon'], ['booking', 'Booking servis', 'Pilih jadwal, dapat kode booking'], ['diskon', 'Diskon dari brosur', 'Harga normal dan potongannya'], ['panduan', 'Panduan pengajuan', 'Enam langkah, lima berkas']];
const CEPAT = [['harga', 'Harga motor'], ['simulasi', 'Simulasi kredit'], ['status_spk', 'Lacak SPK'], ['booking', 'Booking servis'], ['status_booking', 'Cek booking'], ['admin', 'Hubungi admin']];
let model = null, konteks = {}, gagalVerifikasi = 0, kunciSampai = 0, antre = null, noForm = 0;

/* ---------- data booking: contoh + milik perangkat ini ---------- */
function daftarBooking() {
  const besok = tambahHari(isoLokal(new Date()), 1), k = besok.slice(2).replace(/-/g, '');
  const penuh = [1, 2, 3, 4].map(n => ({ kode: `BK-${k}-00${n}`, nama: 'Contoh ' + n, polisi: `XX 010${n} ZZ`, motor: 'Honda BeAT CBS', jenis: 'ringan', tgl: besok, jam: '09:00', pit: n, status: 'Terjadwal' }));
  return [...BOOKING_CONTOH, ...penuh, ...ambil('booking', [])];
}
const terisi = (tgl, jam) => daftarBooking().filter(b => b.tgl === tgl && b.jam === jam && b.status !== 'Batal').length;
function lewat(tgl, jam) { const n = new Date(); return tgl === isoLokal(n) && parseInt(jam, 10) <= n.getHours(); }

/* ---------- potongan tampilan ---------- */
const tombol = (teks, aksi, data = {}, gaya = 'garis') => `<button type="button" class="tombol ${gaya}" data-aksi="${aksi}" data-isi="${esc(JSON.stringify(data))}">${esc(teks)}</button>`;
const tombolWA = (pesan, teks = 'Chat admin di WhatsApp') => `<a class="tombol wa" target="_blank" rel="noopener" href="https://wa.me/${KONFIG.adminWA}?text=${encodeURIComponent(pesan)}">${esc(teks)}</a>`;
const pilihanMotor = id => KATALOG.map(m => `<option value="${m.id}"${m.id === id ? ' selected' : ''}>${esc(m.nama)}</option>`).join('');
const pukul = j => j.replace(':', '.');
const baris = isi => `<div class="baris">${isi}</div>`;

/* ---------- cicilan: dibaca dari tabel price list, tidak dihitung ---------- */
function cariCicilan(m, dp, tenor) {
  const min = m.tabel[0][0] * 1000, maks = m.tabel[m.tabel.length - 1][0] * 1000;
  if (!Number.isFinite(dp) || dp < min) return { salah: `DP minimum ${m.nama} adalah ${rp(min)}.` };
  if (dp > maks) return { salah: `DP tertinggi di tabel ${m.nama} adalah ${rp(maks)}. Untuk DP lebih besar, hubungi admin.` };
  const dpTabel = Math.floor(dp / 100000) * 100000, r = m.tabel.find(x => x[0] * 1000 === dpTabel), i = TENOR.indexOf(tenor);
  if (i < 0) return { salah: 'Tenor yang tersedia: 11, 17, 23, 29, atau 35 bulan.' };
  const cicilan = r[i + 1] * 1000;
  return { dpTabel, cicilan, total: dpTabel + cicilan * tenor, dibulatkan: dpTabel !== dp };
}

const jawab = {
  salam: () => `<h2>Halo, saya HOVA.</h2><p>Saya membantu pelanggan ${esc(KONFIG.dealer)} mengecek harga, cicilan, diskon brosur, syarat kredit, status SPK, dan booking servis.</p><p>Ketik pertanyaan seperti biasa, misalnya <b>cicilan scoopy dp 4 juta 29 bulan</b>, atau pilih menu di bawah.</p>`,
  terima_kasih: () => '<p>Sama-sama. Kalau ada yang ingin dicek lagi, ketik saja di sini.</p>',
  harga: e => {
    if (e.motor.length === 1) {
      const m = motorDari(e.motor[0]), r = m.tabel[0];
      return `<div class="kartu"><div class="label"><span>${esc(m.nama)}</span><strong>${rp(m.otr)}</strong></div><div class="isi-k"><dl><dt>Harga OTR price list</dt><dd>${m.periode}</dd><dt>Kategori</dt><dd>${m.kategori}</dd><dt>DP minimum</dt><dd>${rp(r[0] * 1000)}</dd><dt>Cicilan pada DP minimum, 35 bulan</dt><dd>${rp(r[5] * 1000)}</dd></dl>${baris(tombol('Hitung cicilan', 'simulasi', { motor: [m.id] }, 'utama') + tombol('Cek diskon brosur', 'diskon', { motor: [m.id] }))}</div></div>`;
    }
    let d = e.motor.length ? e.motor.map(motorDari) : [...KATALOG], ket = 'Harga OTR dari price list, sebelum promo.';
    if (!e.motor.length && e.uang >= 1e7) { const c = d.filter(m => m.otr <= e.uang); if (c.length) { d = c; ket = `Tipe dengan harga OTR sampai ${rp(e.uang)}.`; } else ket = `Belum ada tipe dengan OTR sampai ${rp(e.uang)}. Ini semua tipe yang tersedia.`; }
    d.sort((a, b) => a.otr - b.otr);
    return `<h2>Harga motor</h2><div class="kartu"><div class="isi-k"><table><thead><tr><th>Tipe</th><th class="n">Harga OTR</th></tr></thead><tbody>${d.map(m => `<tr><td><b>${esc(m.nama)}</b><small>${m.kategori}, periode ${m.periode}</small></td><td class="n"><b>${rp(m.otr)}</b><small>DP mulai ${rp(m.tabel[0][0] * 1000)}</small></td></tr>`).join('')}</tbody></table><p class="kecil">${ket}</p></div></div>${baris(d.slice(0, 3).map(m => tombol('Cicilan ' + m.nama.replace('Honda ', '').replace('All New ', ''), 'simulasi', { motor: [m.id] })).join(''))}`;
  },
  simulasi: e => {
    const m = e.motor[0] && motorDari(e.motor[0]), dp = e.uang;
    if (!m && dp && dp < 1.7e6) { // target cicilan per bulan
      const d = KATALOG.map(k => ({ k, r: k.tabel.find(r => r[5] * 1000 <= dp) })).filter(x => x.r).sort((a, b) => a.r[0] - b.r[0]);
      return `<h2>Cicilan sampai ${rp(dp)} per bulan</h2><p>DP paling kecil agar cicilan 35 bulan tidak lewat dari angka itu:</p><div class="kartu"><div class="isi-k"><table><thead><tr><th>Tipe</th><th class="n">DP mulai</th><th class="n">Cicilan</th></tr></thead><tbody>${d.map(x => `<tr><td><b>${esc(x.k.nama)}</b></td><td class="n">${rp(x.r[0] * 1000)}</td><td class="n"><b>${rp(x.r[5] * 1000)}</b></td></tr>`).join('')}</tbody></table>${sumberTabel()}</div></div>`;
    }
    if (m && dp && e.tenor) return hasilCicilan(m, dp, e.tenor, e.tenorAsli);
    if (m && dp) {
      const c = cariCicilan(m, dp, 35); if (c.salah) return `<p>${c.salah}</p>` + formSimulasi(m.id, m.tabel[0][0] * 1000, 35);
      return `<h2>${esc(m.nama)}, DP ${rp(c.dpTabel)}</h2><div class="kartu"><div class="isi-k"><table><thead><tr><th>Tenor</th><th class="n">Cicilan per bulan</th><th class="n">Total bayar</th></tr></thead><tbody>${TENOR.map(t => { const x = cariCicilan(m, dp, t); return `<tr><td>${t} bulan</td><td class="n"><b>${rp(x.cicilan)}</b></td><td class="n">${rp(x.total)}</td></tr>`; }).join('')}</tbody></table>${sumberTabel(m)}</div></div>${baris(tombol('Ubah DP atau tipe', 'simulasi_form', { motor: [m.id], uang: dp }) + tombol('Lihat syarat kredit', 'panduan'))}`;
    }
    return (m ? `<p>Berapa DP yang Anda siapkan untuk ${esc(m.nama)}?</p>` : '<p>Pilih tipe, DP, dan tenor untuk melihat cicilannya.</p>') + formSimulasi(m ? m.id : (konteks.motor || 'beat'), dp, e.tenor || 35);
  },
  simulasi_form: e => formSimulasi(e.motor[0] || 'beat', e.uang, e.tenor || 35),
  diskon: e => { const id = e.motor[0]; if (id && e.uang) { const h = hasilDiskon(motorDari(id), e.uang); if (!h.salah) return h.html; return `<p>${h.salah}</p>` + formDiskon(id, e.uang); } return '<p>Masukkan harga yang tertulis di brosur. HOVA membandingkannya dengan harga OTR price list.</p>' + formDiskon(id || konteks.motor || 'beat', e.uang) + '<p class="kecil">Daftar promo yang sedang berlaku belum ada di data HOVA. Tanyakan ke admin.</p>'; },
  panduan: () => `<h2>Cara mengajukan kredit</h2><ol class="langkah">${LANGKAH.map(l => `<li><b>${l[0]}</b>${l[1]}</li>`).join('')}</ol><h2>Lima berkas yang disiapkan</h2><ul class="berkas">${BERKAS.map(b => `<li>${b}</li>`).join('')}</ul><p class="kecil">Syarat FIF, Adira, OTTO, dan MCF bisa berbeda. Pastikan ke admin sebelum datang.</p>${baris(tombol('Simulasi cicilan', 'simulasi', {}, 'utama') + tombolWA('Halo admin, saya ingin bertanya syarat kredit motor.', 'Tanya admin'))}`,
  status_spk: e => `<p>Untuk melindungi data Anda, status hanya tampil setelah kode SPK dan nama pemohon cocok.</p><form class="form" data-form="spk"><p class="salah" role="alert"></p><div class="kisi"><label>Kode SPK<input name="kode" required placeholder="SPK-002" value="${esc(e.spk || '')}"></label><label>Nama pemohon<input name="nama" required autocomplete="name" placeholder="Nama sesuai pengajuan"></label></div><button class="tombol utama">Lihat status</button></form><p class="kecil">Contoh untuk mencoba: SPK-002, Budi Santoso.</p>`,
  booking: e => formBooking(e),
  status_booking: e => `<p>Masukkan kode booking dan nomor polisi kendaraan.</p><form class="form" data-form="cekbooking"><p class="salah" role="alert"></p><div class="kisi"><label>Kode booking<input name="kode" required placeholder="BK-261222-001" value="${esc(e.booking || konteks.kode || '')}"></label><label>Nomor polisi<input name="polisi" required placeholder="D 1234 ABC" value="${esc(e.polisi || '')}"></label></div><button class="tombol utama">Lihat status booking</button></form><p class="kecil">Contoh untuk mencoba: BK-261222-001, XX 0001 AA.</p>`,
  pengingat: () => { const b = ambil('booking', []).slice(-1)[0]; return `<h2>Pengingat servis</h2><p>HOVA mengingatkan dua kali: sehari sebelum jadwal servis, dan ${KONFIG.bulanPengingat} bulan setelah servis untuk servis berkala berikutnya.</p>${b ? contohPengingat(b) : '<p>Anda belum punya booking di perangkat ini, jadi belum ada pengingat yang dijadwalkan.</p>'}<p class="kecil">Pada prototipe, pengingat hanya ditampilkan dan belum dikirim. Ikuti juga interval servis di buku servis motor Anda.</p>${baris(tombol('Booking servis', 'booking', {}, 'utama'))}`; },
  admin: () => `<p>${esc(KONFIG.dealer)}<br>${esc(KONFIG.alamat)}</p><p>Untuk jam buka, komplain, atau pertanyaan yang tidak ada di HOVA, hubungi admin.</p>${baris(tombolWA('Halo admin, saya ingin bertanya.'))}`,
  motor_lain: e => `<p><b>${esc(e.motorLain.toUpperCase())}</b> belum ada di data HOVA. Admin bisa membantu harga dan ketersediaannya.</p>${baris(tombolWA(`Halo admin, saya mencari info harga dan kredit ${e.motorLain}.`) + tombol('Lihat tipe yang tersedia', 'harga'))}`,
  luar_layanan: () => `<p>Itu belum bisa saya jawab. HOVA hanya melayani harga motor, simulasi kredit, diskon brosur, syarat pengajuan, status SPK, dan booking servis.</p>${baris(tombolWA('Halo admin, saya ingin bertanya.', 'Tanya admin') + tombol('Lihat menu', 'salam'))}`,
  ragu: h => `<p>Saya belum yakin maksudnya. Apakah tentang salah satu ini?</p>${baris(h.urut.filter(x => !['salam', 'terima_kasih', 'luar_layanan'].includes(x.intent)).slice(0, 3).map(x => tombol(NAMA_INTENT[x.intent], x.intent, h.entitas)).join('') + tombolWA('Halo admin, saya ingin bertanya.', 'Tanya admin'))}`
};
const sumberTabel = m => `<p class="kecil">Sumber: tabel price list FIFGROUP${m ? ', periode ' + m.periode : ''}. Angka ini perkiraan, persetujuan kredit diputuskan leasing.</p>`;
function hasilCicilan(m, dp, tenor, asli) {
  const c = cariCicilan(m, dp, tenor); if (c.salah) return `<p>${c.salah}</p>` + formSimulasi(m.id, m.tabel[0][0] * 1000, tenor);
  const cat = []; if (c.dibulatkan) cat.push(`DP ${rp(dp)} memakai baris tabel ${rp(c.dpTabel)}.`); if (asli && asli !== tenor) cat.push(`Tenor ${asli} bulan tidak ada di tabel, jadi dipakai ${tenor} bulan.`);
  konteks = { ...konteks, motor: m.id, uang: dp, tenor };
  return `<div class="kartu"><div class="label"><span>${esc(m.nama)}, cicilan per bulan</span><strong>${rp(c.cicilan)}</strong><span>selama ${tenor} bulan</span></div><div class="isi-k"><dl><dt>Harga OTR</dt><dd>${rp(m.otr)}</dd><dt>Uang muka (DP)</dt><dd>${rp(c.dpTabel)}</dd><dt>Pokok yang dibiayai</dt><dd>${rp(m.otr - c.dpTabel)}</dd><dt class="total">Total bayar (DP + cicilan)</dt><dd class="total">${rp(c.total)}</dd></dl>${cat.length ? `<p>${cat.join(' ')}</p>` : ''}${sumberTabel(m)}${baris(tombol('Ubah simulasi', 'simulasi_form', { motor: [m.id], uang: dp, tenor }) + tombol('Lihat syarat kredit', 'panduan'))}</div></div>`;
}
function formSimulasi(id, dp, tenor) {
  const m = motorDari(id), min = m.tabel[0][0] * 1000, n = ++noForm;
  return `<form class="form" data-form="simulasi"><p class="salah" role="alert"></p><div class="kisi"><label class="penuh">Tipe motor<select name="motor">${pilihanMotor(id)}</select></label><label>Uang muka (Rp)<input name="dp" inputmode="numeric" required value="${(dp || min).toLocaleString('id-ID')}" aria-describedby="dp${n}"><span class="bantu" id="dp${n}">${rentangDP(m)}</span></label><label>Tenor<select name="tenor">${TENOR.map(t => `<option value="${t}"${t === tenor ? ' selected' : ''}>${t} bulan</option>`).join('')}</select></label></div><button class="tombol utama">Hitung cicilan</button></form>`;
}
const rentangDP = m => `${rp(m.tabel[0][0] * 1000)} sampai ${rp(m.tabel[m.tabel.length - 1][0] * 1000)}, kelipatan Rp100.000`;
function hasilDiskon(m, h) {
  if (h > m.otr) return { salah: `Harga brosur ${rp(h)} lebih tinggi dari OTR ${m.nama} (${rp(m.otr)}). Periksa lagi angka atau tipenya.` };
  if (h < m.otr * 0.5) return { salah: `Harga brosur ${rp(h)} kurang dari setengah OTR ${m.nama}. Periksa lagi angkanya.` };
  const d = m.otr - h; return { html: `<div class="kartu"><div class="label"><span>Potongan ${esc(m.nama)}</span><strong>${rp(d)}</strong><span>${(d / m.otr * 100).toFixed(1).replace('.', ',')}% dari harga normal</span></div><div class="isi-k"><dl><dt>Harga normal (OTR)</dt><dd>${rp(m.otr)}</dd><dt>Harga di brosur</dt><dd>${rp(h)}</dd></dl><p class="kecil">Cicilan HOVA dihitung dari harga OTR, bukan harga brosur. Syarat promo perlu dikonfirmasi ke admin.</p>${baris(tombol('Hitung kredit', 'simulasi', { motor: [m.id] }) + tombolWA(`Halo admin, apakah promo ${m.nama} harga ${rp(h)} masih berlaku?`, 'Tanya promo ini'))}</div></div>` };
}
const formDiskon = (id, h) => `<form class="form" data-form="diskon"><p class="salah" role="alert"></p><div class="kisi"><label>Tipe motor<select name="motor">${pilihanMotor(id)}</select></label><label>Harga di brosur (Rp)<input name="harga" inputmode="numeric" required placeholder="19.000.000" value="${h ? h.toLocaleString('id-ID') : ''}"></label></div><button class="tombol utama">Hitung diskon</button></form>`;
function pilihanJam(tgl, jam) { return KONFIG.jam.map(j => { const s = KONFIG.pit - terisi(tgl, j), x = s <= 0 || lewat(tgl, j); return `<option value="${j}"${x ? ' disabled' : ''}${j === jam && !x ? ' selected' : ''}>${pukul(j)} ${lewat(tgl, j) ? '(sudah lewat)' : s <= 0 ? '(penuh)' : `(sisa ${s} pit)`}</option>`; }).join(''); }
function formBooking(e) {
  const hari = isoLokal(new Date()); let tgl = e.tanggal && e.tanggal >= hari ? e.tanggal : hari;
  if (!e.tanggal && KONFIG.jam.every(j => lewat(tgl, j))) tgl = tambahHari(hari, 1);
  const penuh = e.jam && KONFIG.jam.includes(e.jam) && terisi(tgl, e.jam) >= KONFIG.pit, tidakAda = e.jam && !KONFIG.jam.includes(e.jam);
  const ket = penuh ? `<p>Jam ${pukul(e.jam)} pada ${tglID(tgl)} sudah penuh. Pilih jam lain yang masih tersedia.</p>` : tidakAda ? `<p>Jam ${pukul(e.jam)} tidak tersedia. Pilih salah satu jam servis berikut.</p>` : '<p>Isi data berikut untuk mendapat kode booking.</p>';
  return `${ket}<form class="form" data-form="booking"><p class="salah" role="alert"></p><div class="kisi"><label>Nama pemilik<input name="nama" required autocomplete="name" maxlength="60"></label><label>Nomor polisi<input name="polisi" required placeholder="D 1234 ABC" maxlength="12" value="${esc(e.polisi || '')}"></label><label>Tipe motor<select name="motor">${pilihanMotor(e.motor[0] || konteks.motor || 'beat')}</select></label><label>Jenis servis<select name="jenis">${JENIS_SERVIS.map(j => `<option value="${j.id}"${j.id === e.jenis ? ' selected' : ''}>${j.nama}, sekitar ${j.menit} menit</option>`).join('')}</select></label><label>Tanggal<input name="tgl" type="date" required min="${hari}" value="${tgl}"></label><label>Jam<select name="jam">${pilihanJam(tgl, e.jam)}</select></label></div><p class="kecil">Data hanya dipakai untuk booking ini dan disimpan di perangkat Anda.</p><button class="tombol utama">Buat booking</button></form>`;
}
function tiket(b, judul) {
  const j = JENIS_SERVIS.find(x => x.id === b.jenis);
  return `<div class="tiket"><div class="atas"><div><span class="kecil">${judul}</span><div class="kode">${b.kode}</div></div><span class="lencana ${b.status === 'Selesai' ? 'biru' : 'hijau'}">${b.status}</span></div><div class="sobek"></div><div class="isi-k"><dl><dt>Jadwal</dt><dd>${tglID(b.tgl)}, ${pukul(b.jam)} WIB</dd><dt>Tempat servis</dt><dd>Pit ${b.pit}</dd><dt>Motor</dt><dd>${esc(b.motor)}</dd><dt>Nomor polisi</dt><dd>${esc(b.polisi)}</dd><dt>Servis</dt><dd>${j.nama}</dd><dt>Perkiraan lama</dt><dd>${j.menit} menit</dd></dl></div></div>`;
}
const contohPengingat = b => `<div class="kartu"><div class="isi-k"><dl><dt>${tglID(tambahHari(b.tgl, -1))}</dt><dd>Besok jadwal servis Anda</dd><dt>${tglID(tambahBulan(b.tgl, KONFIG.bulanPengingat))}</dt><dd>Waktunya servis berkala</dd></dl><p class="kecil">Untuk booking ${b.kode}, ${esc(b.motor)}.</p></div></div>`;

/* ---------- pengiriman formulir ---------- */
const angka = s => parseInt(String(s).replace(/\D/g, ''), 10);
const terkunci = () => Date.now() < kunciSampai;
function gagal() { if (++gagalVerifikasi >= KONFIG.batasCoba) { kunciSampai = Date.now() + 60000; gagalVerifikasi = 0; return 'Terlalu banyak percobaan. Coba lagi satu menit lagi atau hubungi admin.'; } return 'Data tidak cocok. Periksa kembali kode dan data yang Anda isi.'; }
const formulir = {
  simulasi: f => { const m = motorDari(f.motor), c = cariCicilan(m, angka(f.dp), +f.tenor); return c.salah ? { salah: c.salah } : { html: hasilCicilan(m, angka(f.dp), +f.tenor), saya: `${m.nama}, DP ${rp(angka(f.dp))}, ${f.tenor} bulan` }; },
  diskon: f => { const h = angka(f.harga), m = motorDari(f.motor); if (!h) return { salah: 'Isi harga brosur dengan angka, misalnya 19.000.000.' }; const r = hasilDiskon(m, h); return r.salah ? r : { ...r, saya: `Harga brosur ${m.nama} ${rp(h)}` }; },
  spk: f => {
    if (terkunci()) return { salah: 'Verifikasi dikunci sementara. Coba lagi satu menit lagi.' };
    const k = f.kode.match(/(\d{1,3})\s*$/), kode = k ? 'SPK-' + k[1].padStart(3, '0') : '', s = SPK[kode], n = x => x.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!s || n(s.nama) !== n(f.nama)) return { salah: gagal() };
    gagalVerifikasi = 0;
    return { saya: `Cek status ${kode}`, html: `<div class="kartu"><div class="isi-k"><h2>${kode}</h2><span class="lencana ${s.nada}">${s.status}</span><ol class="lintasan">${TAHAP.map((t, i) => `<li class="${i + 1 < s.tahap ? 'lewat' : i + 1 === s.tahap ? (s.nada === 'hijau' ? 'lewat kini' : 'kini') : ''}">${t}</li>`).join('')}</ol><dl><dt>Unit</dt><dd>${esc(s.unit)}</dd><dt>Leasing</dt><dd>${s.leasing}</dd></dl><p>${esc(s.catatan)}</p>${baris(tombolWA(`Halo admin, saya ingin menanyakan status ${kode}.`, 'Tanya admin'))}</div></div>` };
  },
  booking: f => {
    const polisi = f.polisi.toUpperCase().replace(/\s+/g, ''), p = polisi.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/), hari = isoLokal(new Date());
    if (f.nama.trim().length < 2) return { salah: 'Isi nama pemilik kendaraan.' };
    if (!p) return { salah: 'Format nomor polisi belum benar. Contoh: D 1234 ABC.' };
    if (!f.tgl || f.tgl < hari) return { salah: 'Pilih tanggal hari ini atau sesudahnya.' };
    if (!f.jam || lewat(f.tgl, f.jam) || terisi(f.tgl, f.jam) >= KONFIG.pit) return { salah: 'Jam itu penuh atau sudah lewat. Pilih jam lain.' };
    const nopol = p.slice(1).filter(Boolean).join(' '), semua = daftarBooking();
    if (semua.some(b => b.tgl === f.tgl && b.polisi === nopol)) return { salah: `Nomor polisi ${nopol} sudah punya booking pada tanggal itu.` };
    const isi = semua.filter(b => b.tgl === f.tgl), pakai = isi.filter(b => b.jam === f.jam).map(b => b.pit), pit = [1, 2, 3, 4, 5, 6].find(n => !pakai.includes(n));
    const b = { kode: `BK-${f.tgl.slice(2).replace(/-/g, '')}-${String(isi.length + 1).padStart(3, '0')}`, nama: f.nama.trim(), polisi: nopol, motor: motorDari(f.motor).nama, jenis: f.jenis, tgl: f.tgl, jam: f.jam, pit, status: 'Terjadwal' };
    simpan('booking', [...ambil('booking', []), b]); konteks.kode = b.kode;
    return { saya: `Booking ${tglID(b.tgl)} jam ${pukul(b.jam)}`, html: `<p>Booking tersimpan. Tunjukkan kode ini saat datang ke bengkel.</p>${tiket(b, 'Kode booking')}<h2>Pengingat (simulasi)</h2>${contohPengingat(b)}` };
  },
  cekbooking: f => {
    if (terkunci()) return { salah: 'Verifikasi dikunci sementara. Coba lagi satu menit lagi.' };
    const r = s => s.toUpperCase().replace(/[^A-Z0-9]/g, ''), b = daftarBooking().find(x => r(x.kode) === r(f.kode));
    if (!b || r(b.polisi) !== r(f.polisi)) return { salah: gagal() };
    gagalVerifikasi = 0; return { saya: `Cek booking ${b.kode}`, html: tiket(b, 'Status booking') };
  }
};

/* ---------- alur percakapan ---------- */
const jamKini = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
function tempel(kelas, html) { const d = document.createElement('div'); d.className = 'pesan ' + kelas; d.innerHTML = html; alur.append(d); return d; }
function gulir(el) { requestAnimationFrame(() => alur.scrollTo({ top: el.offsetHeight > alur.clientHeight - 80 ? el.offsetTop - alur.offsetTop - 12 : alur.scrollHeight })); }
const dariSaya = t => gulir(tempel('saya', `<p>${esc(t)}</p>`));
function dariBot(html, ai = '') { const t = tempel('bot', '<span class="mengetik" aria-label="HOVA sedang mengetik"><i></i><i></i><i></i></span>'); gulir(t); setTimeout(() => { t.innerHTML = ai + html + `<span class="jam">${jamKini()}</span>`; gulir(t); }, 280); }
function panelAI(h, putusan) {
  if (!$('#saklarAI').checked) return '';
  const e = h.entitas, isi = [...e.motor.map(m => 'motor: ' + motorDari(m).nama), e.motorLain && 'motor lain: ' + e.motorLain, e.uang && 'uang: ' + rp(e.uang), e.tenor && 'tenor: ' + e.tenor + ' bulan', e.spk && 'kode: ' + e.spk, e.booking && 'kode: ' + e.booking, e.tanggal && 'tanggal: ' + e.tanggal, e.jam && 'jam: ' + e.jam, e.jenis && 'servis: ' + e.jenis, e.polisi && 'nomor polisi: ' + e.polisi].filter(Boolean);
  return `<div class="ai"><b>Cara HOVA memahami pesan ini</b>${h.urut.slice(0, 3).map(x => `<div class="bar"><span>${NAMA_INTENT[x.intent]}</span><i style="width:${Math.max(2, x.p * 100).toFixed(0)}%"></i><span>${(x.p * 100).toFixed(0)}%</span></div>`).join('')}<div style="margin-top:8px">Kata kunci: ${esc(h.tokens.map(t => t.replace(/^_(.+)_$/, '[$1]')).join(', ') || 'tidak ada')}<br>Data yang terbaca: ${esc(isi.join('; ') || 'tidak ada')}<br>Keputusan: ${esc(putusan)}</div></div>`;
}
/* Kebijakan dialog: kode pasti dulu, lalu hasil model, lalu tanya balik bila ragu. */
function putuskan(h, teks) {
  const e = h.entitas, bicaraMotor = ['harga', 'simulasi', 'diskon', 'panduan'].includes(h.intent);
  if (e.booking) return ['status_booking', 'kode booking terdeteksi'];
  if (e.spk) return ['status_spk', 'kode SPK terdeteksi'];
  if (e.motorLain && (bicaraMotor || h.yakin < KONFIG.ambangYakin)) return ['motor_lain', 'tipe di luar data, alihkan ke admin'];
  if (h.yakin < KONFIG.ambangYakin) {
    if (e.motor.length && e.uang) return ['simulasi', 'motor dan nominal terbaca'];
    if (e.motor.length && h.tokens.length <= 2) return ['harga', 'hanya nama motor'];
    if (konteks.motor && (e.uang || e.tenor)) return ['simulasi', 'melanjutkan simulasi sebelumnya'];
    return [h.dikenal ? 'ragu' : 'luar_layanan', `keyakinan di bawah ${KONFIG.ambangYakin * 100}%`];
  }
  if (h.intent === 'harga' && !e.motor.length && !/motor|katalog|otr|tipe|unit|matic|sport|daftar|budget/i.test(teks) && h.dikenal < h.tokens.length) return ['luar_layanan', 'barang di luar katalog'];
  return [h.intent, 'mengikuti hasil model'];
}
function proses(teks) {
  if (!model) { antre = teks; return; }
  const h = model.kenali(teks), [aksi, alasan] = putuskan(h, teks), e = h.entitas;
  if (['simulasi', 'harga', 'diskon'].includes(aksi)) {
    if (!e.motor.length && konteks.motor && (aksi !== 'harga') && !(aksi === 'simulasi' && e.uang && e.uang < 1.7e6)) e.motor = [konteks.motor];
    if (aksi === 'simulasi') { if (!e.uang && konteks.uang && e.tenor) e.uang = konteks.uang; if (!e.tenor && konteks.tenor && e.uang && !h.entitas.motor.length) e.tenor = konteks.tenor; }
    if (e.motor.length === 1) konteks.motor = e.motor[0]; if (aksi === 'simulasi' && e.uang >= 1.7e6) konteks.uang = e.uang;
  }
  dariBot(aksi === 'ragu' ? jawab.ragu(h) : jawab[aksi](e), panelAI(h, `${NAMA_INTENT[aksi] || (aksi === 'ragu' ? 'tanya balik' : 'alihkan ke admin')} (${alasan})`));
}
const KOSONG = () => ({ motor: [], motorLain: null, uang: null, tenor: null, spk: null, booking: null, polisi: null, tanggal: null, jam: null, jenis: null });
function buka(aksi, isi = {}, label) { tutupMenu(); dariSaya(label || NAMA_INTENT[aksi]); const e = { ...KOSONG(), ...isi }; if (e.motor.length === 1) konteks.motor = e.motor[0]; dariBot(jawab[aksi](e)); }
function tutupMenu() { $('#laci').classList.remove('buka'); $('#tirai').hidden = true; }
function mulai() { alur.innerHTML = ''; konteks = {}; tempel('bot', jawab.salam() + `<span class="jam">${jamKini()}</span>`); }

$('#menu').innerHTML = MENU.map(([a, b, c]) => `<button type="button" data-aksi="${a}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[a]}"/></svg><span><b>${b}</b><span>${c}</span></span></button>`).join('');
$('#cepat').innerHTML = CEPAT.map(([a, b]) => `<button type="button" class="tombol garis" data-aksi="${a}">${b}</button>`).join('');
document.addEventListener('click', ev => { const t = ev.target.closest('[data-aksi]'); if (t) buka(t.dataset.aksi, t.dataset.isi ? JSON.parse(t.dataset.isi) : {}, t.dataset.isi || t.closest('#cepat') ? t.textContent : t.querySelector('b').textContent); });
$('#kirim').addEventListener('submit', ev => { ev.preventDefault(); const t = $('#pesan').value.trim(); if (!t) return; $('#pesan').value = ''; dariSaya(t); proses(t); });
alur.addEventListener('submit', ev => { ev.preventDefault(); const f = ev.target, h = formulir[f.dataset.form](Object.fromEntries(new FormData(f))), s = f.querySelector('.salah'); s.textContent = h.salah || ''; if (!h.salah) { dariSaya(h.saya); dariBot(h.html); } });
alur.addEventListener('change', ev => { const f = ev.target.form; if (!f) return; if (f.dataset.form === 'simulasi' && ev.target.name === 'motor') { const m = motorDari(ev.target.value); f.querySelector('.bantu').textContent = rentangDP(m); f.dp.value = (m.tabel[0][0] * 1000).toLocaleString('id-ID'); } if (f.dataset.form === 'booking' && ev.target.name === 'tgl') f.jam.innerHTML = pilihanJam(f.tgl.value, f.jam.value); });
alur.addEventListener('input', ev => { if (['dp', 'harga'].includes(ev.target.name)) { const n = angka(ev.target.value); ev.target.value = n ? n.toLocaleString('id-ID') : ''; } });
$('#bukaLaci').addEventListener('click', () => { $('#laci').classList.add('buka'); $('#tirai').hidden = false; $('#tutupLaci').focus(); });
$('#tutupLaci').addEventListener('click', tutupMenu); $('#tirai').addEventListener('click', tutupMenu);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') tutupMenu(); });
$('#reset').addEventListener('click', mulai);
$('#hapusData').addEventListener('click', () => { simpan('booking', []); tutupMenu(); dariBot('<p>Data booking di perangkat ini sudah dihapus.</p>'); });
$('#saklarAI').checked = ambil('ai', false); $('#saklarAI').addEventListener('change', ev => simpan('ai', ev.target.checked));
const temaKini = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.documentElement.dataset.theme = ambil('tema', temaKini());
$('#tema').addEventListener('click', () => { const t = temaKini() === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; simpan('tema', t); });
mulai();
setTimeout(() => { const t = performance.now(); model = new PengenalMaksud(KORPUS); window.HOVA = { model, putuskan, cariCicilan, latihMs: Math.round(performance.now() - t) }; $('#kondisi').textContent = 'Prototipe, siap dipakai'; if (antre) { proses(antre); antre = null; } }, 60);
}
