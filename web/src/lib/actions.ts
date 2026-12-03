import type {
  ActionItem as ActionTetap,
  RiwayatAction,
  RiwayatJenis,
  SumberAction,
  SumberJenis,
} from "../fixtures/actions.ts"
import { GalatApi } from "./api.ts"
import { formatHariTanggal, formatTanggal, type DateInput } from "./format.ts"
import type { ActionStatus } from "./status.ts"
import {
  parseTanggalInput,
  seninPekan,
  tambahHari,
  tanggalDariKunci,
  type KunciTanggal,
} from "./tanggal.ts"

export type { RiwayatAction, RiwayatJenis, SumberAction, SumberJenis }

export interface ActionItem
  extends Omit<ActionTetap, "projectId" | "picId" | "nextActorId"> {
  projectId: string
  picId: string
  nextActorId: string
}

export interface Orang {
  id: string
  nama: string
  peran: string
}

export interface Proyek {
  id: string
  nama: string
  singkat: string
  kode: string
}

export interface DaftarPilihan {
  orang: readonly { id: string }[]
  proyek: readonly { id: string }[]
}

export const namaAktor = (orang: readonly Orang[], id: string) =>
  id === "ari" ? "Ari" : (orang.find((entri) => entri.id === id)?.nama ?? id)

export const namaProyek = (
  proyek: readonly Proyek[],
  id: string,
  bentuk: "nama" | "singkat" = "singkat",
) => proyek.find((entri) => entri.id === id)?.[bentuk] ?? id

export const TAMPILAN = [
  "aktif",
  "follow-up-hari-ini",
  "terlambat",
  "menunggu-ari",
  "menunggu-pic-lain",
  "untuk-holding",
  "selesai",
  "arsip",
] as const

export type Tampilan = (typeof TAMPILAN)[number]

export function isTampilan(nilai: string | null): nilai is Tampilan {
  return TAMPILAN.some((tampilan) => tampilan === nilai)
}

export const tampilanMeta: Record<
  Tampilan,
  { label: string; kosongJudul: string; kosongUraian: string }
> = {
  aktif: {
    label: "Aktif",
    kosongJudul: "Belum ada action aktif",
    kosongUraian:
      "Catat action baru agar PIC, follow-up, dan keputusannya tidak terlewat.",
  },
  "follow-up-hari-ini": {
    label: "Follow-up hari ini",
    kosongJudul: "Tidak ada follow-up hari ini",
    kosongUraian: "Tidak ada action aktif yang tanggal follow-up-nya hari ini.",
  },
  terlambat: {
    label: "Terlambat",
    kosongJudul: "Tidak ada action terlambat",
    kosongUraian: "Semua action aktif belum melewati tanggal follow-up.",
  },
  "menunggu-ari": {
    label: "Menunggu keputusan Ari",
    kosongJudul: "Tidak ada keputusan yang menunggu Ari",
    kosongUraian:
      "Tidak ada action aktif dengan Ari sebagai pihak yang bertindak berikutnya.",
  },
  "menunggu-pic-lain": {
    label: "Menunggu PIC lain",
    kosongJudul: "Tidak ada action yang menunggu PIC lain",
    kosongUraian:
      "Tidak ada action berstatus Menunggu yang bergantung pada orang selain PIC dan Ari.",
  },
  "untuk-holding": {
    label: "Untuk Holding",
    kosongJudul: "Belum ada item untuk Holding",
    kosongUraian:
      "Tandai action dengan penanda Holding agar masuk bahan rapat Holding.",
  },
  selesai: {
    label: "Selesai",
    kosongJudul: "Belum ada action selesai",
    kosongUraian:
      "Action yang ditandai selesai tampil di sini bersama hasil dan waktunya.",
  },
  arsip: {
    label: "Arsip",
    kosongJudul: "Arsip kosong",
    kosongUraian:
      "Action yang diarsipkan tampil di sini dan bisa dibuka kembali.",
  },
}

export const sumberJenisLabel: Record<SumberJenis, string> = {
  tiket: "Tiket",
  standup: "Standup",
  meeting: "Meeting",
  dokumen: "Dokumen",
}

