import type {
  ChannelPumble,
  DataRemote,
  IdentitasEksternal,
  PesanPumble,
  ProyekJira,
  StateIntegrasi,
  TiketJira,
} from "../lib/integrasi.ts"
import type { ActionStatus } from "../lib/status.ts"
import { actions } from "./actions.ts"
import { projects } from "./projects.ts"
import { actorNames } from "./people.ts"
import { sumberSinkron } from "./sync.ts"

export const kodeProyek: readonly string[] = projects.map((p) => p.kode)

export const situsJira = "contoh-tim.atlassian.net"
export const emailJira = "ari@contoh-tim.example"

export const proyekJira: readonly ProyekJira[] = [
  { id: "atlas", kode: "ATL", nama: "Portal Mitra Atlas", jumlahTiket: 74 },
  { id: "lentera", kode: "LNT", nama: "Aplikasi Kasir Lentera", jumlahTiket: 56 },
  { id: "senja", kode: "SNJ", nama: "Migrasi Gudang Senja", jumlahTiket: 47 },
  { id: "bentala", kode: "BNT", nama: "Dasbor Analitik Bentala", jumlahTiket: 35 },
  { id: "ops", kode: "OPS", nama: "Operasional Internal", jumlahTiket: 18 },
  { id: "rnd", kode: "RND", nama: "Riset Awal", jumlahTiket: 9 },
]

export const channelPumble: readonly ChannelPumble[] = [
  { id: "c-st-atlas", nama: "standup-atlas", privat: false, balasanTersedia: true },
  { id: "c-st-lentera", nama: "standup-lentera", privat: false, balasanTersedia: true },
  { id: "c-st-bentala", nama: "standup-bentala", privat: false, balasanTersedia: true },
  { id: "c-st-senja", nama: "standup-senja", privat: true, balasanTersedia: false },
  { id: "c-st-platform", nama: "standup-platform", privat: true, balasanTersedia: false },
  { id: "c-umum", nama: "umum", privat: false, balasanTersedia: true },
  { id: "c-pengumuman", nama: "pengumuman", privat: false, balasanTersedia: true },
  { id: "c-diskusi-teknis", nama: "diskusi-teknis", privat: false, balasanTersedia: true },
]

const channelStandup = [
  "c-st-atlas",
  "c-st-lentera",
  "c-st-bentala",
  "c-st-senja",
  "c-st-platform",
]

const statusJira: Record<ActionStatus, { status: string; kategori: TiketJira["kategori"] }> = {
  terbuka: { status: "To Do", kategori: "to-do" },
  berjalan: { status: "In Progress", kategori: "in-progress" },
  menunggu: { status: "Waiting", kategori: "in-progress" },
  blocked: { status: "Blocked", kategori: "in-progress" },
  selesai: { status: "Done", kategori: "done" },
}

const diperbaruiPada: Record<string, string> = {
  "ATL-118": "2026-12-01T09:12:00Z",
  "ATL-121": "2026-12-02T01:40:00Z",
  "ATL-124": "2026-11-30T03:05:00Z",
  "ATL-109": "2026-12-01T08:20:00Z",
  "ATL-102": "2026-11-27T08:50:00Z",
  "ATL-127": "2026-11-30T07:35:00Z",
  "LNT-204": "2026-12-02T01:05:00Z",
  "LNT-211": "2026-11-30T04:10:00Z",
  "LNT-198": "2026-12-01T10:00:00Z",
  "LNT-215": "2026-12-02T00:50:00Z",
  "LNT-190": "2026-11-30T09:45:00Z",
  "LNT-186": "2026-11-26T10:15:00Z",
  "SNJ-302": "2026-12-02T01:20:00Z",
  "SNJ-305": "2026-12-01T06:30:00Z",
  "SNJ-298": "2026-12-01T03:15:00Z",
  "SNJ-310": "2026-11-30T05:55:00Z",
  "SNJ-290": "2026-11-27T09:00:00Z",
  "SNJ-312": "2026-12-01T09:40:00Z",
  "BNT-401": "2026-12-02T00:35:00Z",
  "BNT-405": "2026-12-01T02:25:00Z",
  "BNT-398": "2026-12-02T01:15:00Z",
  "BNT-409": "2026-11-30T06:20:00Z",
  "BNT-392": "2026-11-27T08:10:00Z",
  "BNT-412": "2026-12-01T07:45:00Z",
}

const assigneeKhusus: Record<string, string | null> = {
  "SNJ-312": "Tim Gudang (akun bersama)",
  "LNT-211": null,
}

export const tiketAwal: readonly TiketJira[] = actions.map((a, i) => ({
  id: String(20001 + i),
  key: a.key,
  judul: a.judul,
  projectId: a.projectId,
  assignee: a.key in assigneeKhusus ? (assigneeKhusus[a.key] ?? null) : actorNames[a.picId],
  ...statusJira[a.status],
  diperbaruiPada: diperbaruiPada[a.key]!,
  jatuhTempo: a.deadline,
}))

