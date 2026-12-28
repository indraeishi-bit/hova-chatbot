# HOVA v2.0 (Honda Virtual Assistant)

Prototipe chatbot layanan pelanggan dealer motor berbahasa Indonesia. Dibuat untuk Luaran 5, UAS Sistem Informasi, dengan studi kasus Honda Bintang Motor Bandung.

> Prototipe tugas kuliah, bukan layanan resmi dealer. Data SPK dan booking adalah contoh. Jangan memasukkan data pelanggan asli.

## Menjalankan

Buka `index.html` di browser. Tidak perlu instalasi, server, atau koneksi internet.

## Fitur

| Fitur | Contoh pesan |
|---|---|
| Harga motor | `scoopy otr nya berapaan` |
| Simulasi cicilan | `klo dp 3jt beat cicilan nya brp yg 35 bln` |
| Diskon brosur | `di brosur beat nya 18.900.000, itu diskon brp?` |
| Syarat kredit | `syarat kredit apa saja` |
| Status SPK | `cek spk 002`, nama pemohon `Budi Santoso` |
| Booking servis | `besok bisa servis jam 10` |
| Cek booking | `cek BK-261222-001`, nomor polisi `XX 0001 AA` |
| Pengingat servis (simulasi) | `ntar diingetin ga kalo udah waktunya servis` |
| Hubungi admin | `mau ngobrol sama admin` |

## Cara kerja

1. `src/js/nlp.js` mengambil data dari pesan (motor, uang, tenor, tanggal, jam, kode) dan merapikan singkatan.
2. Kata, pasangan kata, dan potongan empat huruf diberi bobot TF-IDF.
3. Regresi logistik menghitung peluang 12 kelas maksud pesan. Model dilatih di browser dari 910 kalimat di `src/js/korpus.js`.
4. Jika peluang di bawah 45%, HOVA bertanya balik.
5. Harga dan cicilan dibaca dari tabel di `src/js/data.js`. AI tidak membuat angka.

Nyalakan "Tampilkan cara HOVA memahami pesan" di menu untuk melihat peluang tiap maksud.

## Struktur

```
index.html      hasil gabungan, siap dibuka
bangun.py       menggabungkan src menjadi index.html
src/            HTML, CSS, font, dan JavaScript
tests/          skrip dan hasil pengujian
docs/           panduan pengguna dan naskah video
```

Setelah mengubah berkas di `src`, jalankan `python bangun.py`.

## Pengujian

| Uji | Hasil |
|---|---|
| Uji fungsi, 35 skenario | 35 lulus (34 pada putaran pertama, satu diperbaiki) |
| Validasi silang 5 lipatan, 910 kalimat | 94,5% (Naive Bayes 91,3%) |
| Data uji terpisah, 120 kalimat | 93,3% (Naive Bayes 90,8%) |

Kalimat latih dan uji dibuat kelompok, belum dari percakapan pelanggan. Pengujian memakai Google Chrome.

```
node tests/evaluasi_nlp.js
node tests/uji_terpisah.js
npm install playwright && npx playwright install chromium
node tests/uji_ui.js
```

## Menerbitkan di GitHub Pages

1. Buat repositori baru, lalu unggah semua isi folder ini.
2. Buka Settings, Pages, pilih branch `main` dan folder `/ (root)`, lalu simpan.
3. Tunggu sampai alamat situs muncul di halaman yang sama.

## Batasan

- Data booking hanya tersimpan di browser pengguna.
- Pengingat servis ditampilkan sebagai contoh, belum dikirim.
- Nomor WhatsApp admin belum diisi (`adminWA` di `src/js/data.js`).
- Jumlah pit dan jam servis adalah asumsi.
- Verifikasi SPK berjalan di browser. Versi produksi harus memindahkannya ke server.

## Penggunaan AI

Kode disusun dengan bantuan AI (Gemini pada versi awal, Claude pada versi 2.0), lalu diuji dan diperiksa kelompok.
