# kolaris-ops

Aplikasi lokal satu pengguna (macOS) untuk Action Tracker, backup, dan restore. Server Rust (Axum + SQLite) menyajikan API dan frontend Astro dari `127.0.0.1`.

## Mulai

    ./mulai.sh                        # build frontend bila perlu, jalankan server, buka browser
    ./mulai.sh --no-open --port 4310  # opsi diteruskan ke server

Alamat bawaan: http://127.0.0.1:4310 (pakai `127.0.0.1`, bukan `localhost`).

## Workspace

Data ada di luar repo. Urutan pilihan: `--workspace <dir>`, variabel `KOLARIS_WORKSPACE`, hasil `restore --aktifkan`, lalu bawaan `~/Library/Application Support/kolaris-ops/workspace`. Isi: `db/kolaris-ops.sqlite`, `documents/`, `knowledge/`, `cache/previews/`. Workspace baru kosong; data contoh hanya lewat `seed-demo`. Penunjuk `aktif.txt` dan catatan staging selalu di `~/Library/Application Support/kolaris-ops`, apa pun `--workspace`; ganti `HOME` untuk uji coba terisolasi. Bila `aktif.txt` menunjuk folder yang hilang, server menolak mulai (bukan membuat workspace kosong).

Workspace nyata perlu orang dan proyek dulu (PIC dan proyek action dipilih dari daftar ini): `tambah-orang` dan `tambah-proyek` di bawah.

## Perintah

    kolaris-ops [serve] [--workspace <dir>] [--port <n>] [--web <dir>] [--no-open] [--dev-origin <origin>]
    kolaris-ops seed-demo [--workspace <dir>]    # muat data contoh ke workspace kosong
    kolaris-ops backup [--workspace <dir>] [--tujuan <dir>]
    kolaris-ops restore <paket> <direktori-baru> [--aktifkan]
    kolaris-ops tambah-orang <id> <nama> <peran> [--workspace <dir>]
    kolaris-ops tambah-proyek <id> <nama> <singkat> <kode> [--workspace <dir>]

Contoh: `./mulai.sh tambah-orang sekar "Sekar Wulandari" "Product Manager"` dan `./mulai.sh tambah-proyek atlas "Portal Mitra Atlas" "Portal Atlas" ATL`. Muat ulang halaman setelah menambah; server yang sedang berjalan membaca daftar dari database saat dimuat.

Dari `server/`: `cargo run --release -- seed-demo`. `--dev-origin http://localhost:4321` mengizinkan dev server Astro lewat proxy; server tidak pernah mengirim header CORS.

## API

Prefiks `/api` pada origin yang sama; JSON UTF-8 camelCase. Setiap POST/PUT/DELETE wajib `Content-Type: application/json` (badan kosong dikirim `{}`). Setiap non-2xx berbentuk `{ "galat": string, "fields"?: { nama: pesan } }`.

- Key action baru: label tiket pertama bila ada sumber berjenis tiket (mis. `ATL-131`), selain itu `ACT-<nnn>`.
- Galat sumber memakai nama field `daftarSumber.<indeks>` (mulai 0).
- `PUT /api/actions/{id}` pada action selesai menerima `status: "selesai"` hanya bila tidak berubah; mengubah status memberi 422 pada `status` (pakai buka kembali).

## Backup dan restore

Halaman Pengaturan > Backup & Restore (`/pengaturan/backup`) memakai server sungguhan: pilih folder tujuan, Backup sekarang, riwayat, validasi paket, restore ke direktori baru, lalu aktifkan. Status backup di Ringkasan dan Pengaturan berasal dari workspace yang sama; workspace yang belum pernah dibackup tampil "Belum pernah". Perintah `backup` dan `restore` di atas melakukan hal yang sama dari terminal.

Paket backup berisi snapshot SQLite, `documents/`, `knowledge/`, dan `manifest.json` (versi, ukuran, SHA-256). Backup ditulis ke staging di folder tujuan, dibaca ulang dan diverifikasi, baru diberi nama akhir; hanya salinan yang lolos verifikasi tercatat "terverifikasi". Restore memvalidasi dulu (versi, kelengkapan, checksum, isi database), lalu menulis ke direktori baru; workspace aktif tidak disentuh. "Aktifkan" hanya mencatat direktori itu untuk start berikutnya: hentikan server dan jalankan `./mulai.sh` lagi. Paket tidak dienkripsi: simpan di volume eksternal terenkripsi (APFS terenkripsi) sesuai PRD. Belum ada backup otomatis atau pengingat.

## Tes

    cd server && cargo test && cargo clippy --all-targets -- -D warnings
    cd web && pnpm test
