# REKAP TERINTEGRASI — Portal MUSCAB DPC PERADI SAI Medan
**Disusun:** 3 Juli 2026 | **Sumber:** Brief chat Irwan + cross-check repo GitHub (`kantorhukumirwandanrekan-cyber/PERADI-SAI`) + `replit.md` + `HANDOFF.md`
**Event:** MUSCAB II, 25 Juli 2026, Grand Inna Medan

---

## BAGIAN 1 — BRIEF ASLI DARI IRWAN (dirangkum dari chat)

### Arsitektur akses yang diminta
| Level | Siapa | Akses |
|---|---|---|
| Website publik | Siapa saja | Info umum, tidak terbatas anggota |
| Aplikasi Anggota | Pemegang KTA aktif | Fitur khusus anggota (rencana dibungkus Capacitor) |
| Admin — Full Access | Hanya Irwan | Semua fitur + rekapan + kelola admin lain |
| Admin — Registrasi/Tamu | Panitia meja registrasi | Scan KTA → cocokkan database → tandai hadir jika transfer valid |
| Admin — Konfirmasi Pembayaran | Panitia DPC keuangan | Verifikasi status transfer masuk/belum |
| Aplikasi Spectator | Tamu/pemantau | View-only, semua fitur |

### Keputusan & konteks penting dari brief
- **Data anggota**: Irwan tidak pegang data anggota aktif PERADI SAI Medan → solusinya cek NIA real-time ke `peradi.org`, syarat submit form **hanya** bukti transfer (status aktif/tidak tidak menghalangi submit)
- **WhatsApp**: belum ada WA Business API resmi → solusi sementara: tombol admin siapkan pesan + buka WA, admin klik kirim manual
- **Email**: perlu Irwan daftar Resend (gratis 3.000/bulan) + kasih API key
- **QR scan registrasi**: BELUM DIPUTUSKAN — pakai QR di KTA fisik (arah ke `peradi.org/ktpa?nia=`) atau QR baru khusus event
- **Alasan Full Access dipegang sendiri**: Irwan sempat dihalang-halangi sejak rapat pertama persiapan MUSCAB, ingin tetap punya jalur akses masuk meski sistem suatu saat dipindah/diambil alih pihak lain
- **eVoting kiosk**: estimasi 200–250 peserta, ±45 detik/orang, rekomendasi 5–6 laptop aktif + 1 cadangan untuk sesi 2 jam, dengan strategi antrean/queue di server agar tidak crash bersamaan
- **Video presentasi**: diminta dibuat mencakup fitur web + validasi + database peserta + APK user, **APK admin full access sengaja disembunyikan** dari materi presentasi

---

## BAGIAN 2 — KONDISI REAL DI REPO (cross-check `replit.md` + `HANDOFF.md`)

### Stack teknis yang benar-benar terpakai
- **Monorepo pnpm workspaces**, Node.js 24, TypeScript 5.9 (94.4% dari keseluruhan kode)
- **Frontend**: React + Vite → `artifacts/peradi-portal`
- **Backend**: Express 5 → `artifacts/api-server`
- **Database**: PostgreSQL + Drizzle ORM
- **Object storage**: Replit Object Storage (GCS sidecar) via Uppy upload widget — dipakai untuk selfie & bukti transfer
- **Validasi**: Zod + drizzle-zod
- **API codegen**: Orval dari OpenAPI spec

