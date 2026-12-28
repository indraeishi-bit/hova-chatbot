/* Mesin pemahaman bahasa HOVA: normalisasi, ekstraksi entitas, dan klasifikasi intent.
   Model dilatih di browser dari KORPUS saat halaman dibuka, tanpa server dan tanpa kunci API. */
const SINGKATAN = {
  brp: 'berapa', brpa: 'berapa', berapaan: 'berapa', brapa: 'berapa', hrg: 'harga', hrga: 'harga', yg: 'yang', dg: 'dengan', dgn: 'dengan',
  gmn: 'bagaimana', gimana: 'bagaimana', gmna: 'bagaimana', bgmn: 'bagaimana', gk: 'tidak', ga: 'tidak', gak: 'tidak', nggak: 'tidak', ngga: 'tidak',
  tdk: 'tidak', blm: 'belum', blum: 'belum', udah: 'sudah', udh: 'sudah', sdh: 'sudah', dah: 'sudah', sy: 'saya', aku: 'saya', gw: 'saya', gue: 'saya',
  mw: 'mau', pengen: 'ingin', pingin: 'ingin', kpn: 'kapan', bln: 'bulan', thn: 'tahun', jt: 'juta', service: 'servis', serpis: 'servis', servise: 'servis',
  svc: 'servis', bengkelnya: 'bengkel', boking: 'booking', bookingan: 'booking', cicil: 'cicilan', nyicil: 'cicilan', cicilanya: 'cicilan',
  angsurannya: 'angsuran', kridit: 'kredit', kreditan: 'kredit', min: '', mimin: 'admin', whatsapp: 'wa', watsap: 'wa', dmn: 'dimana', mana: 'dimana',
  makasi: 'makasih', trims: 'makasih', thx: 'makasih', tks: 'makasih', trimakasih: 'makasih', antrian: 'antrean', reservasi: 'booking',
  persyaratan: 'syarat', persyaratannya: 'syarat', dokumen: 'berkas', promonya: 'promo', diskonnya: 'diskon', acc: 'disetujui', approve: 'disetujui',
  approved: 'disetujui', motornya: 'motor', dpnya: 'dp', tlp: 'telepon', telp: 'telepon', hub: 'hubungi', info: 'info', dong: '', ya: '', kak: '', sih: '', deh: '', nih: ''
};
const HENTI = new Set(['dan', 'di', 'ke', 'itu', 'ini', 'untuk', 'yang', 'dengan', 'atau', 'buat', 'kalau', 'pak', 'bu', 'gan', 'sama']);

const POLA_MOTOR = [
  { id: 'vario125', re: /\b(all new )?vario\s?125\b/g }, { id: 'vario160', re: /\b(all new )?vario\s?160\b/g },
  { id: 'cb150r', re: /\b(cb\s?150\s?r|cb\s?150(?!\s?x)|cb150r?|street\s?fire)\b/g }, { id: 'pcx160', re: /\bpcx(\s?160)?\b/g },
  { id: 'scoopy', re: /\b(scoopy|scopy|skupi|scoppy)\b/g }, { id: 'beat', re: /\b(beat|bit|biet)\b(?!\s?street)/g }
];
const MOTOR_LAIN = /\b(beat\s?street|supra(\s?x)?|crf|genio|vario\s?1[15]0|adv(\s?160)?|forza|cbr(\s?\d+r?r?)?|rebel|stylo|revo|sonic|cb\s?150\s?x|verza|gold\s?wing|mio|nmax|aerox|lexi|ninja|satria|vespa|em1|icon\s?e)\b/g;
const BULAN = { januari: 1, jan: 1, februari: 2, feb: 2, maret: 3, mar: 3, april: 4, apr: 4, mei: 5, juni: 6, jun: 6, juli: 7, jul: 7, agustus: 8, agu: 8, september: 9, sep: 9, oktober: 10, okt: 10, november: 11, nov: 11, desember: 12, des: 12 };
const HARI = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6 };
const TENOR = [11, 17, 23, 29, 35];

