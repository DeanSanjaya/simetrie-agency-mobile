# Agency Management System — Mobile (Android & iOS)

Aplikasi mobile **React Native (Expo + TypeScript)** untuk **Android & iOS** yang terhubung langsung dengan backend Express + MySQL pada `d:\Project\agency management sistem\backend`.

## Fitur & Paritas Role
Mendukung penuh 5 role (*Admin*, *Creative Director*, *Marketing*, *Talent*, *Client*) dengan Bottom Tab Navigation dinamis & `RoleGuard` di setiap layar:
- **Autentikasi:** Login, Lupa Password, Reset Password (deep link `agencymobile://reset-password/:token`), penyimpanan token terenkripsi di `expo-secure-store`, dan auto-logout pada 401.
- **Dashboard:** `Overview` (Admin/CD), `My Dashboard` (Admin/Talent), dan `Beranda` (Client, termasuk kupon reward).
- **Proyek & Kolaborasi:** Proyek Internal & Klien, Form Create/Edit Proyek (budget, deductions, alokasi tim & bonus), serta **Project Detail 5 Tab** (Overview + Deliverables + Komentar, Timeline, Content Plan + Client Review, Monthly Reports, KPI Proyek).
- **Kanban & Task:** Filter proyek, pindah status cepat (`Todo`, `In progress`, `On review`, `Done`), dan Checklist Item CRUD.
- **Klien & Layanan:** CRUD Klien, Brand Identity Sheet, dan CRUD Services.
- **Invoice / WO, Rating & Kupon:** Multi-item Invoice/WO, kupon diskon, Export & Share PDF via `expo-print` + `expo-sharing`, Rating 7 aspek, dan manajemen Kupon.
- **Dompet Bonus, Analitik, Leaderboard, Team & Roles:** Pengajuan & approval penarikan bonus, Export PDF Slip Penarikan, Analitik & Target Bulanan, Leaderboard, Team & Roles.
- **Pengaturan & Notifikasi:** Polling notifikasi real-time saat foreground, Dark Mode, edit profil & upload/crop avatar 1:1.

## Konfigurasi Lingkungan (`.env`)
Salin `.env.example` menjadi `.env` dan sesuaikan `EXPO_PUBLIC_API_URL` dengan alamat backend Anda:
- **Android Emulator:** `http://10.0.2.2:4000/api`
- **iOS Simulator:** `http://localhost:4000/api`
- **HP Fisik (Expo Go, Wi-Fi sama):** `http://<IP_LAN_PC>:4000/api`
- **Production:** `https://<domain-backend>/api`

## Menjalankan Aplikasi
```bash
npm install
npx expo start
```
Scan QR code menggunakan aplikasi **Expo Go** di Android atau iOS.

## Menjalankan Pengujian & Type Check
```bash
npm run typecheck
npm test
```

## Build Android & iOS (EAS Build)
```bash
# Android APK untuk testing internal
npx eas-cli build --platform android --profile preview

# Production AAB (Play Store) & IPA (App Store / TestFlight)
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```
