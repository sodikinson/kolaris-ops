# Design system kolaris-ops

Aturan visual dan komponen UI untuk `web/`. Semua path di dokumen ini relatif terhadap `web/`. Sumber kebenaran: `src/styles/global.css` (token), `src/lib/status.ts` (pemetaan status), `src/lib/format.ts` (format tanggal dan angka), `src/lib/tanggal.ts` (hitung tanggal kalender WIB). Bila dokumen dan kode berbeda, kode yang benar; perbarui dokumen ini.

Stack: Astro (static) + React + TypeScript + Tailwind CSS v4 + shadcn/ui (`new-york-v4`, CSS variables) + lucide-react + TanStack Table + Recharts. Target: browser desktop macOS, lebar minimal 1024px, bahasa Indonesia, zona waktu Asia/Jakarta (WIB).

## 1. Prinsip

1. **Satu warna merek.** Emerald. Gradien biru ke emerald (`bg-arus`) hanya untuk item navigasi aktif dan kilau sudut `StatCard`.
2. **Status = teks + warna.** Warna tidak pernah menjadi satu-satunya penanda.
3. **Sumber dan waktu di dekat angka keputusan** (`SourceStamp`).
4. **Lima keadaan data dibedakan:** kosong, belum disinkronkan, parsial, offline, gagal.
5. **Keyboard dan lokal.** Fokus terlihat di setiap elemen interaktif; semua aset (font, ikon, favicon) dimuat lokal.

## 2. Token

Semua token adalah variabel CSS di `src/styles/global.css` (`:root`), dihubungkan ke Tailwind lewat `@theme inline` / `@theme`. Pakai sebagai kelas: `--card` menjadi `bg-card`, `--tone-info-fg` menjadi `text-tone-info-fg`.

### 2.1 Warna

| Variabel | Hex | Pakai |
|---|---|---|
| `--background` | `#f1f3f5` | Kanvas halaman |
| `--foreground` | `#121826` | Teks utama |
| `--card` / `--card-foreground` | `#ffffff` / `#121826` | Kartu, dialog |
| `--popover` / `--popover-foreground` | `#ffffff` / `#121826` | Popover, menu, daftar pilihan |
| `--muted` | `#f5f6f8` | Panel dalam, kepala tabel |
| `--muted-foreground` | `#5b6472` | Teks sekunder; batas paling terang untuk teks |
| `--border` | `#e6e8ec` | Garis kartu, pemisah |
| `--input` | `#838b99` | Batas kontrol (Input, Select, Checkbox, tombol `outline`); 3,43:1 di atas `--card` |
| `--primary` / `--primary-foreground` | `#0b7a55` / `#ffffff` | Tombol utama, tautan |
| `--secondary` / `--secondary-foreground` | `#eef0f3` / `#121826` | Tombol sekunder, badge sekunder |
| `--accent` / `--accent-foreground` | `#eef5f2` / `#121826` | Latar hover |
| `--destructive` / `--destructive-foreground` | `#c4281c` / `#ffffff` | Tombol destruktif, teks galat, tepi kontrol tidak valid; 5,73:1 di atas `--card`, putih di atasnya 5,73:1 |
| `--ring` | `#0e9f6e` | Cincin fokus |
| `--brand` | `#12b076` | Isian saja: bar, titik, progres. Bukan teks |
| `--brand-soft` | `#e3f6ee` | Latar avatar, sorotan grafik |
| `--brand-strong` | `#0a6b4b` | Teks/garis merek di atas putih atau `--brand-soft` |
| `--arus-from` / `--arus-to` | `#0f6cbd` / `#08805b` | Ujung gradien; `--gradient-arus` = 90deg dari `from` ke `to`; kelas `bg-arus` |
| `--sidebar` / `--sidebar-foreground` | `#ffffff` / `#121826` | Sidebar |
| `--sidebar-primary` / `--sidebar-primary-foreground` | `var(--arus-to)` / `#ffffff` | Item aktif (tampil sebagai `bg-arus`) |
| `--sidebar-accent` / `--sidebar-accent-foreground` | `var(--accent)` / `#121826` | Hover item |
| `--sidebar-border` / `--sidebar-ring` | `var(--border)` / `var(--ring)` | Garis dan fokus sidebar |

Kontras: teks minimal 4,5:1; cincin fokus dan batas kontrol minimal 3:1. 41 pasangan diukur di `src/lib/tokens.ts` (`contrastPairs`) dan dijaga `src/lib/tokens.test.ts`, termasuk keadaan hover (`--brand-strong` untuk tombol dan badge utama, `--tone-danger-fg` untuk yang destruktif) dan fokus item menu destruktif. Pasangan hanya menerima hex solid; karena itu teks tidak boleh memakai modifier alpha (lihat bagian 5). Teks putih di atas gradien lulus (5,38:1 di `--arus-from`, 4,94:1 di `--arus-to`).

### 2.2 Keluarga tone

Lima tone, masing-masing `fg` (teks di atas `soft`), `soft` (latar), `solid` (titik). Kelas lewat `toneClasses[tone]` di `src/lib/status.ts`: `text-tone-{tone}-fg`, `bg-tone-{tone}-soft`, `bg-tone-{tone}-solid`.

| Tone | `fg` | `soft` | `solid` |
|---|---|---|---|
| `neutral` | `#3f4856` | `#eef0f3` | `#7a8494` |
| `info` | `#1257a6` | `#e5f0fc` | `#2b7fe0` |
| `warning` | `#8a4b00` | `#fff1d6` | `#e08a00` |
| `danger` | `#b42318` | `#fee9e7` | `#e5484d` |
| `success` | `#0a6b4b` | `#e3f6ee` | `#12b076` |

`toneLabel` memberi nama teks per tone (Netral, Informasi, Perlu perhatian, Bermasalah, Baik); `MetricList` dan `SignalList` memakainya sebagai teks `sr-only` untuk titik berwarna non-netral.

### 2.3 Palet grafik

| Variabel | Hex | Rasio di atas `--card` |
|---|---|---|
| `--chart-1` | `#12b076` | 2,80:1 |
| `--chart-2` | `#2b7fe0` | 4,03:1 |
| `--chart-3` | `#e08a00` | 2,69:1 |
| `--chart-4` | `#0fa3b1` | 3,05:1 |
| `--chart-5` | `#94a3b8` | 2,56:1 |
| `--chart-grid` | `#d8dce2` | 1,38:1; garis bantu grafik, dipasang lewat `stroke: "var(--chart-grid)"`; utilitas `stroke-chart-grid` tersedia dan dipakai kursor tooltip |

Seri tanpa `color` memakai `--chart-1` sampai `--chart-5` berurutan. Semuanya isian, bukan teks. Isian area `TrendArea` adalah warna seri yang memudar ke transparan, bukan `bg-arus`.

### 2.4 Bentuk dan bayangan

`--radius: 0.75rem`. Skala turunan:

| Kelas | Nilai | Pakai |
|---|---|---|
| `rounded-sm` | 6px | Chip kecil (`DeltaChip`), item menu |
| `rounded-md` | 8px | Tombol, input, tab, item nav, popover dan menu |
| `rounded-lg` | 10px | Panel dalam, tooltip grafik |
| `rounded-xl` | 12px | Kartu, dialog |
| `rounded-2xl` | 16px | Cadangan; belum dipakai komponen produk |
| `rounded-full` | penuh | Badge, titik, progres |