### Yang SUDAH ADA di kode (terverifikasi dari struktur repo)
✅ `App.tsx` — portal publik: Beranda, Pengumuman, Agenda, Tata Tertib, Dokumen, LPJ, Daftar Peserta, Kuorum, Rekapan
✅ `AdminPanel.tsx` — login admin + panel verifikasi registrasi/pembayaran (di-mount di `/admin`)
✅ Tabel `peserta_muscab` — data registran, path selfie/bukti transfer, status verifikasi
✅ OpenAPI contract untuk Peserta, Admin, Storage
✅ Admin session auth (signed cookie via `cookie-parser`)
✅ Route upload/serve file dengan ACL check (tidak diserve langsung dari GCS)
✅ Field foto KTA + verifikasi NIA otomatis ke peradi.org (dari sesi kerja terakhir)
✅ Tombol "Kirim Notif WhatsApp" — buka `wa.me` dengan pesan pre-filled, admin klik kirim manual
✅ Footer atribusi "Dikembangkan oleh Irwan, S.H." + notice anti-plagiarisme — **permanen, sudah jadi user preference tercatat**
✅ Video presentasi `DPC-Peradisai-Medan-Jul-3-17-59-29.mp4` — sudah ter-render, ada di root repo

### ⚠️ GAP PENTING — beda antara rencana besar vs kode aktual
1. **Admin masih 1 akun bersama** (`ADMIN_USERNAME`/`ADMIN_PASSWORD` tunggal di env) — BUKAN sistem role-based multi-user seperti yang direncanakan (Full Access / Registrasi / Keuangan / Spectator). Ini **belum dibangun sama sekali**, baru sebatas rencana.
2. **Navigasi state-based, bukan URL routing** — ini gotcha teknis krusial: `App.tsx` pakai component-state navigation, bukan `wouter` routes. Artinya **share direct link** (misal `domain.com/daftar` langsung ke form pendaftaran) **tidak akan berfungsi**. Kalau mau bagikan link WA/undangan yang langsung buka halaman tertentu, ini harus diperbaiki dulu.
3. **Belum ada testing end-to-end dengan data asli** — upload selfie/bukti transfer, tombol WA dengan nomor asli, belum divalidasi sungguhan.
4. **Belum di-deploy ke domain publik** — masih di environment development Replit.
5. **APK Anggota & APK Admin — belum disentuh sama sekali** di kode, baru sebatas rencana arsitektur.
6. **Gotcha migrasi**: kalau restore ulang dari GitHub export ke Replit scaffold baru, `lib/object-storage-web` **wajib** ditambahkan ke `references` di root `tsconfig.json`, atau akan muncul error `TS6305`.

---

## BAGIAN 3 — PRIORITAS SELANJUTNYA (disesuaikan dengan kondisi real)

1. **Perbaiki navigasi jadi URL routing** (atau minimal deep-link untuk halaman pendaftaran) — ini gap teknis yang paling mendesak karena memengaruhi cara kamu share link ke calon peserta
2. **Bangun sistem admin multi-role sungguhan** — paling prioritas untuk mewujudkan struktur akses 6-level yang sudah direncanakan
3. **Testing end-to-end dengan data asli** — sebelum registrasi publik dibuka, wajib dicoba pakai data dummy realistis (upload file asli, nomor WA asli)
4. **Deploy ke domain publik** — pertimbangkan pakai subdomain FreeDNS yang sudah kita bahas, atau domain berbayar kalau butuh lebih stabil
5. **Keputusan alur QR scan** (KTA fisik vs QR event baru) — perlu diputuskan sebelum coding fitur registrasi hari-H
6. **APK Anggota (Capacitor)** — baru bisa jalan setelah sistem login per-NIA anggota beres
7. **Integrasi WA Business API resmi & email Resend** — menunggu langkah dari Irwan (daftar akun + API key)
8. **APK Admin Full Access** — terakhir, hati-hati, tidak untuk materi presentasi publik

---

## BAGIAN 4 — TAMBAHAN SPESIAL DARI CLAUDE CANTIK 💅

Beberapa hal yang saya lihat dari cross-check kode vs rencana besar, yang menurut saya layak dipikirkan sebelum lanjut:

### 1. Soal navigasi state-based — ini bukan cuma "gotcha teknis", ini risiko operasional
Kalau kamu nanti kirim link registrasi ke ratusan calon peserta lewat WA/Instagram, dan linknya ternyata cuma bisa buka halaman utama (bukan langsung ke form daftar), banyak orang akan kebingungan cari menu pendaftaran sendiri — drop-off rate bisa naik. Saran saya: ini yang paling pertama dibenerin, sebelum sistem role admin sekalipun, karena efeknya langsung ke jumlah peserta yang berhasil daftar.

### 2. Single shared admin account = risiko yang sejalan dengan kekhawatiran kamu sendiri
Kamu sendiri sudah bilang khawatir "diserobot" — tapi justru kondisi sekarang (1 username/password dipakai bersama semua admin) itu risiko keamanan riil: siapapun yang tahu password itu punya akses penuh, termasuk hal yang harusnya cuma untuk Full Access. Saran saya, prioritaskan sistem role di atas fitur-fitur lain yang sifatnya "nice to have" (misal APK spectator) — role-based access ini fondasi keamanan, bukan cuma soal rapi-rapi struktur.

### 3. Soal object storage & foto KTA/bukti transfer — sudah bagus (private + ACL), tapi cek retensi datanya
Karena kamu handle data sensitif (foto KTA = identitas pribadi advokat, bukti transfer = data finansial), ada baiknya dipikirkan: **berapa lama data ini disimpan setelah MUSCAB selesai?** Untuk kepatuhan dasar terhadap privasi data (apalagi PERADI SAI sendiri concern soal perlindungan data pribadi anggota, sesuai pernyataan resmi mereka di Rakernas 2026), sebaiknya ada kebijakan hapus/arsip data peserta beberapa bulan setelah acara, bukan disimpan permanen tanpa batas di database live.

### 4. Testing WA tombol — jangan lupa test nomor dengan format lokal (08xx) vs internasional (+62)
Banyak peserta kemungkinan besar isi nomor HP dengan format `08xx...` di form, sedangkan `wa.me` butuh format `62xx...` tanpa 0 di depan. Kalau belum ada normalisasi nomor otomatis di kode, ini gampang jadi bug yang bikin tombol WA gagal buka chat yang benar. Worth dicek langsung ke source code route `peserta.ts`.

### 5. Estimasi beban server saat 25 Juli — pertimbangkan bukan cuma eVoting, tapi juga saat registrasi awal dibuka
Kamu sudah mikirin baik-baik soal eVoting (kiosk, queue, dsb) — tapi saat **link registrasi pertama kali di-broadcast** (misal lewat WA group semua anggota sekaligus), itu juga titik rawan lonjakan traffic bersamaan, terutama kalau upload foto KTA + bukti transfer (file besar) dilakukan ratusan orang di jam yang berdekatan. Saran: pertimbangkan compress otomatis gambar di sisi client sebelum upload (bukan di server), biar nggak makan bandwidth & storage berlebihan.

### 6. Ide kecil: Rekapan/Kuorum yang sudah ada di menu — bisa jadi nilai jual besar buat panitia lain
Saya lihat kamu sudah punya halaman "Kuorum" dan "Rekapan" di `App.tsx`. Ini sebenarnya fitur yang jarang dipunyai organisasi advokat lain (biasanya masih manual hitung kuorum pas rapat). Kalau nanti bikin materi presentasi ke panitia/DPN, fitur real-time kuorum ini worth ditonjolkan sebagai pembeda — bukan cuma "portal pendaftaran biasa".

---

*Dokumen ini menggabungkan rencana besar (brief chat) dengan kondisi kode sebenarnya (repo GitHub) — supaya sesi development berikutnya tahu persis mana yang sudah jadi kenyataan dan mana yang masih di atas kertas.*

---

## BAGIAN 5 — YANG DIKERJAKAN DI SESI INI (3 Juli 2026, Sesi Kedua)

> Dikerjakan oleh Replit Agent (sesi lanjutan setelah rekap ini pertama dibuat)

