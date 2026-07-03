# Portal DPC PERADI SAI Medan

Portal anggota untuk MUSCAB II DPC PERADI SAI Medan (organisasi advokat), 25 Juli 2026, Grand Inna Medan.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/peradi-portal run dev` — run the frontend (port 21575)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec (WAJIB setelah ubah openapi.yaml)
- `pnpm --filter @workspace/db run push` — push DB schema changes (WAJIB setelah ubah schema)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite (`artifacts/peradi-portal`, path `/`)
- Backend: Express 5 (`artifacts/api-server`, path `/api`)
- DB: PostgreSQL + Drizzle ORM; tabel: `peserta_muscab`, `admin_users`
- Object Storage: Replit Object Storage (GCS sidecar) via Uppy
- Validasi: Zod + drizzle-zod; API codegen via Orval dari OpenAPI spec

## Where things live

- `artifacts/peradi-portal/src/App.tsx` — semua halaman publik (1230+ baris), navigasi via `useUrlTab()` hook
- `artifacts/peradi-portal/src/AdminPanel.tsx` — login admin + panel multi-role; mount di `/admin`
- `artifacts/peradi-portal/src/main.tsx` — mount: `/admin` → AdminPanel, else → App
- `artifacts/peradi-portal/src/index.css` — tema navy/gold PERADI
- `artifacts/api-server/src/routes/` — peserta.ts, admin.ts (multi-role CRUD), storage.ts, health.ts
- `artifacts/api-server/src/lib/adminAuth.ts` — bcrypt auth, role middleware, ensureSeedAdmin
- `lib/db/src/schema/peserta.ts` — skema tabel peserta_muscab
- `lib/db/src/schema/adminUsers.ts` — skema tabel admin_users (sumber kebenaran)
- `lib/api-spec/openapi.yaml` — kontrak API (sumber kebenaran, generate ulang dengan codegen)
- `lib/object-storage-web/` — Uppy upload widget (ObjectUploader.tsx)

## Architecture decisions

- Admin auth via DB (`admin_users`) + bcrypt — bukan env-var comparison lagi
- `ensureSeedAdmin()` jalan di startup: seed akun `full_access` dari env vars jika tabel kosong
- Session cookie signed via SESSION_SECRET, menyimpan `{userId, username, role}`
- URL routing via `pushState` API (useUrlTab hook) — bukan React Router/Wouter untuk App.tsx
- Object storage files private/public dikontrol via ACL di `objectAcl.ts`
- Gunakan **Reserved VM** deployment, BUKAN Autoscale (cold start timeout)

## Product

- Halaman publik: Beranda, Pengumuman, Agenda, Tata Tertib, Dokumen, LPJ, Kuorum, Rekapan Live
- Form pendaftaran peserta (nama, NIA, upload selfie + bukti transfer)
- Admin panel multi-role: full_access / registrasi / keuangan / spectator

## User preferences

- **Bahasa**: Bahasa Indonesia — user non-teknis
- **Footer**: "Dikembangkan oleh Irwan, S.H. berkolaborasi dengan Replit © 2026" + notice anti-plagiarisme — WAJIB DIPERTAHANKAN, JANGAN PERNAH DIHAPUS
- **APK Admin Full Access**: jangan sebut di materi presentasi publik
- **Deployment**: Reserved VM, bukan Autoscale

## Gotchas

- `lib/object-storage-web` WAJIB ada di `references` di root `tsconfig.json` (error TS6305 jika tidak)
- Setelah ubah `openapi.yaml` → WAJIB jalankan codegen
- Setelah ubah DB schema → WAJIB jalankan `pnpm --filter @workspace/db run push`
- `/admin` dihandle di `main.tsx`, bukan di App.tsx — jangan ubah `isAdminRoute` di main.tsx
- Format nomor WA sudah ditangani via `toWaNumber()` di AdminPanel.tsx (08xx → 62xx otomatis)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
