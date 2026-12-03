import { formatAngka, type DateInput } from "./format.ts"
import { parseTanggalInput, type KunciTanggal } from "./tanggal.ts"
import { dataStateMeta, type DataStateKind, type Tone } from "./status.ts"
import type { PersonId } from "../fixtures/people.ts"
import type { ProjectId } from "../fixtures/projects.ts"

export type SumberId = "jira" | "pumble"

export const namaSumber: Record<SumberId, string> = {
  jira: "Jira",
  pumble: "Pumble",
}

export const PANJANG_TOKEN_MINIMAL = 20

export type KategoriStatus = "to-do" | "in-progress" | "done"

export interface TiketJira {
  id: string
  key: string
  judul: string
  projectId: ProjectId
  assignee: string | null
  status: string
  kategori: KategoriStatus
  diperbaruiPada: string
  jatuhTempo: KunciTanggal | null
}

export interface PesanPumble {
  id: string
  channelId: string
  pengirim: string
  waktu: string
  teks: string
  threadDari: string | null
  rujukan: string
}

export interface ProyekJira {
  id: string
  kode: string
  nama: string
  jumlahTiket: number
}

export interface ChannelPumble {
  id: string
  nama: string
  privat: boolean
  balasanTersedia: boolean
}

export interface IdentitasEksternal {
  id: string
  sumber: SumberId
  nama: string
  handle: string
  picId: PersonId | null
  status: "terkonfirmasi" | "menunggu"
  alasan: string | null
}

export type StatusSync = "idle" | "running" | "success" | "partial" | "failed"
export type StatusKredensial = "belum-disimpan" | "tersimpan" | "kedaluwarsa"

export type KodeGalat =
  | "token-kosong"
  | "token-format"
  | "belum-ada-token"
  | "token-kedaluwarsa"
  | "situs-tidak-valid"
  | "email-tidak-valid"
  | "offline"

export interface GalatSync {
  kode: KodeGalat
  ringkas: string
  langkah: string
}

export interface CakupanJira {
  jenis: "jira"
  proyekDiambil: number
  proyekTerpilih: number
  tiket: number
}

export interface CakupanPumble {
  jenis: "pumble"
  channelLengkap: number
  channelTerpilih: number
}

export type Cakupan = CakupanJira | CakupanPumble

export interface StateSync {
  status: StatusSync
  berhasilPada: string | null
  percobaanPada: string | null
  cakupan: Cakupan | null
  galat: GalatSync | null
}

export type SemuaSync = Record<SumberId, StateSync>

export type HasilSync =
  | { jenis: "success" | "partial"; cakupan: Cakupan }
  | { jenis: "failed"; galat: GalatSync }

export interface Kredensial {
  status: StatusKredensial
  versi: number
  tersimpanPada: string | null
}

export interface PengaturanCakupan {
  dipilih: string[]
  sejak: KunciTanggal
}

export interface StateIntegrasi {
  sync: SemuaSync
  kredensial: Record<SumberId, Kredensial>
  cakupan: Record<SumberId, PengaturanCakupan>
  tiket: TiketJira[]
  pesan: PesanPumble[]
  tautanManual: Record<string, string>
}

export interface DataRemote {
  versiMinimal: Record<SumberId, number>
  proyek: readonly ProyekJira[]
  channel: readonly ChannelPumble[]
  idTiketAwal: readonly string[]
  kirimanJira: readonly TiketJira[]
  kirimanPumble: readonly PesanPumble[]
}

const iso = (nilai: DateInput) =>
  (nilai instanceof Date ? nilai : new Date(nilai)).toISOString()

const POLA_KODE_TIKET = /\b([A-Za-z][A-Za-z0-9]*)-([1-9]\d{0,5})\b/g