| Kelas | Nilai | Pakai |
|---|---|---|
| `shadow-card` | `0 1px 2px rgb(16 24 40 / 0.04), 0 0 0 1px rgb(16 24 40 / 0.03)` | Kartu (bawaan `Card`) |
| `shadow-pop` | `0 8px 24px -4px rgb(16 24 40 / 0.12), 0 2px 6px rgb(16 24 40 / 0.06)` | Dialog, popover, menu, tooltip grafik, hover `StatCard` bertautan |
| `shadow-nav-active` | `0 6px 14px -6px var(--arus-to)` | Item navigasi aktif |

Kontrol (tombol `outline`, input, textarea, select, kotak centang) memakai `shadow-xs` bawaan Tailwind; tab aktif memakai `shadow-sm`. Ketiga bayangan kustom didaftarkan di `cn()` (`src/lib/utils.ts`) dan diuji di `src/lib/utils.test.ts`.

Spasi tata letak: `p-page` / `px-page` 24px (area utama), `p-card` / `px-card` 20px (isi kartu), `gap-grid` 16px (antar kartu), `w-sidebar` 232px. Breakpoint kustom `wide:` = 1400px (`--breakpoint-wide`): baris KPI lima kolom, tiga kartu sejajar, dan dua grafik berdampingan baru aktif di sini; di bawahnya (1024 sampai 1399px, konten 742 sampai 1000px) susunannya bertumpuk atau 3+2. Di 1400px ke atas, baris dua grafik dan baris tiga kartu daftar memakai subgrid (`wide:grid-rows-subgrid`, kelas `sejajarBaris` di `index.astro`) sehingga kepala, isi, dan footer kartu sejajar antar kartu walau teksnya berbeda jumlah baris.

### 2.5 Skala tipe

| Kelas | Ukuran / tinggi baris | Bobot | Pakai |
|---|---|---|---|
| `text-page-title` | 22px / 28px, tracking -0,01em | 700 | Judul halaman (h1); `/design-system` juga memakainya untuk judul bagian (h2) |
| `text-kpi` | 26px / 32px, `tabular-nums` | 700 | Angka utama `StatCard` |
| `text-card-title` | 15px / 22px | 600 | Judul kartu, judul dialog |
| `text-body` | 14px / 20px | normal | Isi, tabel, formulir (dasar `body`) |
| `text-small` | 13px / 18px | normal | Deskripsi, keterangan |
| `text-caption` | 12px / 16px | 500 | Kepala kolom, label kecil, `SourceStamp` |

### 2.6 Font

- `--font-sans`: Plus Jakarta Sans Variable, seluruh UI.
- `--font-mono` (`font-mono`): JetBrains Mono Variable, kunci tiket, ID, checksum.

Dimuat dari paket `@fontsource-variable/plus-jakarta-sans` dan `@fontsource-variable/jetbrains-mono` (impor di `global.css`). Angka di tabel dan KPI memakai `tabular-nums`. Primitif shadcn di `ui/` masih memakai `text-sm` (14px / 20px, setara `text-body`) dan `text-xs` (setara `text-caption`); hanya `DialogTitle` yang sudah dipindah ke skala. Komponen sistem memakai token skala.

### 2.7 Fokus dan gerak

- Fokus: `:focus-visible` memberi outline 2px `--ring`, offset 2px, di semua elemen. Pengecualian: item menu, opsi, dan tombol judul baris tabel memakai offset -2px; `main#konten` (sasaran tautan lewati) difokuskan lewat kode dan tidak menampilkan outline. Baris tabel sendiri tidak masuk urutan Tab; setiap baris punya satu tombol di sel judul (Enter atau Spasi membuka detail, fokus kembali ke tombol itu saat dialog ditutup). Di pagination, fokus pindah ke tombol lawan bila tombol yang difokus menjadi nonaktif.
- Hover: transisi 150ms (`--default-transition-duration`).
- Muat halaman: kelas `reveal` (fade + geser 8px, 420ms, tunda `--reveal-index` x 60ms, maksimum indeks 8), hanya CSS. Diaktifkan lewat prop `index` pada `StatCard` dan `SectionCard`.
- `prefers-reduced-motion: reduce` mematikan semua animasi dan transisi.

## 3. Pemetaan semantik

### 3.1 Status action (`actionStatusMeta`, `ActionStatus`)

| Nilai | Label | Tone |
|---|---|---|
| `terbuka` | Terbuka | `neutral` |
| `berjalan` | Berjalan | `info` |
| `menunggu` | Menunggu | `warning` |
| `blocked` | Blocked | `danger` |
| `selesai` | Selesai | `success` |

Render dengan `<StatusBadge status="..." />` (titik + label).

### 3.2 Keadaan data (`dataStateMeta`, `DataStateKind`)

| Kind | Tone | Ikon lucide | Judul bawaan | Deskripsi bawaan |
|---|---|---|---|---|
| `kosong` | `neutral` | `Inbox` | Belum ada data | Data akan tampil di sini setelah ditambahkan atau diimpor. |
| `belum-sinkron` | `info` | `RefreshCwOff` | Belum disinkronkan | Sumber ini belum pernah ditarik. Jalankan sinkronisasi untuk melihat data terbaru. |
| `parsial` | `warning` | `TriangleAlert` | Data parsial | Sebagian data belum berhasil diambil, sehingga angka di sini bisa belum lengkap. |
| `offline` | `neutral` | `WifiOff` | Offline | Tidak ada koneksi ke sumber. Menampilkan data terakhir yang tersimpan. |
| `gagal` | `danger` | `CircleX` | Gagal | Pengambilan data gagal. Coba lagi atau periksa pengaturan integrasi. |

`DataState` memakai `role="alert"` untuk `gagal`, `role="status"` untuk lainnya. `SourceStamp` dengan `state` mengganti ikon `Database` dengan ikon keadaan, mewarnai seluruh stempel dengan tone keadaan, dan menambah judul keadaan di belakang waktu (kecuali `belum-sinkron` tanpa waktu, yang judulnya sudah ada di kalimat); `updatedAt={null}` menampilkan "Belum pernah disinkronkan" untuk `belum-sinkron`, "Belum pernah diperbarui" untuk sumber lain, dan tidak menampilkan kalimat waktu untuk `kosong`. `SinkronCard` menurunkan label dan tone barisnya dari `state` sumber, jadi satu sumber tidak bisa tampil "Sukses" sementara keadaannya parsial. Kolom Status di Integrasi memakai `labelStatusSync` (`src/lib/integrasi.ts`), yang menurunkan label parsial dan gagal dari `dataStateMeta`, sehingga "Data parsial" dan "Gagal" bertulisan sama di Ringkasan, Pengaturan, dan Integrasi.

## 4. Komponen

Impor dari barrel: `@/components/data`, `@/components/data-table`, `@/components/charts`, `@/components/ui/<nama>`.