export const riwayatLabel: Record<RiwayatJenis, string> = {
  dibuat: "Dibuat",
  diubah: "Diubah",
  selesai: "Selesai",
  "dibuka-kembali": "Dibuka kembali",
  diarsipkan: "Diarsipkan",
}

export const isAktif = (item: ActionItem) =>
  item.diarsipkan !== true && item.status !== "selesai"

export const isTerlambat = (item: ActionItem, today: KunciTanggal) =>
  isAktif(item) && item.followUp < today

const predikatTampilan: Record<
  Tampilan,
  (item: ActionItem, today: KunciTanggal) => boolean
> = {
  aktif: isAktif,
  "follow-up-hari-ini": (item, today) =>
    isAktif(item) && item.followUp === today,
  terlambat: isTerlambat,
  "menunggu-ari": (item) => isAktif(item) && item.nextActorId === "ari",
  "menunggu-pic-lain": (item) =>
    isAktif(item) &&
    item.status === "menunggu" &&
    item.nextActorId !== "ari" &&
    item.nextActorId !== item.picId,
  "untuk-holding": (item) => isAktif(item) && item.holding,
  selesai: (item) => item.diarsipkan !== true && item.status === "selesai",
  arsip: (item) => item.diarsipkan === true,
}

export const tampilanItem = (item: ActionItem): Tampilan =>
  item.diarsipkan === true
    ? "arsip"
    : item.status === "selesai"
      ? "selesai"
      : "aktif"

export function filterTampilan<T extends ActionItem>(
  items: readonly T[],
  tampilan: Tampilan,
  today: KunciTanggal,
): T[] {
  return items.filter((item) => predikatTampilan[tampilan](item, today))
}

export function hitungTampilan(
  items: readonly ActionItem[],
  today: KunciTanggal,
): Record<Tampilan, number> {
  return Object.fromEntries(
    TAMPILAN.map((tampilan) => [
      tampilan,
      filterTampilan(items, tampilan, today).length,
    ]),
  ) as Record<Tampilan, number>
}

export interface RentangTanggal {
  dari: KunciTanggal | null
  sampai: KunciTanggal | null
}

export const rentangHariIni = (today: KunciTanggal): RentangTanggal => ({
  dari: today,
  sampai: today,
})

export function rentangMingguIni(today: KunciTanggal): RentangTanggal {
  const senin = seninPekan(today)
  return { dari: senin, sampai: tambahHari(senin, 6) }
}

export const rentangTerbalik = ({ dari, sampai }: RentangTanggal) =>
  dari !== null && sampai !== null && dari > sampai

export function filterRentangFollowUp<T extends ActionItem>(
  items: readonly T[],
  { dari, sampai }: RentangTanggal,
): T[] {
  return items.filter(
    (item) =>
      (dari === null || item.followUp >= dari) &&
      (sampai === null || item.followUp <= sampai),
  )
}

export const ringkasSumber = (daftar: readonly SumberAction[]) =>
  daftar.length === 0
    ? "Dicatat manual"
    : daftar
        .map((sumber) =>
          sumber.jenis === "tiket" ? `Jira ${sumber.label}` : sumber.label,
        )
        .join(", ")

export const teksSumber = (item: ActionItem) =>
  item.daftarSumber && item.daftarSumber.length > 0
    ? ringkasSumber(item.daftarSumber)
    : item.sumber

export const kunciTiket = (item: ActionItem) => [
  item.key,
  ...(item.daftarSumber ?? [])
    .filter((sumber) => sumber.jenis === "tiket" && sumber.label !== item.key)
    .map((sumber) => sumber.label),
]

export const teksCari = (item: ActionItem) =>
  `${item.judul} ${kunciTiket(item).join(" ")}`

export function hrefSumber(sumber: SumberAction): string | null {
  if (!sumber.ref) return null
  if (sumber.jenis === "dokumen") return `/dokumen?id=${sumber.ref}`
  if (sumber.jenis === "meeting") return "/kalender"
  return null
}