export function ekstrakKodeTiket(
  teks: string,
  kodeProyek: readonly string[],
): string[] {
  const dikenal = new Set(kodeProyek.map((kode) => kode.toUpperCase()))
  const hasil = new Set<string>()
  for (const cocok of teks.matchAll(POLA_KODE_TIKET)) {
    const proyek = cocok[1]!.toUpperCase()
    if (dikenal.has(proyek)) hasil.add(`${proyek}-${cocok[2]}`)
  }
  return [...hasil]
}

export interface HasilUpsert<T> {
  records: T[]
  ditambah: number
  diperbarui: number
  takBerubah: number
}

function samaIsi(a: object, b: object): boolean {
  const kunciA = Object.keys(a)
  if (kunciA.length !== Object.keys(b).length) return false
  const rekamA = a as Record<string, unknown>
  const rekamB = b as Record<string, unknown>
  return kunciA.every((kunci) => Object.is(rekamA[kunci], rekamB[kunci]))
}

export function upsertBySourceId<T extends object>(
  ada: readonly T[],
  masuk: readonly T[],
  idDari: (rekam: T) => string,
): HasilUpsert<T> {
  const unik = new Map<string, T>()
  for (const rekam of masuk) unik.set(idDari(rekam), rekam)

  const posisi = new Map<string, number>()
  ada.forEach((rekam, i) => posisi.set(idDari(rekam), i))
  const records = [...ada]
  let ditambah = 0
  let diperbarui = 0
  let takBerubah = 0

  for (const [id, rekam] of unik) {
    const i = posisi.get(id)
    if (i === undefined) {
      posisi.set(id, records.length)
      records.push(rekam)
      ditambah += 1
    } else if (samaIsi(records[i]!, rekam)) {
      takBerubah += 1
    } else {
      records[i] = rekam
      diperbarui += 1
    }
  }
  return { records, ditambah, diperbarui, takBerubah }
}

export function bisaMulaiSync(state: StateSync): boolean {
  return state.status !== "running"
}

export function mulaiSync(
  semua: SemuaSync,
  id: SumberId,
  now: DateInput,
): { semua: SemuaSync; dimulai: boolean } {
  if (!bisaMulaiSync(semua[id])) return { semua, dimulai: false }
  return {
    semua: {
      ...semua,
      [id]: {
        ...semua[id],
        status: "running",
        percobaanPada: iso(now),
        galat: null,
      },
    },
    dimulai: true,
  }
}

export function selesaiSync(
  semua: SemuaSync,
  id: SumberId,
  hasil: HasilSync,
  now: DateInput,
): SemuaSync {
  const saat = semua[id]
  if (saat.status !== "running") return semua
  const waktu = iso(now)
  const berikut: StateSync =
    hasil.jenis === "failed"
      ? { ...saat, status: "failed", percobaanPada: waktu, galat: hasil.galat }
      : {
          status: hasil.jenis,
          berhasilPada: waktu,
          percobaanPada: waktu,
          cakupan: hasil.cakupan,
          galat: null,
        }
  return { ...semua, [id]: berikut }
}

export function cakupanLengkap(cakupan: Cakupan): boolean {
  return cakupan.jenis === "jira"
    ? cakupan.proyekDiambil >= cakupan.proyekTerpilih
    : cakupan.channelLengkap >= cakupan.channelTerpilih
}

export function hasilDariCakupan(cakupan: Cakupan): HasilSync {
  return { jenis: cakupanLengkap(cakupan) ? "success" : "partial", cakupan }
}

export function teksCakupan(cakupan: Cakupan): string {
  if (cakupan.jenis === "pumble") {
    return `${cakupan.channelLengkap} dari ${cakupan.channelTerpilih} channel standup`
  }
  const proyek = cakupanLengkap(cakupan)
    ? `${cakupan.proyekDiambil} proyek`
    : `${cakupan.proyekDiambil} dari ${cakupan.proyekTerpilih} proyek`
  return `${proyek}, ${formatAngka(cakupan.tiket)} tiket`
}

