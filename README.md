# AK Systems - Sistem Manajemen Klien & Kontrak

Aplikasi web untuk mengelola data klien dan kontrak dengan fitur pengingat tagihan otomatis, autentikasi, dan sistem arsip.

## 📋 Fitur Utama

### 1. **Autentikasi & Keamanan**
- Login dengan session-based authentication
- Protected API endpoints
- Logout functionality
- Default credentials: `admin` / `admin123`

### 2. **Manajemen Klien**
- **Tambah Klien Baru**: Form lengkap untuk menambahkan data klien termasuk informasi pemilik dan kontak.
- **Edit Klien**: Modifikasi data klien yang sudah ada.
- **Detail Klien**: Halaman khusus untuk melihat informasi lengkap klien.
- **Hapus Klien**: Arsipkan klien ke folder terpisah (`data/archived/`).
- **Lihat Daftar Klien**: Tampilan list ringkas dengan pagination dan search.
- **Halaman Arsip**: Melihat daftar klien yang telah diarsipkan (Read-Only).

### 3. **Manajemen Kontrak**
- Tanggal awal dan akhir kontrak
- Tarif kontrak
- Status kontrak (Aktif / Kontrak Habis)
- Tracking periode kontrak

### 4. **Sistem Tagihan & Pengingat**
- **Tanggal Tagihan**: Kapan invoice dikirim
- **Jatuh Tempo**: Batas akhir pembayaran
- **Auto-renewal**: Otomatis memperbarui tanggal tagihan dan jatuh tempo ke bulan berikutnya (hanya untuk kontrak aktif)
- **Warning System**: Badge peringatan kuning untuk tagihan yang jatuh tempo dalam 7 hari

### 5. **Fitur Tambahan**
- **Search**: Pencarian klien berdasarkan nama
- **Pagination**: Navigasi halaman dengan 10 klien per halaman
- **Responsive Design**: Tampilan optimal di berbagai ukuran layar
- **Multi-page Navigation**: Menu navigasi antar halaman

## 🛠️ Technology Stack

### Backend
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **express-session**: Session management untuk autentikasi
- **body-parser**: Parsing request body
- **cors**: Cross-Origin Resource Sharing
- **File System (fs)**: JSON-based data storage

### Frontend
- **HTML5**: Struktur halaman
- **Tailwind CSS**: Styling framework (via CDN)
- **Vanilla JavaScript**: Client-side logic
- **Google Fonts (Inter)**: Typography

### Data Storage
- **Structure**:
  - `data/active/`: Folder berisi file JSON individual untuk setiap klien aktif.
  - `data/archived/`: Folder berisi file JSON individual untuk setiap klien yang diarsipkan.
  - `clients.json`: File ringkasan untuk daftar klien aktif (generated).
  - `clients-archived.json`: File ringkasan untuk daftar klien arsip (generated).

## 📁 Struktur Proyek

```
ak-systems/
├── data/
│   ├── active/             # File JSON individual klien aktif
│   └── archived/           # File JSON individual klien arsip
├── public/
│   ├── index.html          # Halaman daftar klien
│   ├── detail.html         # Halaman detail klien
│   ├── create.html         # Halaman tambah klien
│   ├── edit.html           # Halaman edit klien
│   ├── archive.html        # Halaman arsip klien
│   ├── login.html          # Halaman login
│   └── script.js           # Client-side JavaScript
├── server.js               # Express server & API endpoints
├── clients.json            # Ringkasan klien aktif
├── clients-archived.json   # Ringkasan klien terarsip
├── package.json            # Dependencies
└── README.md               # Dokumentasi
```

## 🚀 Instalasi & Menjalankan

### Prerequisites
- Node.js (v14 atau lebih baru)
- npm

### Langkah Instalasi

1. **Clone atau download project**
   ```bash
   cd ak-systems
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Jalankan server**
   ```bash
   npm start
   ```

4. **Akses aplikasi**
   - Buka browser dan navigasi ke: `http://localhost:3000`
   - Login dengan credentials:
     - Username: `admin`
     - Password: `admin123`

## 📖 API Endpoints

### Authentication
- `POST /api/login` - Login user
- `POST /api/logout` - Logout user

### Clients (Protected)
- `GET /api/clients` - Ambil daftar ringkasan klien (dengan pagination & search)
- `GET /api/clients/:id` - Ambil detail lengkap satu klien
- `GET /api/clients/archived` - Ambil daftar ringkasan klien yang diarsipkan
- `POST /api/clients` - Tambah klien baru
- `PUT /api/clients/:id` - Update data klien
- `DELETE /api/clients/:id` - Arsipkan klien

## 🎨 Fitur UI/UX

- **Left-aligned Header**: Header aplikasi rata kiri untuk tampilan modern
- **Navigation Menu**: Menu navigasi dengan highlight halaman aktif
- **Hover Effects**: Tombol Edit dan Hapus muncul saat hover
- **Status Badges**: 
  - Hijau: Kontrak Aktif
  - Merah: Kontrak Habis
  - Kuning: Peringatan jatuh tempo
- **Loading States**: Indikator loading saat memuat data
- **Responsive Layout**: Grid layout yang menyesuaikan ukuran layar

## 🔄 Auto-renewal Logic

Sistem secara otomatis memperbarui tanggal tagihan dan jatuh tempo:
- **Kondisi**: Hanya untuk kontrak yang masih aktif
- **Frekuensi**: Setiap kali data klien diambil (GET request)
- **Mekanisme**: Jika tanggal sudah lewat, tambahkan 1 bulan hingga tanggal di masa depan
- **Persistensi**: Perubahan otomatis disimpan ke file JSON klien dan ringkasan

## 📈 Skalabilitas & Performa

Dengan arsitektur file JSON saat ini, berikut adalah estimasi kapasitas aplikasi:

- **Optimal (10.000 - 20.000 Klien)**: Aplikasi berjalan sangat lancar dan responsif.
- **Menengah (20.000 - 50.000 Klien)**: Mungkin mulai terasa jeda saat menyimpan data baru karena penulisan ulang file index. Pencarian tetap cepat.
- **Batas Kritis (> 50.000 Klien)**: Tidak disarankan menggunakan JSON flat file. Disarankan migrasi ke database (SQLite/PostgreSQL) untuk performa yang lebih baik.

> **Catatan**: Pemisahan file detail klien (`data/active/`) menjamin bahwa membuka halaman detail klien akan selalu cepat berapapun jumlah total klien.

## ⚠️ Catatan Keamanan

> **PENTING**: Aplikasi ini menggunakan hardcoded credentials dan cocok untuk development/demo. Untuk production:
> - Gunakan database yang aman (PostgreSQL, MongoDB, dll.)
> - Hash password dengan bcrypt
> - Gunakan environment variables untuk secrets
> - Enable HTTPS
> - Implementasi proper user management

## 🤖 Created By

**Antigravity AI Coding Assistant**

Developed using advanced AI models from Google DeepMind:
- **Gemini 2.0 Flash (Thinking - Experimental)**: Planning & architecture
- **Claude 3.5 Sonnet**: Code implementation & refinement

---

## 📝 License

This project is created for demonstration purposes.

## 🙏 Acknowledgments

- Built with ❤️ by Antigravity
- Powered by Google DeepMind's AI models
- UI inspired by modern web design principles
