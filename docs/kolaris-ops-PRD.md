# kolaris-ops

**Product Requirements Document · v1.0 · 2 Desember 2026**  
**Product owner** Ari Rudiana, CEO Kolaris Labs · PT Kolaris Teknologi Indonesia  
**Platform** Web lokal untuk satu pengguna di macOS · Bahasa Indonesia · Zona waktu Asia/Jakarta

## 1. Tujuan produk

Saat Ari membuka dashboard pada Senin pagi, ia bisa menentukan siapa yang perlu dihubungi, keputusan apa yang harus diambil, dan komitmen apa yang akan direview Jumat. Saat rapat Holding dimulai, ia bisa menjelaskan perubahan sejak minggu lalu, menunjukkan bukti, dan meminta keputusan spesifik. Jika laptop diganti, ia bisa memulihkan data dari backup eksternal.

Ari adalah operator tunggal. Tim tetap mengelola tiket di Jira dan mengirim daily standup di Pumble. PIC di tracker adalah orang yang bertanggung jawab atas hasil pekerjaan. Orang yang perlu bertindak berikutnya bisa berbeda. Anggota tim tidak memerlukan akun kolaris-ops.

**Ukuran manfaat untuk pilot dua siklus.** Catat waktu persiapan rapat Jumat sebelum dan sesudah menggunakan aplikasi. Periksa apakah setiap keputusan yang dibawa ke Holding punya pertanyaan yang jelas dan apakah tindak lanjut rapat sebelumnya dapat ditemukan beserta PIC dan tanggalnya. Angka target efisiensi ditetapkan setelah ada baseline.

## 2. Alur utama

| Waktu | Tindakan Ari | Hasil |
|---|---|---|
| Briefing Senin | Konfirmasi hasil yang dijanjikan tiap PIC, tenggat, dan tiket terkait. Rekam baseline minggu itu. | Daftar komitmen awal tetap tersedia jika prioritas berubah. |
| Setiap hari | Buka dashboard, lihat agenda, sinkronkan sumber, periksa blocker dan follow-up yang jatuh tempo. | Action baru atau keputusan tercatat dengan konteks dan tanggal tindak lanjut. |
| Retrospective Jumat | Bandingkan komitmen dengan hasil, konfirmasi konteks bersama tim, review action lama. | Kesepakatan perbaikan dengan PIC dan tenggat, serta prioritas minggu depan. |
| Weekly Holding | Pilih materi, edit narasi, finalisasi laporan lalu ekspor. | PPTX dan XLSX bersumber dari snapshot yang sama. |
| Monthly Holding | Buka agenda beserta laporan mingguan terpilih, keputusan tertunda, dan MoM bulan sebelumnya. | Bahan rapat dan follow-up bulanan terhubung ke sumbernya. |

## 3. Kebutuhan fungsional dan kriteria penerimaan

### F01 · Beranda dan Action Tracker

- Tampilkan meeting terdekat, keputusan menunggu Ari, follow-up hari ini/terlambat, action menunggu PIC lain, dan item untuk Holding. Sediakan ringkasan waktu sync per sumber dan backup eksternal terakhir.
- Setiap action memuat judul, proyek, satu PIC, pihak yang perlu bertindak berikutnya, status, tanggal follow-up, deadline hasil, pertanyaan/keputusan, dan penanda Holding. Sumber dapat berupa beberapa tiket, standup, meeting, atau dokumen.
- Status awal yang diusulkan: Terbuka, Berjalan, Menunggu, Blocked, Selesai. Menandai selesai menyimpan waktu dan hasil. Sediakan edit, buka kembali, arsip, pencarian, serta filter PIC, proyek, status dan tanggal.
- **Lulus jika** sebuah action dengan deadline Jumat dan follow-up Rabu muncul pada daftar tindak lanjut Rabu. Menunggu keputusan Ari dapat difilter meskipun PIC pekerjaan orang lain. Menutup action mengeluarkannya dari daftar aktif dan mempertahankan riwayatnya.

### F02 · Integrasi Pumble dan Jira