export function catatanCakupan(cakupan: Cakupan): string | null {
  if (cakupanLengkap(cakupan)) return null
  return cakupan.jenis === "pumble"
    ? `Reply thread di ${cakupan.channelTerpilih - cakupan.channelLengkap} channel belum berhasil diambil.`
    : `${cakupan.proyekTerpilih - cakupan.proyekDiambil} proyek belum berhasil diambil.`
}

export const labelStatusSync: Record<StatusSync, string> = {
  idle: "Belum disinkronkan",
  running: "Menyinkronkan",
  success: "Sukses",
  partial: dataStateMeta.parsial.title,
  failed: "Gagal",
}

export const toneStatusSync: Record<StatusSync, Tone> = {
  idle: "neutral",
  running: "info",
  success: "success",
  partial: "warning",
  failed: "danger",
}

export function keadaanDariStatus(state: StateSync): DataStateKind | null {
  if (state.status === "partial") return "parsial"
  if (state.status === "failed") return "gagal"
  if (state.status === "idle" && state.berhasilPada === null) {
    return "belum-sinkron"
  }
  return null
}

function galatToken(
  sumber: SumberId,
  kode: KodeGalat,
  ringkas: string,
  langkah: string,
): GalatSync {
  return { kode, ringkas, langkah: langkah.replace("{sumber}", namaSumber[sumber]) }
}

export function validasiToken(
  sumber: SumberId,
  token: string,
): GalatSync | null {
  const isi = token.trim()
  if (isi === "") {
    return galatToken(
      sumber,
      "token-kosong",
      "Token belum diisi.",
      "Tempel token akses baca dari akun {sumber}, lalu coba lagi.",
    )
  }
  if (/\s/.test(isi)) {
    return galatToken(
      sumber,
      "token-format",
      "Token mengandung spasi atau baris baru di tengahnya.",
      "Salin ulang token dari {sumber} sebagai satu baris utuh.",
    )
  }
  if (isi.length < PANJANG_TOKEN_MINIMAL) {
    return galatToken(
      sumber,
      "token-format",
      `Token terlalu pendek (minimal ${PANJANG_TOKEN_MINIMAL} karakter).`,
      "Pastikan seluruh token tersalin, bukan hanya sebagian.",
    )
  }
  if (!/^[A-Za-z0-9._~+/=-]+$/.test(isi)) {
    return galatToken(
      sumber,
      "token-format",
      "Token memuat karakter yang tidak lazim.",
      "Salin ulang token langsung dari halaman pembuatan token di {sumber}.",
    )
  }
  return null
}

export function periksaKredensial(
  sumber: SumberId,
  kredensial: Kredensial,
  versiMinimal: number,
): GalatSync | null {
  if (kredensial.status === "belum-disimpan") {
    return galatToken(
      sumber,
      "belum-ada-token",
      `Belum ada token ${namaSumber[sumber]} yang tersimpan.`,
      "Isi token akses baca di bagian Kredensial, lalu pilih Simpan ke Keychain.",
    )
  }
  if (kredensial.status === "kedaluwarsa" || kredensial.versi < versiMinimal) {
    return galatToken(
      sumber,
      "token-kedaluwarsa",
      `Token ${namaSumber[sumber]} kedaluwarsa atau dicabut.`,
      "Buat token baru di akun {sumber}, tempel di kolom token, pilih Simpan ke Keychain, lalu Sync sekarang lagi.",
    )
  }
  return null
}

export function kredensialSetelahKontak(
  kredensial: Kredensial,
  galat: GalatSync | null,
): Kredensial {
  return galat?.kode === "token-kedaluwarsa"
    ? { ...kredensial, status: "kedaluwarsa" }
    : kredensial
}

export type HasilUji =
  | { ok: true; ringkas: string; detail: string }
  | { ok: false; galat: GalatSync }