| Komponen | Path | Kapan dipakai | Props utama |
|---|---|---|---|
| `StatCard` | `src/components/data/StatCard.tsx` | Satu angka KPI (kilau gradien di sudut) | `icon`, `label`, `value`, `delta`, `footer`, `href`, `index` |
| `SectionCard` | `src/components/data/SectionCard.tsx` | Blok berjudul di halaman | `title`, `description`, `action`, `footer`, `divider`, `index`, `headingLevel` (2 / 3), `contentClassName` |
| `SourceStamp` | `src/components/data/SourceStamp.tsx` | Sumber + waktu pembaruan di dekat angka | `source`, `updatedAt` (`Date` / string / `null`), `state` |
| `DeltaChip` | `src/components/data/DeltaChip.tsx` | Perubahan persen vs periode lalu | `value`, `positiveIsGood`, `fractionDigits`, `baseline` (teks `sr-only`, mis. "dibanding minggu lalu"); tidak merender apa pun bila `value` bukan angka terhingga |
| `StatusBadge` | `src/components/data/StatusBadge.tsx` | Status action | `status` |
| `ToneBadge` | `src/components/data/ToneBadge.tsx` | Chip berwarna tone dengan teks | `tone`, `dot` |
| `DataState` | `src/components/data/DataState.tsx` | Keadaan data kosong/belum sinkron/parsial/offline/gagal | `kind`, `variant` (`full` / `inline`), `title`, `description`, `detail`, `action` |
| `DataStateIcon` | `src/components/data/DataStateIcon.tsx` | Ikon sesuai keadaan data | `kind` |
| `Notice` | `src/components/data/Notice.tsx` | Hasil sebuah aksi di dalam halaman (berhasil, informasi, peringatan, galat). Bukan toast: menetap sampai ditutup, tidak mengambil fokus | `tone` (`success` / `info` / `warning` / `danger`), `title`, `children` (rincian), `action`, `onDismiss` (menampilkan tombol tutup berlabel), `className`; `role="alert"` untuk `danger`, `role="status"` untuk lainnya |
| `DetailList` / `DetailItem` | `src/components/data/DetailList.tsx` | Daftar label-nilai untuk detail (dl/dt/dd) | `DetailList`: `columns` (1 / 2 / 3, bawaan 2); `DetailItem`: `label`, `children`, `className` (mis. `col-span-2` agar membentang) |
| `MetricList` | `src/components/data/MetricList.tsx` | Daftar label-nilai dengan titik tone | `items` (`label`, `value`, `tone`, `href`); status ditulis di dalam `value` (mis. "Sukses · 09.30 WIB"); `href` menjadikan label tautan dengan ikon panah |
| `ProgressRow` | `src/components/data/ProgressRow.tsx` | Progres pembilang/penyebut atau persen | `label`; `pembilang` + `penyebut` + `unavailableText`, atau `percent` + `valueLabel` |
| `Field` | `src/components/data/Field.tsx` | Label + kontrol + petunjuk atau galat (ikon + teks) dengan `aria-describedby` / `aria-invalid` terpasang | `label`, `hint`, `error`, `children: (control) => ReactNode`; sebarkan `control` ke `Input`, `Textarea`, atau `SelectTrigger` |
| `SignalList` | `src/components/data/SignalList.tsx` | Sinyal yang perlu perhatian | `items` (`id`, `tone`, `text`, `detail`, `href`) |
| `SectionHeading` | `src/components/data/SectionHeading.tsx` | Judul + deskripsi untuk blok di atas tabel atau daftar yang tidak berada di dalam kartu (di dalam kartu pakai `SectionCard`) | `id`, `title`, `description`, `level` (2 / 3, bawaan 2), `headingRef` + `focusable` (judul menerima fokus programatik, mis. setelah hapus baris), `className` |
| `Stepper` | `src/components/data/Stepper.tsx` | Urutan langkah (restore, draf laporan). Status = teks + ikon + garis berwarna. `ditolak` menandai langkah aktif yang gagal; `perlu-diperbaiki` menandai langkah yang sudah dilihat tetapi masih punya galat (bukan langkah aktif, jadi tidak ber-`aria-current`) | `items` (`id`, `label`, `status`: `selesai` / `sekarang` / `ditolak` / `perlu-diperbaiki` / `berikutnya`, `caption`), `ariaLabel`, `onSelect` (bila ada, tiap langkah menjadi tombol), `className` |
| `CountTabs` | `src/components/data/CountTabs.tsx` | Tab berbentuk pil dengan jumlah baris; pasang di dalam `Tabs` | `items` (`value`, `label`, `count`, `tone`: hanya bila angkanya perlu perhatian), `ariaLabel`, `listRef` |
| `RadioCard` | `src/components/data/RadioCard.tsx` | Satu pilihan dari beberapa dengan penjelasan; seluruh kartu bisa diklik | semua props `input` kecuali `type`; `children` (judul + uraian) |
| `DataTable` | `src/components/data-table/DataTable.tsx` | Semua daftar: urut, filter, cari, pagination | `columns`, `data`, `getRowId`, `searchPlaceholder`, `searchableColumns`, `facets`, `onRowOpen`, `pageSize`, `initialSorting`, `emptyState` (bawaan: `DataState kind="kosong"` inline), `toolbarActions`, `onReset` (dipanggil bersama Reset filter agar filter di luar tabel ikut dibersihkan), `caption`, `className` |
| `createDataTableColumnHelper` | `src/components/data-table/features.ts` | Mendefinisikan kolom; `meta`: `primary` (kolom judul, lebar sisa dengan lantai 14rem), `align` (`left` / `right`), `width` (kolom sekunder, bawaan 8rem), `hideBelowXl` (sembunyikan di bawah 1280px) | generik pada tipe baris |
| `TrendArea` | `src/components/charts/TrendArea.tsx` | Tren sepanjang waktu | `data`, `xKey`, `series`, `valueFormatter`, `height`, `ariaLabel` |
| `CompareBars` | `src/components/charts/CompareBars.tsx` | Perbandingan antar kategori | props `TrendArea` + `highlightKey` |
| `Sidebar` | `src/components/shell/Sidebar.tsx` | Navigasi utama (dipasang `AppLayout`); di dasarnya catatan statis "Mode contoh": Action Tracker, Backup & Restore, serta angka action dan status backup di Ringkasan tersimpan di workspace lokal; kartu lain di Ringkasan dan halaman lain masih data sintetis | `currentPath` |
| `SubNav` | `src/components/shell/SubNav.tsx` | Navigasi berbasis tautan untuk bagian dengan sub-rute, dipasang di atas isi halaman (bukan di Topbar). Item aktif: garis bawah + `aria-current="page"`, cocok persis dengan `currentPath` | `items` (`{ href, label }[]`, mis. `pengaturanNav` dari `src/lib/nav.ts`), `currentPath`, `ariaLabel`, `className` |
| `Topbar` | `src/components/shell/Topbar.tsx` | Judul halaman (satu h1) dan blok pengguna | `title`, `subtitle`, `actions` |
| `AppLayout` | `src/layouts/AppLayout.astro` | Kerangka semua halaman | `title`, `subtitle`, `currentPath`; slot `actions` |
| Helper tanggal WIB | `src/lib/tanggal.ts` | Hitung tanggal kalender tanpa bergantung zona waktu runtime. `KunciTanggal` = teks `YYYY-MM-DD` untuk hari kalender di Asia/Jakarta | `kunciWib(instan)`, `tanggalDariKunci(kunci, jam = "12:00")`, `tambahHari`, `hariKe` (1 Senin sampai 7 Minggu), `seninPekan`, `hariPekan`, `labelRentang` (mis. "30 Nov – 4 Des 2026"), `parseTanggalInput` (nilai `input type="date"`, `null` bila bukan tanggal yang ada) |
| Primitif shadcn | `src/components/ui/*.tsx` | Kontrol dasar: `alert`, `avatar`, `badge`, `button`, `card` (`Card`, `CardTitle`, `CardAction`, `CardDescription`), `chart`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `progress`, `select`, `table`, `tabs`, `textarea`, `tooltip` | `Button`: `variant` (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`), `size` (`default`, `xs`, `sm`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`), `asChild` |