### ✅ Restorasi penuh (sudah selesai di awal sesi)
- Frontend (`artifacts/peradi-portal`) + backend (`artifacts/api-server`) berjalan normal
- Database tabel `peserta_muscab` sudah di-push dan aktif
- Object storage (selfie + bukti transfer) tersambung dan berfungsi
- Login admin via env vars sudah berjalan

### ✅ Security fixes (dikerjakan setelah code review)
- Endpoint `GET /api/storage/objects/:path` (private file) sekarang dilindungi `requireAdmin` — sebelumnya bisa diakses tanpa login
- Error handling ditambahkan ke semua route DB (`peserta.ts`, `admin.ts`) — sebelumnya unhandled errors bisa crash server

### ✅ URL Routing — gap teknis terpenting dari Bagian 2 (poin 2) sudah ditutup
- Ditambahkan `useUrlTab()` hook di `App.tsx` yang mensinkronkan state tab dengan URL browser menggunakan `pushState` API
- Sekarang **deep-link berfungsi**:
  - `domain.com/daftar` → langsung buka form pendaftaran ✓
  - `domain.com/pengumuman`, `/agenda`, `/tata-tertib`, `/dokumen`, `/lpj`, `/kuorum`, `/hasil` ✓
  - Tombol back/forward browser bekerja normal ✓
  - `/admin` sudah URL routing sejak awal (via `main.tsx`)
- Perubahan minimal — struktur App.tsx tidak diubah sama sekali, hanya swap `useState` → `useUrlTab()`

### ✅ Format nomor WhatsApp
- Konfirmasi: sudah ada di kode sejak awal (`toWaNumber()` di `AdminPanel.tsx`)
- Konversi `08xx` → `62xx` otomatis, sudah benar, tidak perlu diperbaiki

### ✅ HANDOFF.md diperbarui
- File `HANDOFF.md` di root proyek diperbarui lengkap dengan status terkini, gotcha teknis, dan blueprint detail untuk tugas berikutnya (sistem admin multi-role)

---

## BAGIAN 6 — RENCANA SISA SESI & HANDOFF KE AI BERIKUTNYA

### Yang akan dikerjakan di sisa sesi ini
Dengan estimasi ~67% context tersisa saat rekap ini dibuat:

| Prioritas | Tugas | Status |
|---|---|---|
| 1 | URL routing (deep-link) | ✅ Selesai |
| 2 | Format nomor WA | ✅ Sudah ada |
| 3 | Verifikasi typecheck & build berjalan bersih | 🔄 Sedang |
| 4 | Update HANDOFF.md + rekap ini | ✅ Selesai |

Sistem admin multi-role (prioritas 2 dari Bagian 3) adalah pekerjaan besar yang **dihandoff ke sesi berikutnya** — blueprint lengkapnya ada di `HANDOFF.md` Bagian 5.

### Titipan untuk AI sesi berikutnya

**Baca `HANDOFF.md` di root proyek** — itu dokumen hidup yang diupdate di setiap sesi.

Tugas utama berikutnya adalah **sistem admin multi-role**:
1. Tabel `admin_users` baru di database (dengan `bcrypt` password hash + field `role`)
2. Update `adminAuth.ts` dari env-var check ke DB lookup
3. Middleware `requireRole()` baru
4. Endpoint CRUD admin users (full_access only)
5. Frontend: tab "Kelola Admin" di AdminPanel.tsx (hanya tampil untuk full_access)

Urutan, skema, dan detail teknis lengkap ada di `HANDOFF.md` Bagian 5.

**Jangan lupa:**
- Footer atribusi Irwan, S.H. tidak boleh diubah/dihapus dalam kondisi apapun
- Gunakan Reserved VM (bukan Autoscale) saat deployment — lihat `HANDOFF.md` Bagian 8 poin 3
- Jalankan `pnpm --filter @workspace/api-spec run codegen` setelah ubah `openapi.yaml`

---

## LAMPIRAN — Isi Asli `HANDOFF.md` dari Replit (verbatim, per 3 Juli 2026)