export interface DraftAction {
  judul: string
  projectId: string
  picId: string
  nextActorId: string
  status: ActionStatus
  followUp: string
  deadline: string
  pertanyaan: string
  holding: boolean
  daftarSumber: SumberAction[]
}

export type FieldDraft =
  | "judul"
  | "projectId"
  | "picId"
  | "nextActorId"
  | "status"
  | "followUp"
  | "deadline"

export const URUTAN_FIELD: readonly FieldDraft[] = [
  "judul",
  "projectId",
  "picId",
  "nextActorId",
  "status",
  "followUp",
  "deadline",
]

export type GalatDraft = Partial<Record<FieldDraft, string>>

export interface HasilValidasi {
  galat: GalatDraft
  galatSumber: Record<number, string>
  peringatan: string[]
}

export const adaGalat = ({
  galat,
  galatSumber,
}: Pick<HasilValidasi, "galat" | "galatSumber">) =>
  Object.keys(galat).length > 0 || Object.keys(galatSumber).length > 0

export type GagalAksi = {
  ok: false
  pesan: string
  galat?: GalatDraft
  galatSumber?: Record<number, string>
}

export type HasilAksi =
  | { ok: true; item: ActionItem; peringatan: string[] }
  | GagalAksi

const STATUS_FORM: readonly ActionStatus[] = [
  "terbuka",
  "berjalan",
  "menunggu",
  "blocked",
]
const POLA_TIKET = /^[A-Z][A-Z0-9]*-\d+$/
const PESAN_PERIKSA = "Periksa isian yang ditandai."

export const draftKosong = (today: KunciTanggal): DraftAction => ({
  judul: "",
  projectId: "",
  picId: "",
  nextActorId: "",
  status: "terbuka",
  followUp: today,
  deadline: "",
  pertanyaan: "",
  holding: false,
  daftarSumber: [],
})

export const draftDari = (item: ActionItem): DraftAction => ({
  judul: item.judul,
  projectId: item.projectId,
  picId: item.picId,
  nextActorId: item.nextActorId,
  status: item.status,
  followUp: item.followUp,
  deadline: item.deadline,
  pertanyaan: item.pertanyaan ?? "",
  holding: item.holding,
  daftarSumber: (item.daftarSumber ?? []).map((sumber) => ({ ...sumber })),
})

const normalisasiSumber = (daftar: readonly SumberAction[]): SumberAction[] =>
  daftar.map((sumber) => {
    const label = sumber.label.trim()
    const baku = sumber.jenis === "tiket" ? label.toUpperCase() : label
    return sumber.ref
      ? { jenis: sumber.jenis, label: baku, ref: sumber.ref }
      : { jenis: sumber.jenis, label: baku }
  })

const sumberSama = (a: SumberAction, b: SumberAction) =>
  a.jenis === b.jenis && a.label === b.label && a.ref === b.ref

const lepasRujukanBerubah = (
  baru: readonly SumberAction[],
  lama: readonly SumberAction[],
): SumberAction[] =>
  baru.map((sumber) =>
    sumber.ref && !lama.some((entri) => sumberSama(entri, sumber))
      ? { jenis: sumber.jenis, label: sumber.label }
      : sumber,
  )

const kunciLokal = (id: string) => `ACT-${id.slice(1).padStart(3, "0")}`

function kunciSetelahEdit(
  item: ActionItem,
  daftarSumber: readonly SumberAction[],
): string {
  const tiket = daftarSumber
    .filter((sumber) => sumber.jenis === "tiket")
    .map((sumber) => sumber.label)
  const kunciDariTiket = (item.daftarSumber ?? []).some(
    (sumber) => sumber.jenis === "tiket" && sumber.label === item.key,
  )
  if (!kunciDariTiket || tiket.includes(item.key)) return item.key
  return tiket[0] ?? kunciLokal(item.id)
}

export function namaSingkat(nama: string): string {
  const [depan, ...sisa] = nama.trim().split(/\s+/)
  const belakang = sisa.at(-1)
  return belakang ? `${depan} ${belakang.charAt(0)}.` : nama
}

export const labelTanggal = (kunci: KunciTanggal) =>
  formatTanggal(tanggalDariKunci(kunci))