Catatan:

- `DataTableToolbar`, `DataTableColumnHeader`, `DataTablePagination` adalah bagian dalam `DataTable` dan tidak diekspor dari barrel `@/components/data-table`.
- `DataTable` memakai tata letak tabel tetap (`table-fixed` dengan `<colgroup>`): kolom sekunder berlebar tetap, kolom judul mengisi sisa dan tidak pernah lebih sempit dari 14rem, sehingga kepala kolom tidak bergeser antar halaman atau urutan. Bila total lebar minimum melebihi area, tabel tergulir ke samping di dalam kartu, bukan halaman. Isi sel dipotong dengan elipsis; kolom Proyek disembunyikan di bawah 1280px dan nama proyek tampil di baris kedua sel judul, setelah kunci tiket.
- Judul `SectionCard` yang berada di dalam bagian halaman berjudul h2 harus memakai `headingLevel={3}`.
- `src/components/dashboard/*` adalah komposisi halaman Ringkasan: `KpiRow`, `KeputusanCard` + `TindakLanjutCard` (daftar action lewat `DaftarAction`), `AgendaCard`, `KomitmenTrendCard`, `ActionSelesaiCard`, `PerhatianCard`, `ProgresProyekCard`, `SinkronCard`, `TautanKartu` (tombol ikon ke halaman penjelas). Setiap angka dan daftar di Ringkasan menaut ke halaman yang menjelaskannya: KPI dan judul kelompok ke `/actions?tampilan=<tampilan>`, baris action ke `/actions?id=<id>`, agenda ke `/kalender?id=<id rapat>`, kartu sinkron ke `/pengaturan/integrasi` dan baris backup ke `/pengaturan/backup`, kartu progres per proyek ke `/retrospective` (pekan berjalan), serta kartu tren dan sinyal komitmen pekan lalu ke `/retrospective?minggu=<senin pekan itu>` (`hrefRetro`). Batang "Action selesai per minggu" memakai riwayat ringkas per pekan dari fixture Retrospective (`pekanKomitmen`), bukan dihitung dari `selesaiPada` di workspace; deskripsinya menyebut "data contoh" dan stempelnya bersumber "Retrospective mingguan", bukan "Action Tracker", sehingga tidak tampil sebagai angka workspace. Angka dan urutan daftar berasal dari fungsi yang sama dengan Action Tracker (`filterTampilan`, `hitungTampilan` di `src/lib/actions.ts`; `daftarKpi`, `kartuKpi`, `hrefTampilan`, `hrefAction`, `hrefRapat`, `hrefRetro` di `src/lib/ringkasan.ts`), jadi KPI selalu sama dengan jumlah baris tampilan yang ditautnya. `KpiRow`, `KeputusanCard`, `TindakLanjutCard`, dan `PerhatianCard` adalah island `client:load` yang membaca `GET /api/actions` (dan `/api/people`, `/api/projects`) lewat satu `useDataAction` (`src/components/data/useDataAction.ts`): satu permintaan dipakai bersama semua island, jadi keadaan gagal hanya tampil sekali (`GagalMuat` inline di atas baris KPI; kartu lain menampilkan teks netral). Selama memuat, kartu menampilkan kerangka dengan tinggi yang dicadangkan (`BarMemuat`, `StempelMemuat` di `src/components/data/Memuat.tsx`; setiap kelompok daftar action mencadangkan tinggi lima baris (`min-h-[16.25rem]`) pada keadaan memuat, gagal, dan siap, dan `StempelMemuat` memakai stempel tak terlihat dengan waktu contoh sepanjang stempel nyata, jadi halaman tidak bergeser saat data tiba; harganya ruang kosong di kelompok yang barisnya kurang dari lima). `KpiRow` tidak lagi menampilkan `DeltaChip` "dibanding minggu lalu": pembanding itu dulu dari fixture dan workspace nyata belum menyimpan riwayat KPI. Bagian yang tidak berasal dari action (agenda, komitmen, progres proyek, baris Jira dan Pumble di kartu sinkron, kartu grafik) tetap fixture; kartu grafik memuat `TrendArea` / `CompareBars` sebagai island, `SinkronCard` adalah island `client:load` hanya untuk baris backup (data nyata lewat `useBackup`; selama memuat tampil "Memuat…", bila gagal "Tidak dapat dimuat", dan workspace yang belum pernah dibackup tampil "Belum pernah"), kartu lain statis. Jadikan contoh pola, bukan pustaka.
- Data nyata: `src/lib/api.ts` (`get`, `send`, `GalatApi` dengan `status`, `galat`, `fields`) adalah satu-satunya pintu ke server lokal. Action Tracker (`ActionTrackerMuat` memuat, `ActionTrackerPage` menampilkan) memuat action, orang, dan proyek dari server; nama PIC dan proyek dibaca dari daftar server (`namaAktor`, `namaProyek`, `DaftarPilihan` untuk validasi), bukan dari fixture, karena id di workspace nyata berupa teks bebas. Setiap mutasi memanggil API dan mengganti item dengan respons server (tanpa pembaruan optimistis); `hariIni` dan `sekarang` datang dari respons server dan tidak berubah sampai halaman dimuat ulang. Validasi sisi klien (`validasiDraft`) tetap untuk umpan balik instan; galat 422 `fields` dipetakan ke field yang sama (`gagalDari`). Fungsi transisi murni (`buatAction`, `simpanEdit`, `tandaiSelesai`, `bukaKembali`, `arsipkan`) tetap menjadi spesifikasi perilaku yang ditiru server; UI memakai `buatAction` dan `simpanEdit` sebagai pemeriksaan awal (validasi, peringatan tanggal, deteksi "tidak ada perubahan", catatan riwayat). Keadaan: memuat (kerangka), gagal (`GagalMuat`: pesan galat server dan tombol Coba lagi; petunjuk `./mulai.sh` hanya bila server tidak terjangkau, bukan untuk 5xx dari server yang berjalan), kosong (tanpa proyek atau PIC: penjelasan dan perintah `seed-demo`), kegagalan mutasi (`Notice` danger di dalam dialog; dialog tetap terbuka dengan isian utuh), dan pengiriman ganda diabaikan selama permintaan berjalan (tombol Arsipkan dan Buka kembali ikut menampilkan keadaan sibuk; mutasi kedua dari dialog lain ditolak dengan pesan "Perubahan sebelumnya masih disimpan"). Respons mutasi hanya menutup dialog yang mengirimnya; bila dialog itu sudah berganti, hasilnya tampil sebagai `Notice` halaman (galat juga). Respons 404 (action sudah tidak ada) menyegarkan daftar, menutup dialog, dan menampilkan `Notice` peringatan. Setelah "Coba lagi" berhasil, fokus pindah ke tab aktif di Action Tracker dan ke kartu KPI pertama di Ringkasan. Stempel Jira dan Pumble di Action Tracker memakai keadaan `belum-sinkron` sampai Tahap 2, bukan waktu fixture.
- Angka komitmen dari Retrospective punya satu waktu pembaruan di semua halaman: `waktuPembaruanBaseline` (`src/lib/retro.ts`, waktu hasil terkonfirmasi terbaru atau waktu baseline direkam), diekspor fixture sebagai `retroSelesaiPada` (pekan lalu) dan `retroPekanIniPada` (pekan berjalan) di `src/fixtures/commitments.ts`. Ringkasan, Retrospective, dan stempel sumber laporan memakai nilai itu; `fixtures.test.ts` menjaganya, termasuk angka per proyek snapshot laporan final terhadap baseline Retrospective pekan itu. Proyek tanpa komitmen awal tampil "Tidak ada komitmen awal untuk proyek ini"; "Baseline belum tersedia" hanya bila pekan itu tidak punya baseline (`teksProgresKosong`, `src/lib/retro.ts`).
- `DataTable`: hasil filter nol tampil sebagai `DataState kind="kosong"` inline (role status) dengan tombol Reset filter. Reset membersihkan pencarian dan facet, lalu memanggil `onReset` bila ada; Action Tracker memakainya untuk ikut mengosongkan rentang tanggal.
- `src/pages/404.astro` (isi: `TidakDitemukan` di `src/components/shell/`) membangun `404.html` dengan shell yang sama, `DataState kind="kosong"`, dan tombol ke Ringkasan.
- Komposisi per area (`actions`, `kalender`, `retrospective`, `laporan`, `dokumen`, `integrasi`, `backup`, `viewer`) tinggal di `src/components/<area>/`, satu island per halaman (`*Page.tsx`, `RetrospectiveApp.tsx`, `IntegrasiPage.tsx`, `BackupHalaman.tsx`). Logika keputusan murni ada di `src/lib/<area>.ts` dengan tes `node:test`; komponen hanya memanggilnya. Bila dua area membutuhkan blok yang sama, pindahkan ke `src/components/data/` (cara `RadioCard`, `Stepper`, `CountTabs`, `SectionHeading` dibuat) dan tambahkan contohnya di `/design-system`; jangan impor lintas folder area.
- `DataTable`: baris kosong dan baris pengisi memakai `colSpan` sebanyak kolom yang tampil ditambah satu sel tersembunyi (`xl:table-cell`) untuk kolom `hideBelowXl`, sehingga lebar tabel tidak bergeser di 1024px.
- `src/components/pengaturan/*` adalah komposisi halaman Pengaturan (ikhtisar dengan dua kartu tautan; kartu seluruhnya menjadi tautan seperti `StatCard` ber-`href`). Kartu Backup & Restore di ikhtisar membaca `GET /api/meta` dan `GET /api/backup` lewat `useBackup` (`src/components/data/useBackup.ts`, satu permintaan dipakai bersama kartu Backup di Ringkasan dan halaman Backup) dan memakai `percobaanBermasalah` (`src/lib/backup.ts`), fungsi yang sama dengan kartu Backup sekarang, sehingga percobaan tertunda atau gagal tampil di semua tempat. Jadikan contoh pola, bukan pustaka.
- `Notice`: tampilkan setelah aksi selesai, di dekat aksi atau di atas isi halaman; judul menyebut hasilnya ("Action disimpan"), rincian di `children`. Tombol tutup membuat `Notice` hilang dari DOM, jadi pemanggil mengembalikan fokus ke pemicu aksi di `onDismiss`. Tidak ada toast: pesan yang hilang sendiri tidak bisa dibaca ulang.
- `src/components/showcase/*` hanya untuk halaman `/design-system`; jangan diimpor dari halaman produk.
- `cn()` di `src/lib/utils.ts` mengenali token teks (`page-title`, `kpi`, `card-title`, `body`, `small`, `caption`) spasi (`card`, `page`, `grid`, `sidebar`), dan bayangan (`card`, `pop`, `nav-active`).

