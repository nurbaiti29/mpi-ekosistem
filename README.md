# Ekosistem: Rahasia Hutan

Media pembelajaran interaktif IPAS untuk kelas 5 SD. Materi mencakup komponen biotik dan abiotik, rantai dan jaring-jaring makanan, serta keseimbangan ekosistem.

**Tahap 1:** login profil → video intro dengan tombol Lanjut → menu Ruang Jelajah, tujuan pembelajaran, galeri video, buku materi 3 halaman, peta kuis dengan karakter berjalan dari START ke FINISH, dan sertifikat.

## Cara membuka

1. Buka `index.html` lewat server statis, atau kunjungi GitHub Pages setelah publikasi.
2. Untuk versi lokal, jalankan server dari folder ini, misalnya `python -m http.server 8000`, lalu buka `http://localhost:8000`.
3. Service worker hanya aktif lewat `http://` atau `https://`, bukan `file://`.

## Fitur

| Bagian | Isi |
| --- | --- |
| Login | Nama panggilan, kelas, dan sekolah. Tanpa kata sandi; profil disimpan di `localStorage`; karakter memakai PNG transparan `2-karakter`. |
| Video intro | Setelah login, video `1-videobg` tampil dengan tombol Lanjut. |
| Beranda | Slide “Ruang Jelajah” muncul setelah video intro; tombol Tujuan, Materi, Video, dan Kuis muncul satu per satu dengan efek pop-up. |
| Tujuan | Tiga tujuan pembelajaran dari aset revisi, ditampilkan sebagai kartu. |
| Video | Galeri tiga video: pembuka, mengenal ekosistem, dan rantai makanan. |
| Materi | Tiga halaman: video 1, video 2, dan slide 3. Setiap halaman punya poin kunci. |
| Peta kuis | Latar peta hutan, karakter berdiri di dekat START, berjalan ke stasiun 1, 2, 3, lalu FINISH. |
| Kuis | Tiga soal pilihan ganda dengan umpan balik video benar/salah dan pembahasan. |
| Sertifikat | Nama, kelas/sekolah, nilai, bintang, tanggal, dan tombol cetak. |
| Suara | Efek suara Web Audio; video materi dan umpan balik memakai audio asli. |

## Alur peta

1. Karakter berada di dekat papan **START**.
2. Soal 1 benar → karakter berjalan ke stasiun **1 Ekosistem**.
3. Soal 2 benar → karakter berjalan ke stasiun **2 Energi**.
4. Soal 3 benar → karakter berjalan ke stasiun **3 Harmoni**, lalu ke peti **FINISH**.
5. Sertifikat terbuka.

Jawaban salah menampilkan video "Jangan menyerah" dan soal yang sama bisa dicoba lagi. Nilai dihitung dari jawaban benar pada percobaan pertama.

## Struktur folder

```
mpi-ekosistem/
├── index.html
├── manifest.webmanifest
├── sw.js
├── .nojekyll
├── css/style.css
├── js/app.js
└── assets/
    ├── fonts/      Baloo 2 + lisensi OFL
    ├── img/        peta, slide materi 3, karakter transparan, ikon
    ├── ui/         latar Ruang Jelajah, judul, tombol menu, kartu tujuan
    └── video/      intro, materi 1, materi 2, benar, salah
```

## Sumber aset

Aset awal berasal dari folder `MPI Ekosistem` yang diberikan pengguna:

- `9-slideisi.png` → latar peta kuis
- `7-slideisi.png` → slide materi 3
- `1-videobg.mp4` → video pembuka “Misi Rahasia Hutan” (IPAS Kelas 5 SD)
- `2-bg.png`, `2-karakter.png`, `2-judul.png` → latar, karakter, dan judul Ruang Jelajah
- `2-btntujuan.png`, `2-btnmateri.png`, `2-btnvideo.png`, `2-btnkuis.png`, `btnmulai.png` → tombol menu
- `3-tujuan.png`, `3-point1.png`–`3-point3.png` → layar tujuan pembelajaran
- `5-videomateri.mp4` → video materi 1
- `6-animasimateri.mp4` → video materi 2
- `13-animasijawabanbenar.mp4` dan `14-animasijawabansalah.mp4` → umpan balik
- `5-karakter.mp4` dan `9-animasikarakter.mp4` → sumber karakter; latar putih dihapus dan disimpan sebagai PNG transparan
- Font Baloo 2 dari proyek MPI sebelumnya, lisensi SIL OFL.

## Catatan teknis

- Satu halaman statis, tanpa framework dan tanpa server.
- Navigasi memakai hash (`#login`, `#home`, `#materi`, `#peta`, `#sertifikat`).
- Kemajuan disimpan di `localStorage` dengan kunci `mpi-ekosistem-v1`.
- Karakter diposisikan dengan persentase terhadap peta, lalu dianimasikan dengan transisi `left`/`top` dan keyframe berjalan.
- Video tidak disimpan oleh service worker karena berukuran besar; file inti tetap tersedia offline.
- Video sudah dikompres ke H.264 sekitar 2,2 Mbps dengan audio AAC 96 kbps.
- Peta, slide materi, dan kartu tujuan disimpan sebagai JPEG (kualitas 90–92), karakter serta tombol sebagai PNG transparan yang diperkecil. Total aset sekitar 15,3 MB.

## Keterbatasan yang diketahui

- Teks pada video materi dan slide berasal dari aset AI dan tidak dapat diedit tanpa membuat ulang aset. Beberapa typo masih terlihat di video, misalnya "hubugan" dan "mikrorganisme". Teks soal dan UI aplikasi ditulis ulang di HTML.
- Karakter pada peta adalah potongan diam dari video; gerakannya hanya perpindahan posisi dan animasi berjalan, bukan animasi anggota tubuh.
- Video masih beresolusi 720p dan belum dikompres ulang.

## Publikasi GitHub Pages

- Repositori: `https://github.com/nurbaiti29/mpi-ekosistem`
- Sumber Pages: branch `main`, folder root, dengan `.nojekyll`.
- Situs: `https://nurbaiti29.github.io/mpi-ekosistem/`
- Setiap push ke `main` memicu build ulang GitHub Pages.