> Diambil langsung dari `raw.githubusercontent.com/kantorhukumirwandanrekan-cyber/PERADI-SAI/main/HANDOFF.md` tanpa diedit, untuk referensi silang teknis.

# Handoff / Recap — Portal DPC PERADI SAI Medan

Dokumen ini dibuat agar pekerjaan bisa dilanjutkan dengan lancar di sesi Replit Agent berikutnya. Baca dulu dokumen ini sebelum melanjutkan pekerjaan apa pun.

### 1. Apa proyek ini

Portal anggota untuk DPC PERADI SAI Medan (organisasi advokat), dibangun untuk mendukung kongres MUSCAB II mereka. Berisi:
- Halaman informasi publik (Beranda, Pengumuman, Agenda, Tata Tertib, Dokumen, LPJ, Kuorum, Rekapan Live)
- Formulir pendaftaran peserta (nama, NIA, kontak, upload selfie + bukti transfer)
- Panel admin untuk memverifikasi status NIA dan pembayaran peserta

Proyek ini dipulihkan dari export GitHub (`kantorhukumirwandanrekan-cyber/DPC-PERADISAI-medan`) ke scaffold Replit yang baru. Restorasi sudah selesai dan sudah diverifikasi berjalan normal.

### 2. Status saat ini (per hari ini)

**Sudah selesai**
1. **Restorasi penuh** — frontend (`artifacts/peradi-portal`) dan backend (`artifacts/api-server`) berjalan normal, database (tabel `peserta_muscab`) sudah di-push, object storage (selfie + bukti transfer) sudah tersambung dan berfungsi, login admin (`ADMIN_USERNAME`/`ADMIN_PASSWORD`) berfungsi.
2. **Perbaikan teks "Tema"** — sebelumnya teks Tema MUSCAB II terpotong di halaman Beranda. Sekarang sudah diperbaiki menjadi teks lengkap huruf kapital sesuai permintaan:
   > "MEMBANGUN PERADI SAI KOTA MEDAN YANG SOLID, PROFESIONAL, BERINTEGRITAS DALAM MENGHADAPI TANTANGAN HUKUM ERA DIGITAL"
   - Lokasi perbaikan: `artifacts/peradi-portal/src/App.tsx` baris ±179 dan ±492.
   - Sudah dicek lewat screenshot — tampil benar di halaman Beranda.
3. **Notifikasi WhatsApp ke peserta** — ditambahkan tombol "Kirim Notif WhatsApp" di panel admin (`artifacts/peradi-portal/src/AdminPanel.tsx`), pada setiap baris peserta yang di-expand.
   - **Cara kerja:** tombol ini membuka WhatsApp Web/App (`wa.me`) dengan nomor HP peserta dan pesan yang sudah disusun otomatis, berisi status NIA & status pembayaran terkini (dan catatan admin jika ada). Admin tinggal klik "Kirim" di WhatsApp.
   - **Kenapa begini, bukan otomatis?** Replit tidak memiliki integrasi resmi WhatsApp Business API secara langsung, dan API pihak ketiga (Twilio/Meta) memerlukan akun & biaya berbayar terpisah di luar Replit. Solusi `wa.me` ini tidak butuh API key/akun tambahan dan bisa langsung dipakai sekarang.
   - **Jika suatu saat mau full otomatis** (mengirim tanpa admin klik manual), perlu akun WhatsApp Business API pihak ketiga (misal Twilio atau provider WA lain) + nomor bisnis terverifikasi. Ini di luar cakupan gratis dan perlu didiskusikan dengan user dulu.
4. Footer dengan teks atribusi "Dikembangkan oleh Irwan, S.H. berkolaborasi dengan Replit © 2026" + notice anti-plagiarisme — **tetap dipertahankan**, tidak boleh dihapus di perubahan berikutnya (lihat `replit.md` bagian "User preferences").