## 5. Aturan pakai

| Lakukan | Jangan |
|---|---|
| Pakai kelas token (`bg-card`, `text-muted-foreground`, `text-tone-danger-fg`). Warna baru: tambah ke `global.css` dan `@theme inline`. | Menulis hex, `rgb()`, atau warna Tailwind bawaan di komponen. |
| Tampilkan status lewat `StatusBadge` / `ToneBadge` dengan label teks. | Titik atau warna tanpa teks. |
| Pakai `text-brand-strong` atau `text-tone-success-fg` untuk teks hijau. | `--brand` dan `--chart-*` sebagai warna teks. |
| Pakai token solid untuk teks (`text-muted-foreground`, `text-destructive`). Keadaan hover dan fokus memakai token juga (`hover:bg-brand-strong`, `focus:bg-tone-danger-soft`) dan pasangannya ada di `contrastPairs`. | Modifier alpha pada teks atau latar teks (`text-foreground/70`, `text-destructive/90`, `opacity-50` pada ikon pembawa makna): kontrasnya tidak terukur oleh `contrastPairs`. |
| Letakkan `SourceStamp` di `footer` kartu atau dekat angka yang dipakai untuk keputusan. | Angka keputusan tanpa sumber dan waktu. |
| Pakai satu `DataTable` untuk setiap daftar. Kolom judul `meta: { primary: true }` (terlebar), kolom sekunder `meta: { width }`, kolom angka `meta: { align: "right" }`, isi `caption`, buka detail lewat `onRowOpen`. Nilai kolom (accessor) harus teks yang tampil, agar urut, cari, dan facet cocok dengan yang dilihat pengguna. | Tabel buatan sendiri; kolom judul sempit. |
| Biarkan halaman statis. Island hanya untuk interaktivitas atau data dari server: `client:visible` untuk grafik, `client:load` untuk `DataTable`, form, dan kartu yang membaca `/api`. | Menghidrasi komponen yang tidak interaktif dan tidak butuh data server. |
| Akses server lokal lewat `src/lib/api.ts`: `get` untuk baca, `send` untuk `POST` / `PUT` (selalu `Content-Type: application/json`, `{}` bila tanpa isi). Ganti item dengan respons server setelah mutasi; "hari ini" dan "sekarang" dari respons server. Galat non-2xx berbentuk `GalatApi` (`galat` untuk Ari, `fields` untuk field form). | `fetch` langsung di komponen; pembaruan optimistis; `Date.now()` atau `new Date()` tanpa argumen untuk "hari ini" data nyata; galat server yang tidak tampil di layar. |
| Muat font dari `@fontsource-variable`, ikon dari `lucide-react`, gambar dari `public/` atau `src/`. | CDN, Google Fonts, gambar remote. |
| Tulis copy UI dalam bahasa Indonesia. Istilah produk yang sudah baku (Blocked, Action Tracker, Retrospective) dipertahankan. | Copy campur bahasa tanpa alasan. |
| Format lewat `src/lib/format.ts`: `formatTanggal` (2 Des 2026), `formatHariTanggal` (Rabu, 2 Des 2026), `formatJam` (09.32 WIB), `formatTanggalJam`, `formatAngka`, `formatPersen`, `formatRelatif(nilai, now)`. | `toLocaleString`, `Intl.DateTimeFormat`, atau `Date.now` langsung di komponen. |
| Biarkan `Topbar` menjadi satu-satunya h1 (judul dari prop `title` `AppLayout`). | Menambah h1 di isi halaman. |
| Konfirmasi aksi merusak lewat `Dialog`: `Batal` (outline) lebih dulu di footer agar fokus awal jatuh pada pilihan aman, lalu tombol `destructive`. Contoh di Form & aksi. | Menghapus tanpa konfirmasi; fokus awal pada tombol destruktif. |
| Pakai `Field` untuk setiap kolom formulir dan `type="date"` bawaan untuk tanggal. | Merangkai label dan `aria-describedby` manual. |
| Tulis status di dalam teks nilai `MetricList` dan di kalimat `SignalList`; titik hanya penegas. | Titik berwarna sebagai satu-satunya pembeda antar baris. |
| Beri `string` tanggal dengan offset (`...Z`) pada formatter; zona waktu selalu WIB. | String tanggal tanpa offset (diparse di zona runtime, hasilnya bisa berbeda antara build dan browser). |
| Konfirmasi hasil aksi (disimpan, terkirim, gagal) lewat `Notice` dengan judul yang menyebut hasilnya; aksi pemulihan (Coba lagi) di slot `action`. | Aksi yang selesai tanpa kabar; toast yang hilang sendiri; `Alert` default untuk hasil mutasi. |
| Aksi tulis yang hanya hidup di state halaman: `Notice` hasil menyebut batasnya di akhir rincian. Retrospective dan Kalender memakai "Mode contoh: perubahan hanya tersimpan selama halaman ini terbuka."; Dokumen menyebut bahwa penulisan file atau metadata baru dikerjakan server lokal pada tahap berikutnya dan sekarang hanya berlaku selama sesi. Laporan dan Integrasi belum mengikuti aturan ini. | `Notice` "disimpan" yang membuat Ari mengira perubahan bertahan setelah muat ulang. |
| Form di dialog yang gagal validasi: dialog tetap terbuka dengan isian utuh dan fokus pindah ke field pertama ber-`aria-invalid="true"` (Retrospective: `DialogForm`; Kalender: `useGalatForm`; Dokumen: `FormCatatan`, `UbahMetadata`). | Menutup dialog, mengosongkan isian, atau membiarkan fokus di tombol simpan. |
| Enter yang ditahan (`event.repeat`) tidak mengulang aksi: dialog tidak terbuka lagi setelah fokus kembali ke pemicu, dan tombol tidak terpicu berulang. Satu listener `keydown` fase capture di `src/layouts/AppLayout.astro` menelan Enter berulang untuk semua halaman; pengecualian hanya textarea tempat tekanan itu dimulai (baris baru). | Menambah peredam Enter per halaman atau jendela waktu (`setTimeout`) di komponen. |
| Hitung tanggal kalender (hari ini, awal pekan, tambah hari, rentang) lewat `src/lib/tanggal.ts` dengan `KunciTanggal`, dan baca masukan `type="date"` lewat `parseTanggalInput`. | `new Date(kunci)`, `setDate`, `getDay`, `getTimezoneOffset`, atau parse `YYYY-MM-DD` buatan sendiri: hasilnya bergantung zona waktu runtime. |
| Pakai `toneClasses[tone]` untuk kelas tone. | Menyusun nama kelas tone dari string dinamis (Tailwind tidak akan membuatnya). |
| Pakai fixture sintetis di `src/fixtures/` dengan tanggal tetap (`SEKARANG`) untuk halaman yang belum terhubung ke server (semua kecuali Action Tracker, Backup & Restore, serta angka action dan status backup di Ringkasan dan Pengaturan). Kalender menjalankan jam halaman yang berangkat dari `SEKARANG` (untuk pengingat), dan Kalender serta Dokumen tetap fixture tetapi membaca relasi ke action dari server lewat `useDataAction` (baca saja); keduanya dijelaskan di bagian 8; id action di fixture mereka (`a01` sampai `a24`) cocok dengan workspace `seed-demo`, dan id yang tidak dikenal server tampil "Action tidak ditemukan (<id>)". Referensi silang antar fixture (id action, dokumen, rapat, laporan, tiket, orang, proyek) dijaga oleh tes integritas di `src/fixtures/fixtures.test.ts`; tambah entitas baru berarti tes itu tetap hijau. | Data nyata atau nama orang/perusahaan nyata di contoh dan tes; id yang menunjuk entitas yang tidak ada. |
| Taruh `cursor-pointer` di primitif (`button`, `checkbox`, `tabs`, `select`) dan di `RadioCard`. | `cursor-pointer` lokal di komponen halaman. |
| Hilangkan outline fokus hanya pada wadah yang menerima fokus programatik (mis. `DialogContent`) dengan `focus-visible:outline-none!`. | `outline-none` biasa: aturan global `:focus-visible` tidak berlapis dan menang, jadi kelas itu tidak bekerja, dan outline tetap muncul. |
| Judul di atas tabel atau daftar yang bukan kartu: `SectionHeading` (h2, atau h3 bila di dalam bagian h2). Judul yang harus menerima fokus setelah aksi: `focusable` + `headingRef`. | `<h2>` dengan kelas ditulis ulang di tiap halaman. |
| Pilihan tunggal dengan penjelasan: `RadioCard`. Urutan langkah: `Stepper`. Tab dengan jumlah: `CountTabs`. | Kartu radio, indikator langkah, atau tab berhitung buatan sendiri per halaman. |
| Mulai subtitle halaman produk dengan `formatHariTanggal(SEKARANG)` lalu ` · ` dan deskripsi singkat. Pengecualian: Action Tracker, Backup & Restore, Pengaturan, dan Ringkasan, yang subtitle statisnya tanpa tanggal karena tanggal nyata datang dari server; waktunya tampil di `SourceStamp` di dalam island. Bungkus isi halaman dengan `flex flex-col gap-grid`. | Subtitle tanpa tanggal di halaman yang masih fixture; `gap-6` atau spasi lain di pembungkus halaman. |
| Tanggal pendek tanpa tahun (mis. "2 Des") lewat `formatTanggalPendek`. | Memotong string `formatTanggal` dengan regex atau `slice`. |
| Tulis tombol sebagai kata kerja + objek ("Simpan cakupan"); batal selalu `Batal` (outline), dialog baca-saja `Tutup`, aksi yang datanya hilang `Hapus`, aksi yang bisa dipulihkan `Arsipkan` / `Nonaktifkan`. | `OK`, `Ya`, `Kirim` tanpa objek; `Batal` yang sebenarnya menutup dialog baca-saja. |
| Bentuk tautan dalam Ringkasan lewat `hrefAction`, `hrefRapat`, `hrefRetro`, `hrefTampilan` (`src/lib/ringkasan.ts`). Tautan `?id=` dan `?minggu=` harus membuka entitas atau pekan yang dimaksud; tautan rapat dari Dokumen memakai `/kalender?id=<id>`. | Menulis string `/actions?id=...` di komponen; tautan ke id yang tidak ada; tautan angka ke halaman yang membuka pekan atau tampilan lain. |
| Tulis satu fakta dengan satu nilai di semua halaman: status dan waktu selesai action sama di Action Tracker, Retrospective, dan laporan; waktu pembaruan Retrospective dari `waktuPembaruanBaseline`; persentase total dengan satu desimal ("81,8%"). | Mengetik ulang angka, jam, atau status yang sudah punya sumber di fixture lain. |

