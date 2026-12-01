# Dokumentasi Akun Staf PMS — Hotel Paradise Sidareja

> **URL Login Production**: `https://hotel-paradise.weboz.my.id/pms/login`  
> **Metode Login**: Username (atau email lama sebagai fallback) + Kata Sandi

---

## 1. Daftar Akun Bawaan (Seeded)

| Peran (`Role`) | Username | Email (Fallback) | Kata Sandi Awal | Halaman Utama Setelah Login |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** (`ADMIN`) | `admin` | `admin@hotel.local` | `Admin123!` | `/pms` (Meja Depan) |
| **Resepsionis** (`FRONT_DESK`) | `frontdesk` | `frontdesk@hotel.local` | `FrontDesk123!` | `/pms` (Meja Depan) |
| **Housekeeping** (`HOUSEKEEPING`) | `housekeeping` | `housekeeping@hotel.local` | `Housekeeping123!` | `/pms/room-board` (Papan Kamar) |

> [!IMPORTANT]
> Segera ubah kata sandi bawaan setelah login pertama kali melalui menu **Pengaturan → 4. Akun Staf PMS** (`/pms/settings`).

---

## 2. Hak Akses per Peran (RBAC)

- **`ADMIN`**: Akses penuh ke seluruh modul PMS (`/pms`, `/pms/room-board`, `/pms/rooms`, `/pms/social`, `/pms/settings`, serta manajemen akun staf).
- **`FRONT_DESK`**: Operasional Meja Depan, check-in/check-out, folio tamu, Papan Kamar, Kamar & Ballroom, serta Video Sosial. Tidak dapat mengubah pengaturan branding/akun staf.
- **`HOUSEKEEPING`**: Akses **Papan Kamar & Housekeeping** (`/pms/room-board`) untuk memperbarui status kesiapan kamar (`Bersih`, `Kotor`, `Perbaikan`).

---

## 3. Cara Mengelola Akun Staf (`/pms/settings`)

Hanya akun dengan peran **`ADMIN`** yang dapat mengelola akun staf di bagian **4. Akun Staf PMS**:

1. **Tambah Akun Baru**: Klik **Tambah Akun Staf** → isi Nama Lengkap, Username (huruf kecil, angka, `.`, `_`, `-`), Peran, dan Kata Sandi Awal (min. 6 karakter).
2. **Reset Kata Sandi**: Klik **Reset Sandi** pada baris staf yang bersangkutan → masukkan kata sandi baru (min. 6 karakter).
3. **Nonaktifkan / Aktifkan Akun**: Klik **Nonaktifkan** untuk memblokir login staf yang sudah tidak bertugas (akun nonaktif otomatis ditolak oleh `/api/pms/auth/login`).