export const labelHariTanggal = (kunci: KunciTanggal) =>
  formatHariTanggal(tanggalDariKunci(kunci))

export function validasiDraft(
  draft: DraftAction,
  konteks: {
    today: KunciTanggal
    statusAwal?: ActionStatus
    pilihan: DaftarPilihan
  },
): HasilValidasi {
  const { orang, proyek } = konteks.pilihan
  const galat: GalatDraft = {}
  const galatSumber: Record<number, string> = {}
  const peringatan: string[] = []

  if (draft.judul.trim() === "") galat.judul = "Judul wajib diisi."
  if (!proyek.some((entri) => entri.id === draft.projectId)) {
    galat.projectId = "Pilih satu proyek."
  }
  if (!orang.some((entri) => entri.id === draft.picId)) {
    galat.picId = "Pilih satu PIC."
  }
  if (
    draft.nextActorId !== "ari" &&
    !orang.some((entri) => entri.id === draft.nextActorId)
  ) {
    galat.nextActorId = "Pilih pihak yang bertindak berikutnya."
  }
  const statusBoleh =
    STATUS_FORM.includes(draft.status) ||
    (draft.status === "selesai" && konteks.statusAwal === "selesai")
  if (!statusBoleh) {
    galat.status =
      draft.status === "selesai"
        ? "Gunakan Tandai selesai agar hasil dan waktunya tersimpan."
        : "Pilih status."
  }

  const followUp = parseTanggalInput(draft.followUp)
  const deadline = parseTanggalInput(draft.deadline)
  if (followUp === null) {
    galat.followUp =
      draft.followUp === ""
        ? "Tanggal follow-up wajib diisi."
        : "Tanggal follow-up tidak valid."
  }
  if (deadline === null) {
    galat.deadline =
      draft.deadline === ""
        ? "Deadline hasil wajib diisi."
        : "Deadline hasil tidak valid."
  }

  draft.daftarSumber.forEach((sumber, indeks) => {
    const label = sumber.label.trim()
    if (label === "") {
      galatSumber[indeks] = "Isi rujukan sumber atau hapus barisnya."
    } else if (
      sumber.jenis === "tiket" &&
      !POLA_TIKET.test(label.toUpperCase())
    ) {
      galatSumber[indeks] = "Kunci tiket berformat seperti ATL-118."
    }
  })

  if (followUp !== null && deadline !== null && followUp > deadline) {
    peringatan.push(
      `Follow-up (${labelTanggal(followUp)}) jatuh setelah deadline (${labelTanggal(deadline)}). Action tetap bisa disimpan; pastikan memang disengaja.`,
    )
  }
  if (
    followUp !== null &&
    followUp < konteks.today &&
    draft.status !== "selesai"
  ) {
    peringatan.push(
      `Tanggal follow-up ${labelTanggal(followUp)} sudah lewat, jadi action langsung tampil Terlambat.`,
    )
  }

  return { galat, galatSumber, peringatan }
}

const iso = (nilai: DateInput) => new Date(nilai).toISOString()

const peristiwa = (
  jenis: RiwayatJenis,
  now: DateInput,
  catatan: string | null,
): RiwayatAction => ({ jenis, pada: iso(now), catatan })

const denganRiwayat = (
  item: ActionItem,
  baru: RiwayatAction,
): readonly RiwayatAction[] => [...(item.riwayat ?? []), baru]

export function idBerikut(daftar: readonly ActionItem[]): string {
  const nomor = daftar.reduce((tertinggi, item) => {
    const cocok = /^a(\d+)$/.exec(item.id)
    return cocok ? Math.max(tertinggi, Number(cocok[1])) : tertinggi
  }, 0)
  return `a${String(nomor + 1).padStart(2, "0")}`
}