## 6. Cara menambah komponen baru

1. Cek tabel bagian 4. Primitif baru dari shadcn: `pnpm exec shadcn add <nama>`, lalu sesuaikan ke token (tanpa hex).
2. Tempatkan di folder yang sesuai: `ui/` (primitif), `data/` (blok data, ekspor lewat `index.ts`), `data-table/`, `charts/`.
3. Perluas `ComponentProps<"elemen">`, gabungkan `className` lewat `cn()`. Pengecualian: `StatCard` dan `DataTable` bertipe props tertutup (hanya `className`).
4. Warna dan tone hanya dari token. Teks baru yang memakai warna baru: tambahkan pasangannya ke `contrastPairs` di `src/lib/tokens.ts`.
5. Ukuran teks dan spasi memakai `text-*` dan `px-card` / `gap-grid`. Token teks atau spasi baru didaftarkan di `src/lib/utils.ts`.
6. Status atau keadaan selalu bersama label teks; ikon dekoratif `aria-hidden="true"`. Semua aksi bisa lewat keyboard dengan fokus terlihat; jangan menghapus outline global.
7. Tambahkan contoh di `src/components/showcase/` dan bagian terkait di `src/pages/design-system.astro`, lalu perbarui dokumen ini.
8. Jalankan `pnpm check`, `pnpm test`, `pnpm build` dari `web/`, lalu buka `/design-system`.

