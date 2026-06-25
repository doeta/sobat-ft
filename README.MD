<div align="center">
  <img src="assets/images/icon.png" alt="Sobat FT Icon" width="128" height="128">
  <h1>Sobat FT</h1>
  <p><b>Ekstensi Auto-submit dan Captcha untuk Pendaftaran Food Truck UNDIP</b></p>
</div>

Ekstensi Google Chrome modern yang dirancang untuk mempermudah proses pendaftaran event Food Truck. Ekstensi ini mengotomatiskan refresh halaman, pemilihan lokasi secara cerdas, dan menyediakan UI yang mulus untuk memecahkan CAPTCHA gambar berbasis sesi langsung dari popup ekstensi.

## Demo / Screenshot

![Sobat FT](assets/images/Sobat%20FT.png)

![Demo GIF](https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExNGl5cDEzcTR4cDVrNHM4NWhxYWhtMDZxYWltM3plcndicjNyZ2xkNCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l81k81N9znEqHYmtRz/giphy.gif)

## Fitur

- **Eksekusi Otomatis**: Menjalankan pengiriman formulir secara otomatis pada waktu target yang ditentukan (10:00).
- **Pemilihan Lokasi Cerdas**: Memilih lokasi yang diinginkan secara otomatis sambil memfilter jadwal yang kedaluwarsa atau penuh. Dilengkapi dengan mekanisme fallback (cadangan).
- **UI CAPTCHA Terintegrasi**: Mengekstrak gambar CAPTCHA langsung dari halaman pendaftaran dan menampilkannya dalam antarmuka popup minimalis yang modern, memungkinkan pengguna untuk menyelesaikannya tanpa mengganggu alur.
- **Status Validasi Real-Time**: Popup ekstensi memberikan umpan balik langsung (Standby, Validating, Verified, Incorrect) yang tersinkronisasi dengan background script.


## Instalasi

1. Clone atau unduh repositori ini ke komputer lokal Anda.
2. Buka Google Chrome dan navigasikan ke `chrome://extensions/`.
3. Aktifkan **Developer mode** (Mode Pengembang) di sudut kanan atas.
4. Klik **Load unpacked** dan pilih direktori yang berisi proyek ini.

## Cara Penggunaan

1. Buka halaman pendaftaran event (`form.undip.ac.id`) beberapa menit sebelum waktu target.
2. Klik ikon ekstensi di toolbar Chrome untuk membuka popup **Sobat FT**.
3. Pilih lokasi target pilihan Anda dari menu dropdown dan ubah status ke **ON**.
4. Gambar CAPTCHA akan muncul di popup. Ketik karakter ke dalam kolom input dan klik **Submit Captcha**.
5. Biarkan jendela browser terbuka; bot akan menyegarkan halaman secara otomatis, menerapkan jawaban CAPTCHA Anda, dan mengeksekusi urutan formulir tepat pada pukul 10:00.
6. Jika CAPTCHA salah, popup akan memberi tahu Anda untuk memuat ulang dan mencoba lagi.

## Konfigurasi

Konfigurasi waktu tingkat lanjut (jam target, interval, batas percobaan ulang) dapat dimodifikasi secara langsung di dalam `content.js` di bawah objek `CONFIG`.

## Lisensi

MIT License

Copyright (c) 2026 dutaadips

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