const keberhasilanUji: Record<SumberId, { ringkas: string; detail: string }> = {
  jira: {
    ringkas: "Terhubung ke Jira Cloud.",
    detail:
      "Platform terverifikasi: Jira Cloud. Akses hanya baca ke 6 proyek. Pilih proyek yang diambil di bagian Proyek dan histori.",
  },
  pumble: {
    ringkas: "Terhubung ke Pumble.",
    detail:
      "Token diterima dan hanya membaca. Akses channel privat dan reply thread diverifikasi per channel saat sync.",
  },
}

export function ujiKoneksi(
  sumber: SumberId,
  masukan: {
    tokenInput: string
    kredensial: Kredensial
    versiMinimal: number
    situs?: string
    email?: string
  },
): HasilUji {
  const galat =
    (sumber === "jira" ? galatAkunJira(masukan.situs ?? "", masukan.email ?? "") : null) ??
    (masukan.tokenInput.trim() !== ""
      ? validasiToken(sumber, masukan.tokenInput)
      : periksaKredensial(sumber, masukan.kredensial, masukan.versiMinimal))
  if (galat) return { ok: false, galat }
  const { ringkas, detail } = keberhasilanUji[sumber]
  if (masukan.tokenInput.trim() === "") return { ok: true, ringkas, detail }
  return {
    ok: true,
    ringkas: `${ringkas} Token yang diketik belum disimpan.`,
    detail: `Sync sekarang tetap memakai token yang tersimpan di Keychain. Pilih Simpan ke Keychain agar sync memakai token ini. ${detail}`,
  }
}

export function simpanToken(
  sumber: SumberId,
  kredensial: Kredensial,
  token: string,
  now: DateInput,
): { kredensial: Kredensial } | { galat: GalatSync } {
  const galat = validasiToken(sumber, token)
  if (galat) return { galat }
  return {
    kredensial: {
      status: "tersimpan",
      versi: kredensial.versi + 1,
      tersimpanPada: iso(now),
    },
  }
}

export function hapusToken(kredensial: Kredensial): Kredensial {
  return { status: "belum-disimpan", versi: kredensial.versi, tersimpanPada: null }
}

export interface GalatFormKredensial {
  situs?: string
  email?: string
  token?: string
}

export function validasiSitusJira(situs: string): string | null {
  const isi = situs.trim().toLowerCase()
  if (isi === "") return "Alamat situs wajib diisi, mis. nama-tim.atlassian.net."
  if (!/^[a-z0-9-]+\.atlassian\.net$/.test(isi)) {
    return "Bukan alamat Jira Cloud. Tulis nama-tim.atlassian.net; instalasi Data Center belum didukung."
  }
  return null
}

export function validasiEmail(email: string): string | null {
  const isi = email.trim()
  if (isi === "") return "Email akun Jira wajib diisi."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(isi)) {
    return "Format email belum benar, mis. nama@perusahaan.id."
  }
  return null
}

function galatAkunJira(situs: string, email: string): GalatSync | null {
  const galatSitus = validasiSitusJira(situs)
  if (galatSitus) {
    return {
      kode: "situs-tidak-valid",
      ringkas: "Alamat situs Jira Cloud belum benar.",
      langkah: galatSitus,
    }
  }
  const galatEmail = validasiEmail(email)
  if (galatEmail) {
    return {
      kode: "email-tidak-valid",
      ringkas: "Email akun Jira belum benar.",
      langkah: galatEmail,
    }
  }
  return null
}

function teksGalat(galat: GalatSync | null): string | undefined {
  return galat ? `${galat.ringkas} ${galat.langkah}` : undefined
}

export function validasiFormKredensial(
  sumber: SumberId,
  isi: { situs: string; email: string; token: string },
): GalatFormKredensial {
  const hasil: GalatFormKredensial = {}
  if (sumber === "jira") {
    const situs = validasiSitusJira(isi.situs)
    const email = validasiEmail(isi.email)
    if (situs) hasil.situs = situs
    if (email) hasil.email = email
  }
  const token = teksGalat(validasiToken(sumber, isi.token))
  if (token) hasil.token = token
  return hasil
}