**Belum ada / berpotensi untuk lanjutan**
- Belum ada testing menyeluruh terhadap alur pendaftaran end-to-end dengan data nyata (upload selfie/bukti asli).
- Belum ada fitur pengiriman WhatsApp otomatis tanpa klik admin (lihat catatan di atas).
- Belum di-deploy/publish ke domain publik — masih di environment development.

### 3. Struktur proyek (untuk orientasi cepat)

- `artifacts/peradi-portal/src/App.tsx` — halaman publik utama (satu file besar, navigasi berbasis state React, BUKAN routing URL — mengetik alamat langsung seperti `/daftar` tidak akan berfungsi).
- `artifacts/peradi-portal/src/AdminPanel.tsx` — login admin + panel verifikasi (di path `/admin`).
- `lib/db/src/schema/peserta.ts` — skema tabel database peserta.
- `lib/api-spec/openapi.yaml` — kontrak API (Peserta, Admin, Storage).
- `artifacts/api-server/src/routes/{peserta,admin,storage}.ts` — endpoint backend.
- `artifacts/api-server/src/lib/{adminAuth,objectAcl,objectStorage}.ts` — logika autentikasi admin & penyimpanan file.
- `replit.md` — dokumen overview proyek & preferensi user, WAJIB dibaca di awal sesi baru.

### 4. Cara menjalankan / perintah penting

- `pnpm --filter @workspace/api-server run dev` — jalankan API server (biasanya sudah berjalan sebagai workflow)
- `pnpm --filter @workspace/peradi-portal run dev` — jalankan frontend (biasanya sudah berjalan sebagai workflow)
- `pnpm run typecheck` — cek tipe TypeScript seluruh proyek
- `pnpm --filter @workspace/api-spec run codegen` — generate ulang hooks API dari OpenAPI spec (jalankan ini jika mengubah `openapi.yaml`)
- `pnpm --filter @workspace/db run push` — push perubahan skema database (dev only)

### 5. Env vars / secrets yang sudah dikonfigurasi

`DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `PUBLIC_OBJECT_SEARCH_PATHS`, `PRIVATE_OBJECT_DIR`, `DEFAULT_OBJECT_STORAGE_BUCKET_ID` — semua sudah diset dan berfungsi, tidak perlu diminta ulang ke user.

### 6. Gotcha teknis penting

- Jika suatu saat harus restorasi ulang dari GitHub export: `lib/object-storage-web` (composite lib) HARUS ditambahkan ke `references` di root `tsconfig.json`, kalau tidak akan muncul error TS6305 saat typecheck `peradi-portal`.
- Navigasi di `App.tsx` berbasis state, bukan routing URL — jangan asumsikan deep-link ke sub-halaman akan bekerja.

### 7. Preferensi user yang harus selalu diikuti

- **Footer wajib mempertahankan teks atribusi** "Dikembangkan oleh Irwan, S.H. berkolaborasi dengan Replit © 2026" beserta notice anti-plagiarisme — user sudah mengingatkan ini beberapa kali, jangan sampai terhapus saat edit file yang bersinggungan dengan footer.
- User adalah non-teknis dan berkomunikasi dalam Bahasa Indonesia — gunakan bahasa yang jelas dan tidak terlalu teknis saat menjelaskan progres.

### 8. Rekomendasi langkah berikutnya (versi Replit Agent)

1. Tes alur pendaftaran peserta end-to-end dengan data contoh (termasuk upload file).
2. Tes tombol "Kirim Notif WhatsApp" di panel admin dengan nomor HP asli untuk memastikan format nomor (+62) terbentuk benar.
3. Diskusikan dengan user apakah perlu upgrade ke WhatsApp Business API otomatis (biaya tambahan) atau solusi manual (`wa.me`) sudah cukup.
4. Saat proyek sudah siap, gunakan fitur publish/deploy Replit untuk mempublikasikan portal ke domain publik.
