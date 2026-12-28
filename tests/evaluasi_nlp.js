/* Evaluasi klasifikasi intent: validasi silang 5 lipat pada korpus latih, lalu data uji terpisah. */
const { KORPUS } = require('../src/js/korpus.js'); const { PengenalMaksud, ekstrakEntitas, tokenisasi, fitur } = require('../src/js/nlp.js');
const kelas = Object.keys(KORPUS); const semua = kelas.flatMap(k => KORPUS[k].map((t, i) => ({ k, t, i })));
class NaiveBayes { constructor(korpus, a = 0.1) { this.kelas = Object.keys(korpus); const V = new Set(); this.c = this.kelas.map(k => { const m = new Map(); let n = 0; korpus[k].forEach(t => fitur(tokenisasi(ekstrakEntitas(t).teksBertanda)).forEach((w, f) => { m.set(f, (m.get(f) || 0) + w); n += w; V.add(f); })); return { m, n, d: korpus[k].length }; }); this.V = V; this.a = a; this.N = this.c.reduce((s, x) => s + x.d, 0); }
  kenali(t) { const f = fitur(tokenisasi(ekstrakEntitas(t).teksBertanda)); const s = this.c.map(c => { let l = Math.log(c.d / this.N); f.forEach((w, k) => { if (this.V.has(k)) l += w * Math.log(((c.m.get(k) || 0) + this.a) / (c.n + this.a * this.V.size)); }); return l; }); return { intent: this.kelas[s.indexOf(Math.max(...s))] }; } }
function metrik(pas) { const K = [...new Set(pas.map(x => x.k))]; const f1 = K.map(k => { const tp = pas.filter(x => x.k === k && x.p === k).length, fp = pas.filter(x => x.k !== k && x.p === k).length, fn = pas.filter(x => x.k === k && x.p !== k).length; const pr = tp / (tp + fp || 1), rc = tp / (tp + fn || 1); return { k, n: tp + fn, pr, rc, f1: pr + rc ? 2 * pr * rc / (pr + rc) : 0 }; }); return { n: pas.length, akurasi: pas.filter(x => x.k === x.p).length / pas.length, makroF1: f1.reduce((s, x) => s + x.f1, 0) / f1.length, per: f1 }; }
function cv(Model, lipat = 5) { const pas = []; for (let l = 0; l < lipat; l++) { const latih = {}; kelas.forEach(k => latih[k] = KORPUS[k].filter((_, i) => i % lipat !== l)); const m = new Model(latih); semua.filter(x => x.i % lipat === l).forEach(x => { const h = m.kenali(x.t); pas.push({ ...x, p: h.intent, y: h.yakin }); }); } return pas; }
if (require.main === module) {
  console.log('contoh latih', semua.length, 'kelas', kelas.length);
  const a = cv(PengenalMaksud), b = cv(NaiveBayes); const ma = metrik(a), mb = metrik(b);
  console.log('CV5 LogReg', ma.akurasi.toFixed(3), ma.makroF1.toFixed(3), '| NaiveBayes', mb.akurasi.toFixed(3), mb.makroF1.toFixed(3));
  if (process.argv.includes('-v')) a.filter(x => x.k !== x.p).forEach(x => console.log('  salah:', x.k, '->', x.p, (x.y || 0).toFixed(2), '|', x.t));
}
module.exports = { metrik, cv, NaiveBayes, semua, kelas };
