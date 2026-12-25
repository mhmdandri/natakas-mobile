# Natakas untuk Android dan iOS

Aplikasi Expo SDK 58 ini mengakses API Go secara langsung. Antarmuka memakai React Native. Widget Cloudflare Turnstile memakai halaman Next.js di dalam WebView. Login Google membuka browser sistem.

## Pengembangan

1. Jalankan backend Go dan database sesuai petunjuk di folder backend. Pastikan API dapat dijangkau dari perangkat. Port bawaan pengembangan adalah 8080.
2. Dari folder mobile, jalankan `npm ci` bila dependensi belum terpasang. Salin `.env.example` ke `.env.local` dan ganti alamat dengan host yang dapat dijangkau ponsel. Jika URL API kosong, aplikasi pengembangan mencoba host Metro pada port 8080. Di emulator Android, alamat komputer biasanya `10.0.2.2`. Gunakan HTTPS untuk data nyata dan build rilis.
3. Jalankan `npx expo start --clear` dan buka di perangkat. Untuk login Google, gunakan build native dengan skema natakas yang didaftarkan oleh app.json. Expo Go tidak menyediakan skema khusus proyek ini.
4. Uji dengan akun percobaan. Buat akun tunai, tambah kategori, catat pemasukan dan pengeluaran, cek saldo dan laporan, lalu coba transfer antar dua akun. Cek undangan dengan dua pengguna berbeda. Coba juga tutup dan buka aplikasi untuk memastikan cookie sesi tersimpan.

## Verifikasi dan login

- Jika backend memiliki TURNSTILE_SECRET_KEY, isi TURNSTILE_HOSTNAMES dengan nama host frontend yang terdaftar. Isi NEXT_PUBLIC_TURNSTILE_SITE_KEY pada frontend dengan kunci publik pasangan tersebut. Jalankan ulang atau build ulang frontend dan arahkan EXPO_PUBLIC_TURNSTILE_URL ke halaman /mobile-verification di host itu. Jangan memasukkan kunci rahasia ke variabel EXPO_PUBLIC.
- Daftarkan URL HTTPS backend yang sama persis dengan GOOGLE_REDIRECT_URL di Google OAuth. Jalurnya /api/v1/auth/google/callback. localhost di ponsel menunjuk ponsel sendiri. Cookie backend harus sesuai domain API dan HTTPS.
- GET /api/v1/auth/google/mobile membuka Google. Callback mengembalikan tiket melalui natakas://oauth. Aplikasi menukarkan tiket dengan POST pada rute mobile menggunakan verifier yang disimpan di memori selama login. Tiket berlaku satu menit, satu kali pakai. Callback dan penukaran harus mencapai proses Go yang sama karena penyimpanan tiket masih di memori. Untuk beberapa replika gunakan penyimpanan bersama dengan pengambilan atomik.
- Token akses berada di memori. Cookie refresh dikelola klien HTTP native. Verifikasi email dan reset kata sandi menerima token atau tautan yang ditempel dari email.

## Cakupan

Pengaturan tema, tampilan saldo dan mata uang akun baru berlaku di aplikasi. Preferensi bahasa, notifikasi dan profil publik tersimpan per pengguna di perangkat. Teks aplikasi masih bahasa Indonesia. API belum menyediakan sinkronisasi preferensi maupun registrasi push perangkat. Notifikasi dalam aplikasi dibaca dari API. Data keuangan membutuhkan koneksi jaringan.

Jalankan `npx @expo/agent-cli typecheck`, `npx @expo/agent-cli lint`, dan `npx @expo/agent-cli smoke --android` untuk pemeriksaan. Uji emulator Android memerlukan Android SDK Platform Tools dan adb. Ekspor bundle Metro tidak menghasilkan APK atau IPA.