## 7. Cara melihat

1. `cd web && pnpm dev`.
2. Buka `http://localhost:4321/design-system` (referensi hidup, 12 bagian: Prinsip, Warna, Tipografi, Bentuk & bayangan, Status, Keadaan data, Kartu, Alur & pilihan, Form & aksi, Tabel, Grafik, Shell). Halaman produk memakai komponen yang sama:

   | Rute | Isi | Tautan dalam yang berlaku |
   |---|---|---|
   | `/` | Ringkasan: KPI, keputusan dan Holding, tindak lanjut, agenda, grafik, perhatian, progres, sinkron dan backup | menaut ke semua rute di bawah |
   | `/actions` | Action Tracker | `?tampilan=aktif`, `follow-up-hari-ini`, `terlambat`, `menunggu-ari`, `menunggu-pic-lain`, `untuk-holding`, `selesai`, `arsip`; `?id=<a01..a24>` |
   | `/kalender` | Agenda, kalender mingguan, rangkaian rapat, pengingat | `?id=<m1..m5>` atau `?id=<seri>@<YYYY-MM-DD>`, `?minggu=` |
   | `/retrospective` | Retro mingguan: baseline, hasil, blocker, perubahan scope, tindak lanjut | `?minggu=<YYYY-MM-DD senin>`, `?id=<id komitmen>` |
   | `/laporan` | Laporan mingguan dan bulanan: draf, revisi, snapshot, ekspor | `?id=lap-2026-11-20`, `lap-2026-11-27`, `lap-2026-12-04`; `&revisi=<n>` |
   | `/dokumen` | Dokumen dan catatan, pratinjau PDF / spreadsheet | `?id=<d01..d14>`, `?tab=catatan` |
   | `/pengaturan` | Ikhtisar integrasi dan backup | |
   | `/pengaturan/integrasi` | Jira dan Pumble (hanya baca), kredensial, cakupan, pencocokan | `?id=<kunci tiket Jira atau id pesan Pumble>` |
   | `/pengaturan/backup` | Backup, riwayat, restore, workspace | |
   | `/design-system` | Referensi hidup ini | `#<bagian>` |
   | alamat lain | `404.html`: halaman tidak ditemukan dengan shell yang sama | |
3. Hex dan rasio kontras di bagian Warna dibaca dari `global.css` saat build (`?raw`), jadi tidak bisa berbeda dari token.
4. Verifikasi: `pnpm check` (Astro + `tsc`), `pnpm test` (`src/**/*.test.ts`), `pnpm build` (output statis `web/dist`).
5. Lebar yang dirancang: 1024, 1280, 1366, 1440. Tidak ada gulir horizontal halaman di lebar mana pun; tabel yang lebih lebar tergulir di dalam kartu. Tangkapan layar acuan ada di `docs/design-system/` (`ringkasan.png`, `design-system.png`).

## 8. Belum dicakup

