import type { NoticeTone } from "@/components/data"
import { SEKARANG } from "@/fixtures/clock"
import {
  identitasAwal,
  remoteIntegrasi,
  stateIntegrasiAwal,
} from "@/fixtures/integrations"
import { formatJam, formatTanggalJam } from "@/lib/format"
import {
  hubungkanManual,
  konfirmasiPemetaan,
  lepasTautanManual,
  mulaiSync,
  namaSumber,
  selesaikanSync,
  teksCakupan,
  ubahPemetaan,
  catatanCakupan,
  type IdentitasEksternal,
  type Kredensial,
  type PengaturanCakupan,
  type RingkasanSync,
  type StateIntegrasi,
  type SumberId,
} from "@/lib/integrasi"
import type { PersonId } from "@/fixtures/people"

export interface Catatan {
  tone: NoticeTone
  judul: string
  rincian?: string
  pemulihan?: boolean
}

export interface StateHalaman {
  data: StateIntegrasi
  identitas: IdentitasEksternal[]
  catatan: Record<string, Catatan | null>
}

export type Aksi =
  | { t: "mulai-sync"; id: SumberId }
  | { t: "selesai-sync"; id: SumberId; online: boolean }
  | { t: "kredensial"; id: SumberId; kredensial: Kredensial }
  | { t: "simpan-cakupan"; id: SumberId; cakupan: PengaturanCakupan }
  | { t: "hubungkan"; pesanId: string; key: string }
  | { t: "lepas"; pesanId: string }
  | { t: "ubah-pic"; id: string; picId: PersonId }
  | { t: "konfirmasi-pic"; id: string }
  | { t: "catatan"; kunci: string; catatan: Catatan | null }

export const stateAwal: StateHalaman = {
  data: stateIntegrasiAwal,
  identitas: [...identitasAwal],
  catatan: {},
}

const judulGalat: Record<string, string> = {
  "token-kedaluwarsa": "token kedaluwarsa",
  "belum-ada-token": "belum ada token",
  offline: "tidak ada koneksi",
  "token-kosong": "token kosong",
  "token-format": "token tidak valid",
}

function catatanSelesai(
  id: SumberId,
  ringkasan: RingkasanSync,
  berhasilSebelumnya: string | null,
): Catatan {
  const nama = namaSumber[id]
  if (ringkasan.jenis === "failed" && ringkasan.galat) {
    const { galat } = ringkasan
    const lama = berhasilSebelumnya
      ? ` Data terakhir tetap ditampilkan (diambil ${formatTanggalJam(berhasilSebelumnya)}).`
      : ""
    const lain = id === "jira" ? "Pumble" : "Jira"
    return {
      tone: "danger",
      judul: `Sync ${nama} gagal: ${judulGalat[galat.kode] ?? "kesalahan sumber"}`,
      rincian: `${galat.ringkas} ${galat.langkah}${lama} ${lain} tidak terpengaruh dan tetap bisa disinkronkan.`,
      pemulihan:
        galat.kode === "token-kedaluwarsa" || galat.kode === "belum-ada-token",
    }
  }

  const upsert = ringkasan.upsert
  const hitung = upsert
    ? `${upsert.ditambah} ${id === "jira" ? "tiket" : "pesan"} baru, ${upsert.diperbarui} diperbarui, ${upsert.takBerubah} tidak berubah.`
    : ""
  const cakupan = ringkasan.cakupan
  const lengkap = cakupan ? teksCakupan(cakupan) : ""
  const catatanParsial = cakupan ? catatanCakupan(cakupan) : null
  return ringkasan.jenis === "success"
    ? {
        tone: "success",
        judul: `${nama} disinkronkan`,
        rincian: `${hitung} Cakupan: ${lengkap}. Selesai ${formatJam(SEKARANG)}.`,
      }
    : {
        tone: "warning",
        judul: `${nama} disinkronkan sebagian`,
        rincian: `${hitung} Cakupan: ${lengkap}. ${catatanParsial ?? ""} Selesai ${formatJam(SEKARANG)}.`,
      }
}

export function reducer(state: StateHalaman, aksi: Aksi): StateHalaman {
  switch (aksi.t) {
    case "mulai-sync": {
      const { semua, dimulai } = mulaiSync(state.data.sync, aksi.id, SEKARANG)
      if (!dimulai) return state
      return {
        ...state,
        data: { ...state.data, sync: semua },
        catatan: { ...state.catatan, [`sync-${aksi.id}`]: null },
      }
    }
    case "selesai-sync": {
      const sebelumnya = state.data.sync[aksi.id].berhasilPada
      const { state: data, ringkasan } = selesaikanSync(
        state.data,
        remoteIntegrasi,
        aksi.id,
        { now: SEKARANG, online: aksi.online },
      )
      if (!ringkasan) return state
      return {
        ...state,
        data,
        catatan: {
          ...state.catatan,
          [`sync-${aksi.id}`]: catatanSelesai(aksi.id, ringkasan, sebelumnya),
        },
      }
    }
    case "kredensial":
      return {
        ...state,
        data: {
          ...state.data,
          kredensial: { ...state.data.kredensial, [aksi.id]: aksi.kredensial },
        },
      }
    case "simpan-cakupan":
      return {
        ...state,
        data: {
          ...state.data,
          cakupan: { ...state.data.cakupan, [aksi.id]: aksi.cakupan },
        },
      }
    case "hubungkan":
      return {
        ...state,
        data: {
          ...state.data,
          tautanManual: hubungkanManual(
            state.data.tautanManual,
            aksi.pesanId,
            aksi.key,
          ),
        },
      }
    case "lepas":
      return {
        ...state,
        data: {
          ...state.data,
          tautanManual: lepasTautanManual(state.data.tautanManual, aksi.pesanId),
        },
      }
    case "ubah-pic":
      return {
        ...state,
        identitas: ubahPemetaan(state.identitas, aksi.id, aksi.picId),
      }
    case "konfirmasi-pic":
      return {
        ...state,
        identitas: konfirmasiPemetaan(state.identitas, aksi.id),
      }
    case "catatan":
      return {
        ...state,
        catatan: { ...state.catatan, [aksi.kunci]: aksi.catatan },
      }
  }
}