export function buatAction(
  draft: DraftAction,
  daftar: readonly ActionItem[],
  now: DateInput,
  today: KunciTanggal,
  pilihan: DaftarPilihan,
): HasilAksi {
  const validasi = validasiDraft(draft, { today, pilihan })
  if (adaGalat(validasi)) {
    return {
      ok: false,
      pesan: PESAN_PERIKSA,
      galat: validasi.galat,
      galatSumber: validasi.galatSumber,
    }
  }

  const id = idBerikut(daftar)
  const daftarSumber = normalisasiSumber(draft.daftarSumber)
  const tiketPertama = daftarSumber.find((sumber) => sumber.jenis === "tiket")
  const pertanyaan = draft.pertanyaan.trim()

  return {
    ok: true,
    peringatan: validasi.peringatan,
    item: {
      id,
      key: tiketPertama?.label ?? kunciLokal(id),
      judul: draft.judul.trim(),
      projectId: draft.projectId,
      picId: draft.picId,
      nextActorId: draft.nextActorId,
      status: draft.status,
      followUp: draft.followUp,
      deadline: draft.deadline,
      holding: draft.holding,
      pertanyaan: pertanyaan === "" ? null : pertanyaan,
      sumber: ringkasSumber(daftarSumber),
      selesaiPada: null,
      hasil: null,
      diarsipkan: false,
      daftarSumber,
      riwayat: [peristiwa("dibuat", now, null)],
    },
  }
}

const namaFieldDiubah: readonly [
  string,
  (a: ActionItem, b: ActionItem) => boolean,
][] = [
  ["judul", (a, b) => a.judul !== b.judul],
  ["proyek", (a, b) => a.projectId !== b.projectId],
  ["PIC", (a, b) => a.picId !== b.picId],
  ["pihak berikutnya", (a, b) => a.nextActorId !== b.nextActorId],
  ["status", (a, b) => a.status !== b.status],
  ["follow-up", (a, b) => a.followUp !== b.followUp],
  ["deadline", (a, b) => a.deadline !== b.deadline],
  ["pertanyaan", (a, b) => a.pertanyaan !== b.pertanyaan],
  ["penanda Holding", (a, b) => a.holding !== b.holding],
  [
    "sumber",
    (a, b) =>
      JSON.stringify(a.daftarSumber ?? []) !==
      JSON.stringify(b.daftarSumber ?? []),
  ],
]

export function simpanEdit(
  item: ActionItem,
  draft: DraftAction,
  now: DateInput,
  today: KunciTanggal,
  pilihan: DaftarPilihan,
): HasilAksi {
  if (item.diarsipkan === true) {
    return {
      ok: false,
      pesan: "Action di arsip tidak bisa diedit. Buka kembali dulu.",
    }
  }
  const validasi = validasiDraft(draft, {
    today,
    statusAwal: item.status,
    pilihan,
  })
  if (adaGalat(validasi)) {
    return {
      ok: false,
      pesan: PESAN_PERIKSA,
      galat: validasi.galat,
      galatSumber: validasi.galatSumber,
    }
  }

  const daftarSumber = lepasRujukanBerubah(
    normalisasiSumber(draft.daftarSumber),
    item.daftarSumber ?? [],
  )
  const pertanyaan = draft.pertanyaan.trim()
  const kandidat: ActionItem = {
    ...item,
    key: kunciSetelahEdit(item, daftarSumber),
    judul: draft.judul.trim(),
    projectId: draft.projectId,
    picId: draft.picId,
    nextActorId: draft.nextActorId,
    status: draft.status,
    followUp: draft.followUp,
    deadline: draft.deadline,
    holding: draft.holding,
    pertanyaan: pertanyaan === "" ? null : pertanyaan,
    daftarSumber,
  }
  const diubah = namaFieldDiubah
    .filter(([, berubah]) => berubah(item, kandidat))
    .map(([nama]) => nama)

  if (diubah.length === 0) {
    return { ok: true, item, peringatan: validasi.peringatan }
  }

  const sumberBerubah = diubah.includes("sumber")
  return {
    ok: true,
    peringatan: validasi.peringatan,
    item: {
      ...kandidat,
      sumber: sumberBerubah ? ringkasSumber(daftarSumber) : item.sumber,
      riwayat: denganRiwayat(
        item,
        peristiwa("diubah", now, `Diubah: ${diubah.join(", ")}`),
      ),
    },
  }
}