export interface GalatCakupan {
  pilihan?: string
  sejak?: string
}

export function validasiCakupan(
  sumber: SumberId,
  dipilih: readonly string[],
  sejak: string,
  hariIni: KunciTanggal,
): GalatCakupan {
  const hasil: GalatCakupan = {}
  if (dipilih.length === 0) {
    hasil.pilihan =
      sumber === "jira"
        ? "Pilih minimal satu proyek agar sync punya sumber."
        : "Pilih minimal satu channel standup agar sync punya sumber."
  }
  if (sejak === "") {
    hasil.sejak = "Tanggal mulai histori wajib diisi."
  } else if (parseTanggalInput(sejak) === null) {
    hasil.sejak = "Tanggal tidak valid. Pilih tanggal dari kalender."
  } else if (sejak > hariIni) {
    hasil.sejak = "Tanggal mulai tidak boleh di masa depan."
  }
  return hasil
}

export function hitungTiket(
  proyekDiambil: readonly ProyekJira[],
  tersimpan: readonly TiketJira[],
  idAwal: readonly string[],
): number {
  const awal = new Set(idAwal)
  const idProyek = new Set(proyekDiambil.map((proyek) => proyek.id))
  const tambahan = tersimpan.filter(
    (tiket) => !awal.has(tiket.id) && idProyek.has(tiket.projectId),
  ).length
  return proyekDiambil.reduce((jumlah, p) => jumlah + p.jumlahTiket, 0) + tambahan
}

export interface RingkasanSync {
  jenis: "success" | "partial" | "failed"
  galat: GalatSync | null
  cakupan: Cakupan | null
  upsert: { ditambah: number; diperbarui: number; takBerubah: number } | null
}

function gagal(
  state: StateIntegrasi,
  id: SumberId,
  galat: GalatSync,
  now: DateInput,
) {
  return {
    state: {
      ...state,
      sync: selesaiSync(state.sync, id, { jenis: "failed", galat }, now),
      kredensial: {
        ...state.kredensial,
        [id]: kredensialSetelahKontak(state.kredensial[id], galat),
      },
    },
    ringkasan: { jenis: "failed", galat, cakupan: null, upsert: null },
  } satisfies { state: StateIntegrasi; ringkasan: RingkasanSync }
}

export function selesaikanSync(
  state: StateIntegrasi,
  remote: DataRemote,
  id: SumberId,
  konteks: { now: DateInput; online: boolean },
): { state: StateIntegrasi; ringkasan: RingkasanSync | null } {
  if (state.sync[id].status !== "running") return { state, ringkasan: null }

  const { now, online } = konteks
  const galat = online
    ? periksaKredensial(id, state.kredensial[id], remote.versiMinimal[id])
    : galatToken(
        id,
        "offline",
        "Tidak ada koneksi internet.",
        "Sambungkan perangkat ke internet, lalu pilih Sync sekarang lagi.",
      )
  if (galat) return gagal(state, id, galat, now)

  const dipilih = new Set(state.cakupan[id].dipilih)
  let cakupan: Cakupan
  let upsert: { ditambah: number; diperbarui: number; takBerubah: number }
  let berikut: StateIntegrasi

  if (id === "jira") {
    const proyek = remote.proyek.filter((p) => dipilih.has(p.id))
    const hasil = upsertBySourceId(
      state.tiket,
      remote.kirimanJira.filter((t) => dipilih.has(t.projectId)),
      (t) => t.id,
    )
    cakupan = {
      jenis: "jira",
      proyekDiambil: proyek.length,
      proyekTerpilih: dipilih.size,
      tiket: hitungTiket(proyek, hasil.records, remote.idTiketAwal),
    }
    upsert = hasil
    berikut = { ...state, tiket: hasil.records }
  } else {
    const channel = remote.channel.filter((c) => dipilih.has(c.id))
    const tanpaBalasan = new Set(
      channel.filter((c) => !c.balasanTersedia).map((c) => c.id),
    )
    const hasil = upsertBySourceId(
      state.pesan,
      remote.kirimanPumble.filter(
        (m) =>
          dipilih.has(m.channelId) &&
          !(m.threadDari !== null && tanpaBalasan.has(m.channelId)),
      ),
      (m) => m.id,
    )
    cakupan = {
      jenis: "pumble",
      channelLengkap: channel.length - tanpaBalasan.size,
      channelTerpilih: dipilih.size,
    }
    upsert = hasil
    berikut = { ...state, pesan: hasil.records }
  }

  const hasilSync = hasilDariCakupan(cakupan)
  return {
    state: {
      ...berikut,
      sync: selesaiSync(state.sync, id, hasilSync, now),
    },
    ringkasan: {
      jenis: hasilSync.jenis,
      galat: null,
      cakupan,
      upsert: {
        ditambah: upsert.ditambah,
        diperbarui: upsert.diperbarui,
        takBerubah: upsert.takBerubah,
      },
    },
  }
}