const tiket = (key: string) => tiketAwal.find((t) => t.key === key)!

const tiketBaru: TiketJira = {
  id: "20025",
  key: "ATL-129",
  judul: "Tambah filter wilayah pada daftar mitra",
  projectId: "atlas",
  assignee: actorNames.nirmala,
  status: "To Do",
  kategori: "to-do",
  diperbaruiPada: "2026-12-02T02:31:00Z",
  jatuhTempo: "2026-12-16",
}

const tiketBerubah: TiketJira = {
  ...tiket("ATL-121"),
  status: "In Review",
  diperbaruiPada: "2026-12-02T02:31:30Z",
}

export const kirimanJira: readonly TiketJira[] = [
  tiketBerubah,
  tiket("LNT-204"),
  tiket("LNT-215"),
  tiket("SNJ-302"),
  tiket("BNT-401"),
  tiket("BNT-398"),
  tiketBaru,
]

const pesan = (
  id: string,
  channelId: string,
  pengirim: string,
  waktu: string,
  teks: string,
  threadDari: string | null = null,
): PesanPumble => ({
  id,
  channelId,
  pengirim,
  waktu,
  teks,
  threadDari,
  rujukan: `pumble:${channelId.replace("c-", "")}/${id}`,
})

export const pesanAwal: readonly PesanPumble[] = [
  pesan("pm-0997", "c-st-atlas", actorNames.sekar, "2026-12-01T01:55:00Z", "Hari ini: finalisasi kontrak API pembayaran (ATL-118), sambil menunggu masukan mitra."),
  pesan("pm-0998", "c-st-lentera", actorNames.bagas, "2026-12-01T02:00:00Z", "Mulai migrasi pembayaran QRIS (LNT-204) ke penyedia baru."),
  pesan("pm-1001", "c-st-atlas", actorNames.sekar, "2026-12-02T00:52:00Z", "Kemarin: review draf kontrak API pembayaran (ATL-118). Hari ini: menunggu keputusan Ari soal skema bagi hasil. Kendala: belum ada."),
  pesan("pm-1002", "c-st-atlas", actorNames.bagas, "2026-12-02T00:55:00Z", "Hari ini lanjut uji beban portal pendaftaran mitra (ATL-121). Target selesai Selasa depan."),
  pesan("pm-1003", "c-st-atlas", actorNames.sekar, "2026-12-02T01:02:00Z", "Oke. Kabari kalau hasil uji beban butuh tambahan kapasitas.", "pm-1002"),
  pesan("pm-1004", "c-st-atlas", actorNames.taufik, "2026-12-02T00:58:00Z", "ATL-109 masih blocked, vendor katalog belum membalas. Butuh eskalasi dari Ari?"),
  pesan("pm-1005", "c-st-atlas", actorNames.sekar, "2026-12-02T01:05:00Z", "Saya bantu follow-up ke vendor sore ini.", "pm-1004"),
  pesan("pm-1006", "c-st-lentera", actorNames.bagas, "2026-12-02T00:50:00Z", "LNT-204: integrasi sandbox QRIS lulus, lanjut uji transaksi gagal."),
  pesan("pm-1007", "c-st-lentera", actorNames.laksmi, "2026-12-02T00:54:00Z", "Audit selisih kas gerai percontohan (LNT-198) menunggu keputusan toleransi dari Ari."),
  pesan("pm-1008", "c-st-lentera", actorNames.sekar, "2026-12-02T00:57:00Z", "LNT-186 sudah rilis Jumat lalu, belum ada isu baru."),
  pesan("pm-1009", "c-st-lentera", actorNames.nirmala, "2026-12-02T01:00:00Z", "Pelatihan kasir gerai baru: materi siap, jadwal sesi menunggu konfirmasi gerai."),
  pesan("pm-1010", "c-st-bentala", actorNames.nirmala, "2026-12-02T00:53:00Z", "Draf kedua metrik utama dasbor mitra (BNT-401) sudah dibagikan ke tim komersial."),
  pesan("pm-1011", "c-st-bentala", actorNames.taufik, "2026-12-02T00:59:00Z", "Sumber data penjualan harian belum terhubung, saya cek akses database dulu."),
  pesan("pm-1012", "c-st-senja", actorNames.taufik, "2026-12-02T00:48:00Z", "Pemetaan struktur data gudang lama (SNJ-302) sudah 60%."),
  pesan("pm-1013", "c-st-senja", actorNames.bagas, "2026-12-02T00:51:00Z", "Hak akses gudang cabang masih menunggu pemilik persetujuan, terkait SNJ-312."),
  pesan("pm-1014", "c-st-platform", actorNames.laksmi, "2026-12-02T01:03:00Z", "Regresi minggu ini selesai, temuan dicatat di ATL-999."),
  pesan("pm-1015", "c-st-platform", actorNames.taufik, "2026-12-02T01:06:00Z", "Tidak ada kendala. Fokus merapikan skrip backup."),
]