export function tandaiSelesai(
  item: ActionItem,
  hasil: string,
  now: DateInput,
): HasilAksi {
  if (item.diarsipkan === true) {
    return { ok: false, pesan: "Action di arsip. Buka kembali dulu." }
  }
  if (item.status === "selesai") {
    return { ok: false, pesan: "Action ini sudah selesai." }
  }
  const teks = hasil.trim()
  if (teks === "") return { ok: false, pesan: "Hasil wajib diisi." }

  return {
    ok: true,
    peringatan: [],
    item: {
      ...item,
      status: "selesai",
      selesaiPada: iso(now),
      hasil: teks,
      riwayat: denganRiwayat(item, peristiwa("selesai", now, teks)),
    },
  }
}

export function bukaKembali(item: ActionItem, now: DateInput): HasilAksi {
  if (item.diarsipkan === true) {
    return {
      ok: true,
      peringatan: [],
      item: {
        ...item,
        diarsipkan: false,
        riwayat: denganRiwayat(
          item,
          peristiwa("dibuka-kembali", now, "Dikeluarkan dari arsip."),
        ),
      },
    }
  }
  if (item.status !== "selesai") {
    return { ok: false, pesan: "Action ini masih aktif." }
  }
  return {
    ok: true,
    peringatan: [],
    item: {
      ...item,
      status: "terbuka",
      selesaiPada: null,
      hasil: null,
      riwayat: denganRiwayat(
        item,
        peristiwa(
          "dibuka-kembali",
          now,
          item.hasil ? `Hasil sebelumnya: ${item.hasil}` : null,
        ),
      ),
    },
  }
}

export function arsipkan(item: ActionItem, now: DateInput): HasilAksi {
  if (item.diarsipkan === true) {
    return { ok: false, pesan: "Action ini sudah di arsip." }
  }
  return {
    ok: true,
    peringatan: [],
    item: {
      ...item,
      diarsipkan: true,
      riwayat: denganRiwayat(item, peristiwa("diarsipkan", now, null)),
    },
  }
}

export function gantiItem(
  daftar: readonly ActionItem[],
  baru: ActionItem,
): ActionItem[] {
  return daftar.map((item) => (item.id === baru.id ? baru : item))
}

export interface ActionInput {
  judul: string
  projectId: string
  picId: string
  nextActorId: string
  status: ActionStatus
  followUp: string
  deadline: string
  holding: boolean
  pertanyaan: string | null
  daftarSumber: SumberAction[]
  catatanRiwayat?: string | null
}

export const inputDari = (
  item: ActionItem,
  catatanRiwayat?: string | null,
): ActionInput => ({
  judul: item.judul,
  projectId: item.projectId,
  picId: item.picId,
  nextActorId: item.nextActorId,
  status: item.status,
  followUp: item.followUp,
  deadline: item.deadline,
  holding: item.holding,
  pertanyaan: item.pertanyaan,
  daftarSumber: (item.daftarSumber ?? []).map((sumber) => ({ ...sumber })),
  ...(catatanRiwayat === undefined ? {} : { catatanRiwayat }),
})

const POLA_FIELD_SUMBER = /^daftarSumber\.(\d+)/

export function gagalDari(galat: unknown): GagalAksi {
  if (!(galat instanceof GalatApi)) {
    return { ok: false, pesan: "Permintaan gagal. Coba lagi." }
  }
  const galatDraft: GalatDraft = {}
  const galatSumber: Record<number, string> = {}
  const lain: string[] = []
  for (const [nama, pesan] of Object.entries(galat.fields)) {
    const sumber = POLA_FIELD_SUMBER.exec(nama)
    if (sumber) {
      galatSumber[Number(sumber[1])] ??= pesan
    } else if (URUTAN_FIELD.includes(nama as FieldDraft)) {
      galatDraft[nama as FieldDraft] = pesan
    } else if (pesan !== galat.galat) {
      lain.push(`${nama}: ${pesan}`)
    }
  }
  return {
    ok: false,
    pesan: [galat.galat, ...lain].join(" "),
    galat: galatDraft,
    galatSumber,
  }
}