function isoLokal(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

/* Mengambil entitas dan mengganti kemunculannya dengan penanda, misalnya "dp 3 juta" menjadi "dp _uang_". */
function ekstrakEntitas(teks, sekarang = new Date()) {
  let t = ' ' + teks.toLowerCase().replace(/customer service/g, 'cs').replace(/terima\s?kasih/g, 'makasih').replace(/[“”"!?;()]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const e = { motor: [], motorLain: null, uang: null, tenor: null, tenorAsli: null, spk: null, booking: null, polisi: null, tanggal: null, jam: null, jenis: null };
  let m;
  if ((m = t.match(/\bbk[-\s]?(\d{6})[-\s]?(\d{3})\b/))) { e.booking = `BK-${m[1]}-${m[2]}`; t = t.replace(m[0], ' _kodebk_ '); }
  if ((m = t.match(/\bspk[-\s]?(?:saya )?(?:nomor |no\.? ?)?(\d{1,3})\b/))) { e.spk = `SPK-${m[1].padStart(3, '0')}`; t = t.replace(m[0], ' _kodespk_ '); }
  if ((m = t.match(MOTOR_LAIN))) { e.motorLain = m[0].trim(); t = t.replace(MOTOR_LAIN, ' _motorlain_ '); }
  for (const p of POLA_MOTOR) if (p.re.test(t)) { p.re.lastIndex = 0; e.motor.push(p.id); t = t.replace(p.re, ' _motor_ '); }
  if (/\bvario\b/.test(t)) { // "vario" tanpa cc: cari angka 125/160 di kalimat, jika tidak ada ambil keduanya
    const cc = ['125', '160'].filter(c => new RegExp(`\\b${c}\\b`).test(t));
    (cc.length ? cc : ['125', '160']).forEach(c => e.motor.push('vario' + c)); t = t.replace(/\bvario\b/g, ' _motor_ ').replace(/\b(125|160)\b/g, ' ');
  } else if (e.motor.includes('vario125') && /\b160\b/.test(t)) { e.motor.push('vario160'); t = t.replace(/\b160\b/g, ' _motor_ '); }
  else if (e.motor.includes('vario160') && /\b125\b/.test(t)) { e.motor.push('vario125'); t = t.replace(/\b125\b/g, ' _motor_ '); }
  // Uang: "3 juta", "3,5jt", "500rb", "19.000.000"
  if ((m = t.match(/(?:rp\.?\s?)?(\d+(?:[.,]\d+)?)\s?(juta(?:an)?|jt(?:an)?)\b/))) { e.uang = Math.round(parseFloat(m[1].replace(',', '.')) * 1e6); t = t.replace(m[0], ' _uang_ '); }
  else if ((m = t.match(/(?:rp\.?\s?)?(\d+(?:[.,]\d+)?)\s?(ribu(?:an)?|rb(?:an)?|k)\b/))) { e.uang = Math.round(parseFloat(m[1].replace(',', '.')) * 1e3); t = t.replace(m[0], ' _uang_ '); }
  else if ((m = t.match(/(?:rp\.?\s?)?(\d{1,3}(?:\.\d{3}){1,3}|\d{6,9})\b/))) { e.uang = parseInt(m[1].replace(/\./g, ''), 10); t = t.replace(m[0], ' _uang_ '); }
  // Tenor: "35 bulan", "tenor 29", "23x", "3 tahun" dibulatkan ke tenor tabel terdekat
  if ((m = t.match(/\b(\d{1,2})\s?(?:bulan|bln|x|kali)\b/)) || (m = t.match(/\btenor\s?(\d{1,2})\b/))) { e.tenorAsli = +m[1]; t = t.replace(m[0], ' _tenor_ '); }
  else if ((m = t.match(/\b(\d|satu|dua|tiga|setahun)\s?(?:tahun|thn)?\b/)) && /\b(\d|satu|dua|tiga)\s?(tahun|thn)\b|\bsetahun\b/.test(t)) {
    const x = t.match(/\b(\d|satu|dua|tiga)\s?(tahun|thn)\b|\bsetahun\b/); const n = { satu: 1, dua: 2, tiga: 3 }[x[1]] || (x[1] ? +x[1] : 1);
    e.tenorAsli = n * 12; t = t.replace(x[0], ' _tenor_ ');
  }
  if (e.tenorAsli) e.tenor = TENOR.reduce((a, b) => Math.abs(b - e.tenorAsli) < Math.abs(a - e.tenorAsli) ? b : a);
  // Tanggal dan jam
  const hari = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
  const geser = n => { const d = new Date(hari); d.setDate(d.getDate() + n); return isoLokal(d); };
  if ((m = t.match(/\bbesok lusa\b|\blusa\b/))) { e.tanggal = geser(2); t = t.replace(m[0], ' _tgl_ '); }
  else if ((m = t.match(/\b(besok|bsk)\b/))) { e.tanggal = geser(1); t = t.replace(m[0], ' _tgl_ '); }
  else if ((m = t.match(/\bhari ini\b|\bsekarang\b/)) && /servis|service|booking|bengkel|oli/.test(t)) { e.tanggal = geser(0); t = t.replace(m[0], ' _tgl_ '); }
  else if ((m = t.match(/\b(?:hari )?(minggu|senin|selasa|rabu|kamis|jum'?at|sabtu)\b/))) { let n = (HARI[m[1]] - hari.getDay() + 7) % 7; e.tanggal = geser(n || 7); t = t.replace(m[0], ' _tgl_ '); }
  else if ((m = t.match(/\b(?:tanggal |tgl )?(\d{1,2})\s(januari|jan|februari|feb|maret|mar|april|apr|mei|juni|jun|juli|jul|agustus|agu|september|sep|oktober|okt|november|nov|desember|des)\b/)) || (m = t.match(/\b(?:tanggal |tgl )(\d{1,2})\b/))) {
    const b = m[2] ? BULAN[m[2]] - 1 : hari.getMonth(); let d = new Date(hari.getFullYear(), b, +m[1]);
    if (d < hari) d = m[2] ? new Date(hari.getFullYear() + 1, b, +m[1]) : new Date(hari.getFullYear(), b + 1, +m[1]);
    e.tanggal = isoLokal(d); t = t.replace(m[0], ' _tgl_ ');
  }
  if ((m = t.match(/\b(?:jam|pukul)\s?(\d{1,2})(?:[.:](\d{2}))?\s?(pagi|siang|sore)?/))) {
    let j = +m[1]; if ((m[3] === 'siang' || m[3] === 'sore') && j < 8) j += 12; if (!m[3] && j >= 1 && j <= 4) j += 12;
    e.jam = `${String(j).padStart(2, '0')}:00`; t = t.replace(m[0], ' _jam_ ');
  }
  if ((m = t.match(/\b([a-z]{1,2})\s?(\d{1,4})\s?([a-z]{1,3})\b/)) && !/^(rp|dp|di|ke)$/.test(m[1])) { e.polisi = `${m[1]} ${m[2]} ${m[3]}`.toUpperCase(); t = t.replace(m[0], ' _plat_ '); }
  if (/\bkpb\b|servis gratis/.test(t)) e.jenis = 'kpb'; else if (/servis besar|turun mesin|overhaul/.test(t)) e.jenis = 'besar'; else if (/\boli\b|servis ringan|tune up/.test(t)) e.jenis = 'ringan';
  e.motor = [...new Set(e.motor)];
  return { entitas: e, teksBertanda: t.trim() };
}

function tokenisasi(teksBertanda) {
  return teksBertanda.replace(/[^a-z0-9_\s-]/g, ' ').split(/[\s-]+/).filter(Boolean)
    .map(k => k in SINGKATAN ? SINGKATAN[k] : k)
    .map(k => k.length > 5 && !k.startsWith('_') ? k.replace(/(nya|kah|lah)$/, '') : k)
    .filter(k => k && !HENTI.has(k) && !/^\d+$/.test(k));
}

/* Fitur: kata, pasangan kata, dan potongan 4 huruf (agar tahan salah ketik). */
function fitur(tokens) {
  const f = new Map(); const add = (k, w) => f.set(k, (f.get(k) || 0) + w);
  tokens.forEach((k, i) => {
    add('w:' + k, 1);
    if (i) add('b:' + tokens[i - 1] + ' ' + k, 0.7);
    if (!k.startsWith('_')) { const s = `^${k}$`; for (let j = 0; j + 4 <= s.length; j++) add('c:' + s.slice(j, j + 4), 0.35); }
  });
  return f;
}

/* Regresi logistik multikelas (softmax) atas bobot TF-IDF, dilatih dengan gradient descent. */
class PengenalMaksud {
  constructor(korpus, opsi = {}) {
    this.opsi = Object.assign({ epoch: 30, laju: 1.2, reg: 0.0006 }, opsi);
    this.kelas = Object.keys(korpus);
    const contoh = [];
    this.kelas.forEach((k, y) => korpus[k].forEach(t => contoh.push({ y, f: fitur(tokenisasi(ekstrakEntitas(t).teksBertanda)) })));
    this.latih(contoh);
  }
  latih(contoh) {
    const df = new Map(); contoh.forEach(c => c.f.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)));
    this.kosakata = new Map([...df.keys()].map((k, i) => [k, i]));
    const N = contoh.length, V = this.kosakata.size, K = this.kelas.length;
    this.idf = new Float64Array(V); this.kosakata.forEach((i, k) => { this.idf[i] = Math.log((1 + N) / (1 + df.get(k))) + 1; });
    this.W = Array.from({ length: K }, () => new Float64Array(V)); this.b = new Float64Array(K);
    const X = contoh.map(c => this.vektor(c.f)), jml = new Array(K).fill(0); contoh.forEach(c => jml[c.y]++);
    const bobot = jml.map(n => N / (K * n)); // penyeimbang jumlah contoh per kelas
    const { epoch, laju, reg } = this.opsi;
    for (let ep = 0; ep < epoch; ep++) {
      const lr = laju / (1 + ep * 0.01);
      for (let s = 0; s < N; s++) {
        const i = (s * 7919 + ep * 31) % N, x = X[i], p = this.softmax(x), w = bobot[contoh[i].y];
        for (let k = 0; k < K; k++) {
          const g = w * (p[k] - (k === contoh[i].y ? 1 : 0)); if (Math.abs(g) < 1e-5) continue;
          const Wk = this.W[k]; for (const [j, v] of x) Wk[j] -= lr * (g * v + reg * Wk[j]); this.b[k] -= lr * g * 0.1;
        }
      }
    }
    this.jumlahContoh = N;
  }
  vektor(f) {
    const v = []; let n = 0; f.forEach((tf, k) => { const i = this.kosakata.get(k); if (i !== undefined) { const x = tf * this.idf[i]; v.push([i, x]); n += x * x; } });
    n = Math.sqrt(n) || 1; return v.map(([i, x]) => [i, x / n]);
  }
  softmax(x) {
    const z = this.W.map((Wk, k) => { let s = this.b[k]; for (const [j, v] of x) s += Wk[j] * v; return s; });
    const mx = Math.max(...z), ex = z.map(a => Math.exp(a - mx)), t = ex.reduce((a, b) => a + b, 0); return ex.map(a => a / t);
  }
  kenali(teks, sekarang) {
    const { entitas, teksBertanda } = ekstrakEntitas(teks, sekarang), tokens = tokenisasi(teksBertanda), x = this.vektor(fitur(tokens));
    const dikenal = tokens.filter(k => this.kosakata.has('w:' + k)).length;
    const p = this.softmax(x), urut = p.map((v, k) => ({ intent: this.kelas[k], p: v })).sort((a, b) => b.p - a.p);
    return { entitas, tokens, dikenal, urut, intent: urut[0].intent, yakin: x.length ? urut[0].p : 0, selisih: urut[0].p - urut[1].p };
  }
}
if (typeof module !== 'undefined') module.exports = { PengenalMaksud, ekstrakEntitas, tokenisasi, fitur, TENOR };