- Halaman Integrasi menyediakan simpan kredensial ke macOS Keychain, uji koneksi, pemilihan channel/proyek, pratinjau data, dan Sync sekarang. Saat aplikasi dibuka dan koneksi tersedia, tarik pembaruan. Catat sukses terakhir, cakupan, kesalahan, serta status data parsial secara terpisah.
- **Pumble.** Ambil hanya channel standup yang dipilih. Simpan ID sumber, pengirim, waktu, isi, hubungan thread dan referensi sumber jika tersedia. Uji dengan satu standup nyata, termasuk reply bila tim memakai thread. Verifikasi API add-on, akses bot pada channel privat, pagination dan jangkauan histori. Jika reply belum bisa diambil, tandai cakupan pada layar retrospective.
- **Jira.** Asumsi awal Jira Cloud. Gunakan akses baca dan filter proyek. Ambil ID stabil, issue key, judul, proyek, assignee, status, kategori status, waktu pembaruan dan deadline jika tersedia. Ambil sprint dan histori transisi sesuai kebutuhan dan izin. Pilih rentang histori awal di setup. Simpan snapshot komitmen Senin untuk membedakan scope awal dari tiket tambahan.
- **Pencocokan.** Cocokkan kode tiket eksplisit di standup. Tampilkan pesan asli dan tiket berdampingan. Pemetaan akun Pumble/Jira ke PIC dikonfirmasi Ari bila identitas ambigu. Pesan tanpa kode tetap bisa dihubungkan manual.
- **Keandalan.** Gunakan upsert berdasarkan ID sumber, pagination, dan checkpoint per sumber. Majukan checkpoint setelah batch tersimpan. Baca kembali irisan waktu sebelumnya agar edit atau update terlambat bisa masuk. Hormati rate limit, lanjutkan percobaan terputus, dan cegah dua sync sumber yang sama berjalan bersamaan.
- **Lulus jika** dua sync atas data identik menghasilkan jumlah record yang sama. Perubahan tiket/pesan memperbarui record. Token Pumble kedaluwarsa tetap memungkinkan Jira disinkronkan. Mode offline menampilkan data terakhir dan waktu pengambilannya. Seluruh konektor hanya membaca sistem sumber.

### F03 · Retrospective dan analitik kontribusi

| Indikator | Aturan perhitungan atau penyajian |
|---|---|
| Pemenuhan komitmen | Tampilkan jumlah hasil awal yang dikonfirmasi selesai per Jumat dibagi jumlah komitmen awal. Tampilkan pembilang dan penyebut. Tanpa baseline, tampilkan “Baseline belum tersedia”. |
| Perubahan scope | Pisahkan tambahan, pembatalan, dan penjadwalan ulang setelah baseline. Simpan alasan serta waktu konfirmasi. |
| Blocker dan waktu tunggu | Gunakan histori transisi atau waktu blocker yang dikonfirmasi. Bila hanya ada status saat ini, tampilkan status dan waktu observasi pertama. |
| Kontribusi per PIC | Gabungkan hasil, review, bantuan lintas tim, KPI sesuai peran, dan pekerjaan di luar Jira yang dikonfirmasi. Simpan target, aktual, satuan, periode, dan bukti untuk KPI. |
| Tindak lanjut retro | Tampilkan action minggu sebelumnya, pemilik, tenggat, hasil percobaan perbaikan, dan item yang masih terbuka. |

- Form retro mencatat pencapaian, kendala, feedback terhadap manajemen, pembelajaran, prioritas berikutnya, dan bantuan yang diminta. Labeli bukti sumber, catatan manual, serta informasi yang masih menunggu konfirmasi.
- **Lulus jika** PIC bisa memiliki beberapa kontribusi pada hasil yang sama tanpa menggandakan total tim. Tiket tambahan tidak mengubah penyebut baseline. Standup yang belum tertarik tampil sebagai data belum lengkap. Tampilan individu mendukung coaching dan menghindari ranking dari hitungan chat atau tiket.

### F04 · Kalender, agenda, dan pengingat

- Sediakan kalender mingguan dan agenda tujuh hari. Tampilkan tanggal, jam WIB, durasi, lokasi atau tautan rapat, bahan persiapan, MoM, dan action hasil rapat.
- Template mencakup briefing Senin, sprint planning/review, retrospective Jumat, weekly Holding Jumat, dan monthly Holding. Jam ditetapkan Ari. Siklus sprint dan pola bulanan dapat berupa tanggal tetap atau urutan hari dalam bulan. Template belum aktif sampai jadwalnya dikonfirmasi.
- Dukung edit atau pembatalan satu pertemuan dan edit satu rangkaian. Pengingat dalam aplikasi aktif saat aplikasi berjalan. Ekspor ICS dengan zona waktu, pengulangan, pengecualian, dan pengingat untuk diimpor ke Apple Calendar. Impor ICS adalah salinan jadwal pada saat ekspor.
- **Lulus jika** memajukan weekly Holding minggu ini tidak menggeser rapat berikutnya. Uji impor ICS di Apple Calendar, termasuk jam WIB dan pengecualian tersebut. Status meeting kosong ditangani ketika belum ada jadwal.

### F05 · Document Center, viewer, dan memori keputusan

