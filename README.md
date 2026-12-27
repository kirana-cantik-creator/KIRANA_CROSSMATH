# KIRANA CROSSMATH
Puzzle matematika silang (HTML5/PWA/Android). Developer & © **KIRANA CANTIK**.

## Struktur
```
index.html, manifest.webmanifest, sw.js
css/style.css
js/config.js   konfigurasi online (opsional)
js/engine.js   generator + solver
js/core.js     penyimpanan, bahasa, suara
js/meta.js     koin, XP, misi, peti, achievement
js/online.js   akun, cloud, leaderboard (Supabase)
js/game.js     gameplay dan mode
js/ui.js       halaman dan navigasi
js/app.js      awal aplikasi
assets/        logo, maskot, ikon
supabase/schema.sql
android/       proyek WebView
.github/workflows/apk.yml
tests/         uji mesin puzzle dan uji browser
```

## Menjalankan di komputer
Buka `index.html`, atau `python3 -m http.server` lalu buka http://localhost:8000 (mode offline/PWA butuh http/https).

## GitHub Pages
1. Buat repository baru, unggah **isi** ZIP (index.html harus di akar).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. Buka `https://NAMA.github.io/REPO/` sekali saat online; sesudah itu bisa dimainkan offline.

Setiap memperbarui game, naikkan `VERSION` di `sw.js`.

## Membuat APK
**Lewat GitHub (tanpa komputer):**
1. Pastikan berkas `.github/workflows/apk.yml` ikut terunggah. Folder berawalan titik sering terlewat saat unggah dari HP: buat manual lewat *Add file → Create new file*, ketik nama `.github/workflows/apk.yml`, lalu tempel isinya.
2. Tab **Actions** → *Build APK* → *Run workflow*.
3. Setelah centang hijau, unduh artifact **KIRANA-CROSSMATH-APK**, ekstrak, pasang `app-debug.apk` (izinkan "sumber tidak dikenal").

**Lewat Android Studio:** Open folder `android` → Build → Build APK(s).

APK debug cocok untuk uji coba. Untuk Play Store buat keystore sendiri lalu *Generate Signed Bundle* dan naikkan `targetSdk` sesuai syarat Play terbaru. Simpan keystore; jangan unggah ke repo.

## Online (opsional)
1. Buat proyek di supabase.com, jalankan `supabase/schema.sql` di SQL Editor.
2. Isi `js/config.js` dengan Project URL dan kunci **publishable/anon** (jangan service_role).
3. Aktifkan Authentication → Email. Untuk APK, konfirmasi email bisa dimatikan agar pendaftaran langsung aktif.

Catatan: skor dikirim dari perangkat pemain sehingga bisa dimanipulasi; jangan dipakai untuk lomba berhadiah. Tanpa konfigurasi, game berjalan penuh offline.

## Aturan permainan
- × dan ÷ dihitung sebelum + dan −. Hasil bagi selalu bulat.
- Pemain mengetik sendiri angkanya (1 sampai batas tingkat); setiap puzzle hanya punya satu solusi. Pilihan angka ada di menu Bantuan.
- Bintang 3: tanpa hint dan maksimal 1 salah; 2: maksimal 1 hint dan 3 salah.
- Classic: 6.000 level (Beginner–Master, masing-masing 1.000).

## Pengujian
```
node tests/test-engine.js
pip install playwright && python3 -m playwright install chromium && python3 tests/e2e.py
```