const pesanById = (id: string) => pesanAwal.find((p) => p.id === id)!

export const kirimanPumble: readonly PesanPumble[] = [
  { ...pesanById("pm-1004"), teks: "ATL-109 masih blocked, vendor katalog belum membalas sejak Senin. Butuh eskalasi dari Ari?" },
  pesanById("pm-1005"),
  pesanById("pm-1006"),
  pesanById("pm-1007"),
  pesanById("pm-1009"),
  pesan("pm-1016", "c-st-lentera", actorNames.sekar, "2026-12-02T02:30:00Z", "Rapat dengan vendor QRIS dijadwalkan Kamis, terkait LNT-204."),
  pesan("pm-1017", "c-st-senja", actorNames.taufik, "2026-12-02T02:18:00Z", "Saya cek daftar approver gudang cabang.", "pm-1013"),
  pesan("pm-1018", "c-st-platform", actorNames.taufik, "2026-12-02T02:22:00Z", "Nanti saya bantu telusuri temuannya.", "pm-1014"),
]

export const identitasAwal: readonly IdentitasEksternal[] = [
  { id: "id-jira-sekar", sumber: "jira", nama: "Sekar Wulandari", handle: "sekar.wulandari", picId: "sekar", status: "terkonfirmasi", alasan: null },
  { id: "id-jira-bagas", sumber: "jira", nama: "Bagas Pramudya", handle: "bagas.pramudya", picId: "bagas", status: "terkonfirmasi", alasan: null },
  { id: "id-jira-nirmala", sumber: "jira", nama: "Nirmala Kusumo", handle: "nirmala.kusumo", picId: "nirmala", status: "terkonfirmasi", alasan: null },
  { id: "id-jira-gudang", sumber: "jira", nama: "Tim Gudang (akun bersama)", handle: "tim-gudang", picId: null, status: "menunggu", alasan: "Akun bersama dipakai lebih dari satu orang di proyek Gudang Senja; Bagas atau Taufik." },
  { id: "id-pumble-sekar", sumber: "pumble", nama: "Sekar Wulandari", handle: "@sekar.w", picId: "sekar", status: "terkonfirmasi", alasan: null },
  { id: "id-pumble-bagas", sumber: "pumble", nama: "Bagas Pramudya", handle: "@bagas", picId: "bagas", status: "terkonfirmasi", alasan: null },
  { id: "id-pumble-taufik", sumber: "pumble", nama: "Taufik Harahap", handle: "@taufik", picId: "taufik", status: "terkonfirmasi", alasan: null },
  { id: "id-pumble-laksmi", sumber: "pumble", nama: "Laksmi A.", handle: "@laksmi.qa", picId: "laksmi", status: "menunggu", alasan: "Nama cocok dengan Laksmi Anindita, tetapi tidak ada email atau ID yang memastikannya." },
  { id: "id-pumble-nirmala", sumber: "pumble", nama: "Nirmala K.", handle: "@nirmala", picId: "nirmala", status: "terkonfirmasi", alasan: null },
]

const sinkronJira = sumberSinkron.find((s) => s.id === "jira")!
const sinkronPumble = sumberSinkron.find((s) => s.id === "pumble")!

export const remoteIntegrasi: DataRemote = {
  versiMinimal: { jira: 1, pumble: 2 },
  proyek: proyekJira,
  channel: channelPumble,
  idTiketAwal: tiketAwal.map((t) => t.id),
  kirimanJira,
  kirimanPumble,
}

export const stateIntegrasiAwal: StateIntegrasi = {
  sync: {
    jira: {
      status: "success",
      berhasilPada: sinkronJira.berhasilPada,
      percobaanPada: sinkronJira.berhasilPada,
      cakupan: { jenis: "jira", proyekDiambil: 4, proyekTerpilih: 4, tiket: 212 },
      galat: null,
    },
    pumble: {
      status: "partial",
      berhasilPada: sinkronPumble.berhasilPada,
      percobaanPada: sinkronPumble.berhasilPada,
      cakupan: { jenis: "pumble", channelLengkap: 3, channelTerpilih: 5 },
      galat: null,
    },
  },
  kredensial: {
    jira: { status: "tersimpan", versi: 1, tersimpanPada: "2026-11-16T03:20:00Z" },
    pumble: { status: "tersimpan", versi: 1, tersimpanPada: "2026-11-02T03:00:00Z" },
  },
  cakupan: {
    jira: { dipilih: ["atlas", "lentera", "senja", "bentala"], sejak: "2026-09-02" },
    pumble: { dipilih: channelStandup, sejak: "2026-11-02" },
  },
  tiket: [...tiketAwal],
  pesan: [...pesanAwal],
  tautanManual: { "pm-1003": "ATL-121" },
}