- Mode gelap: tidak ada. `global.css` hanya punya `@custom-variant dark` dan primitif `ui/` memuat kelas `dark:`, tetapi tidak ada nilai token gelap dan tidak ada tombol tema.
- Mobile dan sidebar collapse: tidak dirancang. Sidebar tetap 232px; target 1024px ke atas.
- Kontras isian di bawah 3:1 terhadap `--card`: `--brand`, `--chart-1`, `--chart-3`, `--chart-5` (juga `--tone-warning-solid` 2,69:1 dan `--tone-success-solid` 2,80:1). Dipakai sebagai isian dan titik saja; nilainya selalu ikut ditulis sebagai teks, label sumbu, atau tabel tersembunyi grafik.
- Tautan "Design system" di sidebar selalu tampil; blok pengguna `Topbar` masih statis (inisial, nama, peran tertanam di `Topbar.tsx`).
- `DataTable` hanya mengaktifkan filter, facet, urut, dan pagination. Belum ada seleksi baris, visibilitas kolom, atau pagination sisi server.
- Toast sengaja tidak ada: hasil aksi memakai `Notice`, konfirmasi memakai `Dialog`.
- `DataTable` sendiri belum punya filter tanggal atau rentang, filter awal terkontrol, dan kolom khusus-filter; facet hanya multi-pilih. Action Tracker mengerjakannya di luar tabel: `filterTampilan` menyaring `data` dari `?tampilan=`, `FilterTanggal` dipasang lewat `toolbarActions`, dan `onReset` mengosongkan rentang tanggal bersama Reset filter. Bila area kedua butuh rentang tanggal, pindahkan `FilterTanggal` ke `src/components/data-table/`.
- Primitif `ui/` yang belum dipindah ke skala tipe (`text-sm`, `text-xs`) dan sisa kelas bawaan shadcn (`ring-destructive/*`, `outline-none`, `dark:`) dibiarkan agar mudah disinkronkan dengan `shadcn add`.
- Titik tone di `SignalList` dan `MetricList` tetap titik (sesuai referensi); statusnya dibawa oleh teks baris atau nilai, bukan ikon per tone.
- Grafik hanya terbaca lewat hover (tooltip) dan tabel `sr-only`; belum ada tabel terlihat atau pembeda penanda per seri selain warna.
- Nyata lewat server lokal (Tahap 1): Action Tracker (buat, edit, tandai selesai, buka kembali, arsip) dan angka serta daftar action di Ringkasan (KPI, keputusan, tindak lanjut, perhatian); kartu lain di Ringkasan, termasuk batang "Action selesai per minggu", tetap fixture. Datanya tersimpan di workspace dan bertahan setelah muat ulang dan mulai ulang. Id action berasal dari server; workspace contoh dari perintah `seed-demo` memakai `a01` sampai `a24`. Sumber Jira dan Pumble di Action Tracker tampil `belum-sinkron` sampai Tahap 2. Tidak ada muat ulang otomatis: `hariIni` dan `sekarang` tetap sejak halaman dimuat.
- Backup & Restore nyata lewat server lokal (Tahap 1): `/pengaturan/backup` (`BackupHalaman`), baris backup di kartu "Sinkronisasi & backup" di Ringkasan, dan kartu Backup di `/pengaturan` membaca `GET /api/meta` dan `GET /api/backup` (`useBackup`); tidak ada fixture backup. Folder tujuan lewat `PUT /api/backup/tujuan`, Backup sekarang lewat `POST /api/backup` (hasil `terverifikasi`, `tertunda`, atau `gagal` tampil sebagai `Notice` dan masuk Riwayat), restore lewat `POST /api/restore/validasi`, `POST /api/restore`, dan `POST /api/restore/aktifkan` (path paket dan direktori baru diketik; paket terverifikasi terbaru terisi otomatis; daftar saran dari riwayat). Validasi paket, checksum, dan penyaringan path dikerjakan server; UI hanya menampilkan `masalah` dan `fields`. Aktifkan (lewat dialog konfirmasi) hanya mencatat workspace untuk start berikutnya: server harus dihentikan dan dijalankan ulang (`./mulai.sh`) tanpa `--workspace` atau `KOLARIS_WORKSPACE`. Catatan itu dibaca dari `workspaceBerikutnya` di `GET /api/meta` (isi `aktif.txt` bila beda dari workspace yang berjalan), jadi `Notice` peringatan `WorkspaceBerikutnya` tetap tampil setelah muat ulang di halaman Backup, kartu Ringkasan, dan ikhtisar Pengaturan. Belum ada backup otomatis, pengingat, atau enkripsi paket (gunakan volume eksternal terenkripsi). Keadaan: memuat (kerangka), gagal (`GagalMuat`, tanpa data palsu), kosong ("Belum ada backup eksternal terverifikasi"; baris Ringkasan dan ikhtisar "Belum pernah").
- Disimulasikan sampai backend ada (semua mutasi hanya di state React; muat ulang mengembalikan fixture, dan tidak ada `localStorage`, IndexedDB, tulis ke API, atau service worker). Pengecualian: Action Tracker, Backup & Restore, serta angka action dan status backup di Ringkasan dan Pengaturan di atas. Satu-satunya baca API di halaman fixture: Kalender dan Dokumen membaca daftar action lewat `useDataAction` (`GET /api/actions`, baca saja) dan tidak lagi mengimpor `src/fixtures/actions.ts`. Selama memuat, bagian action berkata "Memuat daftar action…"; bila server tidak terjangkau, bagian itu menampilkan `GagalMuat` dengan Coba lagi dan sisa dialog tetap bekerja; relasi yang sudah ada tidak dibuang.
  - Aksi tulis di Laporan dan Integrasi.
  - Retrospective: state per pekan di `RetrospectiveApp` (`perubahanLokal`, `tindakLokal`, `blockerLokal`, `kontribusiLokal`, `kpiLokal`, di samping baseline dan draf). Perubahan scope (tambahan, pembatalan, jadwal ulang; alasan wajib, waktu konfirmasi `SEKARANG`), tindak lanjut (tambah, hasil percobaan, tutup dan buka kembali), waktu blocker yang dikonfirmasi tangan, kontribusi di luar Jira, dan KPI. Semua isian manual berlabel "Catatan manual". Transisi dan validasi ada di `src/lib/retro.ts`.
  - Kalender: state di `KalenderPage` (rangkaian, pengecualian, tautan per pertemuan yang dimulai dari `rujukanRapat`). Rangkaian baru, rapat sekali (satu pertemuan, pola `sekali`), edit atau batal satu pertemuan, serta tautan bahan persiapan, MoM, dan action. Rapat yang dibuat Ari dengan tanggal dan jam dihitung terkonfirmasi.
  - Dokumen: vault Markdown di memori (`useVault`) dan daftar dokumen di `DokumenPage`. Catatan baru atau hasil sunting (`tulisCatatan` di `src/lib/dokumen.ts` menolak isian yang akan dibaca `uraiCatatan` berbeda) dan metadata dokumen (`UbahMetadata`; id, path arsip, versi, dan checksum tidak berubah).
  - Sinkron Jira dan Pumble, uji koneksi, dan penyimpanan token ke Keychain: hasilnya dari `src/fixtures/integrations.ts` dan `src/fixtures/sync.ts`; keputusan di `src/lib/integrasi.ts`. Token tidak pernah dirender. Jira dan Pumble tetap hanya baca.
  - Vault dokumen: berkas contoh di `public/contoh/` (dibangkitkan `web/scripts/buat-contoh-dokumen.mjs`) menggantikan folder vault; "Segarkan" memindai vault di memori yang dimulai dari `src/fixtures/documents.ts` (`berkasVaultDiDisk`), bukan folder nyata; catatan yang ditulis dari aplikasi masuk ke vault itu dan hilang saat dimuat ulang. Impor berkas hanya membuat pratinjau lokal lewat `URL.createObjectURL`.
  - Ekspor: berkas ICS kalender benar-benar diunduh (`src/lib/ics.ts`); ekspor PPTX dan XLSX laporan hanya menampilkan `Notice` dengan nama berkas. Impor ICS ke Apple Calendar ("Lulus jika" PRD F04) belum dicoba; berkasnya hanya dijaga tes struktur (VTIMEZONE, TZID, RRULE, EXDATE, RECURRENCE-ID, VALARM, CRLF, UID stabil). Rapat sekali ditulis sebagai satu VEVENT tanpa RRULE, dengan TZID dan VALARM; yang dibatalkan tidak ditulis.
  - Pengingat rapat berbunyi hanya selama halaman Kalender terbuka (`PengingatBunyi`: `Notice` `role="status"` dengan nama rapat dan jam WIB, tombol Buka rapat dan Tutup, tidak memindah fokus; satu kali per pertemuan; tumpukan `fixed` di pojok kanan bawah viewport agar tidak menggeser isi halaman dan tidak menutupi tombol di atas). Tidak ada pengingat di halaman lain dan belum ada notifikasi sistem; penandanya `// ponytail:` di `KalenderPage` (pindah ke shell begitu backend menyajikan kalender).
  - Waktu tetap `SEKARANG` (2 Des 2026 09.32 WIB) di semua halaman fixture, kecuali jam halaman Kalender: `SEKARANG` ditambah waktu sejak halaman dimuat, diperiksa tiap 20 detik dan saat tab terlihat lagi. Jam itu dipakai untuk pengingat, daftar pengingat, waktu konfirmasi rapat baru, dan stempel ekspor ICS; tidak disimpan dan kembali ke `SEKARANG` saat dimuat ulang. Tidak berlaku untuk Action Tracker dan angka action di Ringkasan, yang memakai waktu server.
- `SelectValue` Radix tampil kosong pada HTML hasil build sampai island dihidrasi, karena Radix tidak merender label opsi terpilih di server. Tidak diperbaiki di primitif agar mudah disinkronkan dengan `shadcn add`.
- Saat listbox `Select` terbuka, axe melaporkan `aria-hidden-focus`, `page-has-heading-one`, dan `region`. Radix Select memanggil `hideOthers` pada seluruh halaman di luar listbox (`aria-hidden`, tanpa pengecualian modal seperti `Dialog`), sementara pemicu `Select` tetap fokusable di bawah ancestor yang disembunyikan; fokus sendiri terkunci di listbox, jadi dampaknya pada pengguna kecil. Berlaku di semua halaman yang memakai `Select` (termasuk "Baris per halaman" di `DataTable`). Pengecualian ini diterima dan tidak diperbaiki di primitif (portal ke dalam `main` hanya menghilangkan `region`, dua yang lain tetap), agar `select.tsx` mudah disinkronkan dengan `shadcn add`. `check-page.mjs` memeriksa halaman dengan listbox tertutup; audit dengan listbox terbuka harus mengecualikan ketiga aturan itu.
- Parameter filter yang tidak dikenal (`?minggu=zzz`, `?tampilan=zzz`, `?tab=zzz`) jatuh ke tampilan bawaan tanpa pemberitahuan; id entitas yang tidak dikenal menampilkan `Notice`.
- `Label` tidak punya `cursor-pointer` otomatis: kursor tangan hanya di primitif kontrol (`button`, `checkbox`, `tabs`, `select`, tombol berkas `Input`) dan `RadioCard`.