export type JenisTautan = "otomatis" | "manual" | "belum"

export interface Kecocokan {
  pesanId: string
  jenis: JenisTautan
  tiketKeys: string[]
  kodeTakDitemukan: string[]
}

export function cocokkanPesan(
  pesan: readonly Pick<PesanPumble, "id" | "teks">[],
  keyTiket: readonly string[],
  kodeProyek: readonly string[],
  tautanManual: Readonly<Record<string, string>>,
): Kecocokan[] {
  const ada = new Set(keyTiket)
  return pesan.map((p) => {
    const kode = ekstrakKodeTiket(p.teks, kodeProyek)
    const tiketKeys = kode.filter((k) => ada.has(k))
    const kodeTakDitemukan = kode.filter((k) => !ada.has(k))
    if (tiketKeys.length > 0) {
      return { pesanId: p.id, jenis: "otomatis", tiketKeys, kodeTakDitemukan }
    }
    const manual = tautanManual[p.id]
    if (manual !== undefined && ada.has(manual)) {
      return { pesanId: p.id, jenis: "manual", tiketKeys: [manual], kodeTakDitemukan }
    }
    return { pesanId: p.id, jenis: "belum", tiketKeys: [], kodeTakDitemukan }
  })
}

export function ringkasPencocokan(
  daftar: readonly Kecocokan[],
): Record<JenisTautan, number> {
  const hasil: Record<JenisTautan, number> = { otomatis: 0, manual: 0, belum: 0 }
  for (const item of daftar) hasil[item.jenis] += 1
  return hasil
}

export function hubungkanManual(
  tautan: Readonly<Record<string, string>>,
  pesanId: string,
  key: string,
): Record<string, string> {
  return { ...tautan, [pesanId]: key }
}

export function lepasTautanManual(
  tautan: Readonly<Record<string, string>>,
  pesanId: string,
): Record<string, string> {
  const { [pesanId]: _dilepas, ...sisa } = tautan
  return sisa
}

export function ubahPemetaan(
  daftar: readonly IdentitasEksternal[],
  id: string,
  picId: PersonId,
): IdentitasEksternal[] {
  return daftar.map((item) =>
    item.id === id && item.picId !== picId
      ? { ...item, picId, status: "menunggu" }
      : item,
  )
}

export function konfirmasiPemetaan(
  daftar: readonly IdentitasEksternal[],
  id: string,
): IdentitasEksternal[] {
  return daftar.map((item) =>
    item.id === id && item.picId !== null
      ? { ...item, status: "terkonfirmasi" }
      : item,
  )
}

export function jumlahMenunggu(daftar: readonly IdentitasEksternal[]): number {
  return daftar.filter((item) => item.status === "menunggu").length
}
