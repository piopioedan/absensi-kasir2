# Project memory

## Product intent & audience

- Aplikasi **Absensi Kasir** (attendance app) web, dibangun dengan Vite + React + Tailwind + lucide-react.
- Fitur utama: pencatatan absensi (karyawan, tanggal, jam, shift), perhitungan keterlambatan & denda otomatis, rekap kehadiran, riwayat absensi, CRUD karyawan.
- Fitur terbaru: **panel informasi karyawan terpilih** — saat karyawan dipilih, tampil ringkasan periode aktif: total kehadiran, hadir tepat waktu, jumlah keterlambatan, total denda, dan 3 riwayat shift terbaru (dengan jam masuk). Otomatis mengikuti periode laporan aktif.
- Ditujukan untuk pengelolaan operasional kasir di tempat kerja (bukan personal planner).

## Brand personality & voice

- Bersih, ramah, dan fungsional — cocok untuk alat kerja harian (papan kerja).
- Nada UI Indonesia (label berbahasa Indonesia).

## Visual design & UX direction

- Palet: **merah muda, krem, hijau muda, olive** (referensi gambar dari user); hex persis belum dikonfirmasi.
- Tampilan responsif untuk desktop dan mobile.
- Menghindari tampilan generik; mengikuti instruksi desain global di `.bolt/prompt`.

## Decisions, constraints & rationale

- **Tanpa layar login** — aplikasi diperlakukan sebagai papan kerja bersama.
- Data (absensi, karyawan, periode laporan) **tersimpan permanen** secara lokal dan tersedia saat aplikasi dibuka ulang.
- Hanya stack bawaan (Tailwind, lucide-react, `@/` alias) — tidak menambah paket UI/ikon eksternal.
- Panel info karyawan terpilih ditambahkan tanpa mengubah struktur database — memanfaatkan data periode yang sudah tersedia; perhitungan riwayat dilakukan setelah periode aktif tersedia agar render stabil (menghindari error data undefined).
- Peringatan lint minor sudah dihapus; type-check dan production build berhasil.

## Open questions & assumptions

- Asumsi: satu tempat kerja/bisnis tunggal, tanpa autentikasi multi-user; belum dikonfirmasi jika perlu multi-lokasi atau peran admin.
- Hex persis palet pastel belum dikonfirmasi user.
- Belum jelas apakah diperlukan ekspor laporan (mis. Excel/PDF) di kemudian hari.