- Impor menyalin file asli ke arsip terkelola. Metadata meliputi jenis dokumen, nomor, tanggal, pihak terkait, proyek, PIC terkait, serta relasi ke meeting/action. Sediakan kategori MoM, kontrak karyawan, quotation, invoice, laporan, dan lainnya. Cari berdasarkan metadata dan filter per kategori/proyek.
- Gunakan ID dokumen stabil dan path relatif. Deteksi konten duplikat dengan checksum. Jika nama sama dan isi berbeda, tawarkan versi baru atau dokumen terpisah. Pertahankan versi yang sudah dirujuk dari laporan final.
- **PDF** memakai PDF.js lokal dengan navigasi halaman, zoom, dan pencarian jika tersedia lapisan teks. **PPT/PPTX** dikonversi lokal melalui LibreOffice ke pratinjau PDF, lalu di-cache per versi. **XLS/XLSX/CSV** dibaca melalui parser spreadsheet seperti SheetJS. Pengguna dapat berganti sheet, menelusuri baris/kolom, dan melihat nilai tersimpan. Pertahankan urutan asli; beri tahu bila hasil formula tidak tersedia. Animasi presentasi, pivot, macro, dan kalkulasi ulang bukan persyaratan viewer.
- Sediakan unduh/buka file asli jika format belum didukung, file berpassword, konversi gagal, atau LibreOffice belum terpasang. Aplikasi harus tetap responsif selama konversi. Jangan mengirim dokumen ke layanan viewer eksternal.
- Simpan MoM dan keputusan terkurasi di folder Markdown yang dapat dibuka sebagai vault Obsidian. Rekam tanggal, keputusan, alasan, PIC dan referensi sumber. Indeks lokal mendukung pencarian teks. Deteksi edit eksternal saat refresh dan tampilkan konflik sebelum menimpa perubahan. Obsidian bersifat opsional.
- **Lulus jika** file di folder asal dipindah namun arsip tetap dapat dibuka; perubahan file Markdown melalui editor lain dapat ditemukan setelah refresh; kegagalan pratinjau tidak mengubah checksum file asli.

### F06 · Laporan mingguan dan ekspor

- Pilih periode WIB, review data, edit narasi, pilih item untuk Holding, lalu finalisasi. Snapshot menyimpan angka, label, sumber, waktu sync, pilihan publikasi, dan teks pada saat finalisasi. Koreksi setelah finalisasi membuat revisi baru.
- **PPTX yang dapat diedit** memuat ringkasan eksekutif, progres per proyek, blocker dan dampaknya, keputusan yang diminta, serta komitmen minggu depan dengan PIC/tenggat.
- **XLSX** berisi ringkasan, progres proyek, action items, serta blocker/keputusan. Gunakan tanggal dan angka bertipe sesuai, judul kolom jelas, dan ID snapshot/revisi yang sama dengan slide. Pisahkan ekspor internal rinci dari materi Holding. Detail coaching serta dokumen HR hanya masuk melalui pilihan eksplisit.
- **Lulus jika** perubahan status Jira pada Senin tidak mengubah angka ekspor ulang laporan Jumat. PPTX dan XLSX terbuka pada aplikasi standar; angka dan daftar keputusan cocok dengan snapshot. Teks panjang dipaginasi tanpa terpotong.

### F07 · Backup, restore, dan perpindahan laptop

- Workspace berada di filesystem lokal di luar repo. Paket backup berversi mencakup snapshot SQLite yang konsisten, file arsip/versi yang dirujuk, Markdown, konfigurasi nonrahasia, serta manifest dengan versi skema dan checksum. Cache preview dapat dibuat ulang. Kredensial integrasi berada di Keychain dan dihubungkan kembali setelah pindah perangkat.
- Sediakan **Backup sekarang**, pilihan folder tujuan eksternal, dan pengingat backup. Default usulan: upayakan backup harian selama aplikasi berjalan dan media tersedia. Tampilkan sukses eksternal terakhir hanya setelah salinan terverifikasi. Drive terlepas menghasilkan status tertunda. Gunakan volume eksternal terenkripsi atau paket terenkripsi dengan kunci pemulihan disimpan terpisah.
- Restore memvalidasi versi, checksum dan kelengkapan sebelum mengaktifkan workspace. Pulihkan ke direktori baru; biarkan Ari memilih beralih setelah verifikasi. Pastikan snapshot dan file merupakan satu keadaan logis meski sync/impor sedang berlangsung.
- **Lulus jika** restore di lokasi baru dapat membuka satu dokumen asli, menemukan MoM, menampilkan action dan mengekspor ulang laporan final. Backup rusak ditolak dan workspace aktif tetap dapat digunakan.

## 4. Arsitektur dan kepemilikan data

