# Panduan pengguna HOVA

## Untuk pelanggan

1. Buka HOVA di HP atau komputer. Tunggu sampai tulisan di bawah nama HOVA menjadi "siap dipakai".
2. Ketik pertanyaan seperti di WhatsApp, atau tekan menu di atas kolom ketik.

| Kebutuhan | Yang dilakukan |
|---|---|
| Melihat harga | Ketik "harga scoopy", atau tekan Harga motor |
| Menghitung cicilan | Ketik tipe, DP, dan tenor: "cicilan beat dp 3 juta 35 bulan" |
| Mengecek diskon | Ketik "di brosur beat 18,9 juta" |
| Melihat status pengajuan | Ketik kode SPK, lalu isi nama pemohon. Contoh: SPK-002, Budi Santoso |
| Booking servis | Ketik "besok bisa servis jam 10", isi formulir, simpan kode booking |
| Mengecek booking | Ketik kode booking, lalu isi nomor polisi. Contoh: BK-261222-001, XX 0001 AA |
| Menghubungi admin | Tekan Hubungi admin, WhatsApp terbuka dengan pesan yang sudah terisi |
| Menghapus data | Buka menu, tekan "Hapus booking di perangkat ini" |

Setelah lima kali salah mengisi nama atau nomor polisi, verifikasi dikunci selama satu menit.

## Untuk pengelola

1. Isi nomor WhatsApp admin di `src/js/data.js`, baris `adminWA`, dengan format `62...`.
2. Jika price list berubah, perbarui harga OTR, periode, dan tabel cicilan di berkas yang sama.
3. Untuk menambah contoh kalimat, tulis di `src/js/korpus.js`. Model dilatih ulang saat halaman dibuka.
4. Jalankan `python bangun.py` untuk membuat ulang `index.html`.