| Lapisan | Keputusan |
|---|---|
| Antarmuka | Astro dibangun statis, React + TypeScript untuk bagian interaktif, shadcn/ui + Tailwind untuk design system. TanStack Table untuk daftar operasional. |
| Server lokal | Rust + Axum menyajikan aset frontend serta API pada origin loopback yang sama. Satu launcher memulai aplikasi; LibreOffice dipanggil sementara untuk konversi. |
| SQLite | Sumber data utama untuk action, jadwal, relasi, snapshot, cache integrasi dan metadata. Gunakan migrasi skema berversi dan transaksi untuk update terkait. |
| Filesystem | Struktur usulan: db/kolaris-ops.sqlite, documents/, knowledge/, cache/previews/. Folder ekspor dan tujuan backup dipilih pengguna. Simpan path relatif agar restore portabel. |
| Rahasia dan batas akses | Simpan token di macOS Keychain. Bind ke loopback; validasi host/origin pada request lokal dan lindungi operasi mutasi dari request lintas origin. Sajikan file melalui ID yang dipetakan ke arsip. Saring path impor/restore, hindari eksekusi macro, dan sanitasi konten pratinjau. Rahasia serta isi dokumen tidak ditulis ke log. |

Model relasi minimum: Project dan Person mengelompokkan Action serta Commitment. ExternalIdentity memetakan identitas sumber ke Person. SourceRecord menyimpan pesan atau tiket beserta kunci unik sumber. EvidenceLink menghubungkan satu atau beberapa sumber ke action, kontribusi atau keputusan. MeetingSeries memiliki Occurrence dan exception. Document memiliki Version. WeeklyReview menyimpan baseline, kontribusi, feedback, dan hasil. ReportSnapshot menyimpan revisi final mandiri. SyncState serta BackupRun mencatat cakupan, waktu, dan hasil.

Untuk operasi lintas file/SQLite, tulis ke staging, verifikasi hasil, dan publikasikan referensi hanya ketika file siap. Startup harus dapat membersihkan atau melanjutkan operasi terputus. Bangun index Markdown dari isi folder. Backup perlu mempertahankan baik relasi database maupun dokumen sumber.

## 5. Navigasi dan design system

Sidebar utama: Ringkasan, Action Tracker, Kalender, Retrospective, Laporan, Dokumen, dan Pengaturan. Pengaturan memuat Integrasi serta Backup & Restore. Gunakan token bersama untuk warna, spasi, tipografi, fokus, dan status. Semua aset termasuk font dan worker PDF tersedia lokal agar UI offline bisa dipakai.

Gunakan DataTable bersama untuk sort, filter, pagination, dan pencarian; tampilkan nama action/dokumen sebagai kolom terlebar dan buka detail saat diklik. Status memakai teks dan warna. Bedakan data kosong, belum disinkronkan, parsial, offline, dan gagal. Tampilkan sumber serta waktu pembaruan dekat angka yang dipakai untuk keputusan. Semua aksi utama dapat dijalankan melalui keyboard.

## 6. Urutan implementasi untuk Claude Code

| Tahap | Hasil yang dapat dicoba Ari | Gerbang penerimaan |
|---|---|---|
| 1 · Fondasi lokal | Launcher, workspace, migrasi, UI dasar, action tracker, backup dan restore awal | Buat action offline, restart, lalu pulihkan di folder baru. |
| 2 · Integrasi | Setup Keychain, konektor Pumble/Jira, identitas dan tautan bukti | Cocokkan satu channel dan satu proyek terhadap data sumber; uji kegagalan parsial dan sync ulang. |
| 3 · Siklus mingguan | Kalender, komitmen Senin, retrospective Jumat, penelusuran blocker | Jalankan satu minggu contoh dengan tambahan scope, action tertunda, dan meeting yang dipindah. |
| 4 · Dokumen dan keputusan | Impor, viewer, vault Markdown, relasi dan backup file | Pindahkan file asal, buka tiga jenis viewer, lalu pulihkan dokumen dan referensinya. |
| 5 · Reporting | Snapshot final, revisi, PPTX dan XLSX | Buka kedua hasil ekspor, cocokkan angka, ubah data sumber lalu ulangi ekspor snapshot lama. |

Gunakan fixture sintetis untuk demo dan pengujian otomatis. Saat kredensial tersedia, lakukan pilot dengan satu channel dan proyek nyata. Uji semua tahap di browser utama Ari pada macOS dan lakukan satu restore workspace lengkap sebelum memakai arsip dokumen sebagai salinan kerja utama.

## 7. Keputusan terbuka saat setup

Ari memilih path workspace, tujuan backup, channel standup, proyek Jira, dan periode histori. Verifikasi platform Jira dan cara penulisan standup sebelum menyelesaikan konektor. Jam meeting, siklus sprint, jadwal bulanan, target KPI per peran, dan isi laporan Holding ditentukan dari praktik tim. Default desain di atas dapat disesuaikan selama pilot.

Scope v1 berakhir pada aplikasi lokal satu pengguna. Deployment VPS, akun karyawan, write-back ke Pumble/Jira, sinkronisasi kalender dua arah, AI pencarian dokumen, dan workflow persetujuan HR dapat dievaluasi terpisah setelah alur Senin–Jumat terbukti dipakai.
