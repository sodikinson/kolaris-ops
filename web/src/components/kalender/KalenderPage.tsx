import * as React from "react"
import { DataState, Notice, type NoticeTone } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { HARI_INI, SEKARANG } from "@/fixtures/clock"
import {
  agendaTerdekat,
  pengecualianRapat,
  rangkaianRapat,
  rujukanRapat,
} from "@/fixtures/meetings"
import { formatHariTanggal, formatTanggalJam } from "@/lib/format"
import { bangunIcs, ringkasIcs } from "@/lib/ics"
import {
  RUJUKAN_KOSONG,
  batalkanKejadian,
  bisaDitautkan,
  buatSeri,
  cariKejadian,
  geserMinggu,
  idSeriDipakai,
  keadaanKalender,
  labelJam,
  labelPola,
  labelRentangJam,
  mingguDariParameter,
  pengecualianBerlaku,
  pengingatJatuhTempo,
  pengingatJendela,
  pengingatTercapai,
  perluas,
  perubahanSama,
  pisahPengecualian,
  pulihkanKejadian,
  seriTakBerubah,
  simpanSeri,
  statusSeri,
  terapkanSeri,
  ubahKejadian,
  type JenisRapat,
  type Kejadian,
  type MeetingSeries,
  type NilaiSeri,
  type PengecualianPertemuan,
  type PerubahanKejadian,
  type RujukanRapat,
} from "@/lib/kalender"
import {
  kunciWib,
  seninPekan,
  tambahHari,
  tanggalDariKunci,
  type KunciTanggal,
} from "@/lib/tanggal"
import { cn } from "@/lib/utils"
import AgendaTabel from "./AgendaTabel"
import IsiDetailKejadian from "./IsiDetailKejadian"
import IsiDetailSeri from "./IsiDetailSeri"
import IsiFormKejadian from "./IsiFormKejadian"
import IsiFormSeri from "./IsiFormSeri"
import IsiKonfirmasi from "./IsiKonfirmasi"
import IsiLingkup from "./IsiLingkup"
import KalenderMingguan from "./KalenderMingguan"
import PengingatBunyi from "./PengingatBunyi"
import PengingatCard from "./PengingatCard"
import RangkaianTabel from "./RangkaianTabel"
import { CATATAN_CONTOH, telanKlikGanda } from "./tampilan"

type DialogAktif =
  | { tipe: "kejadian"; kejadian: Kejadian }
  | { tipe: "lingkup"; kejadian: Kejadian }
  | { tipe: "form-kejadian"; kejadian: Kejadian }
  | { tipe: "batal"; kejadian: Kejadian }
  | { tipe: "seri"; seriId: string }
  | { tipe: "form-seri"; seriId: string }
  | { tipe: "baru"; sekali: boolean }
  | { tipe: "nonaktif"; seriId: string }

interface Pesan {
  tone: NoticeTone
  judul: string
  rincian: string
  letak?: "rangkaian"
  snapshot?: {
    rangkaian: MeetingSeries[]
    pengecualian: PengecualianPertemuan[]
  }
}

const HARI_AGENDA = 7
const INTERVAL_PERIKSA_MS = 20_000
const MINGGU_INI = seninPekan(HARI_INI)
const AKHIR_AGENDA = tambahHari(HARI_INI, HARI_AGENDA - 1)

function cariDariAgenda(
  id: string,
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
): Kejadian | null {
  const agenda = agendaTerdekat.find((item) => item.id === id)
  if (!agenda) return null
  const mulai = new Date(agenda.mulai).getTime()
  const hari = kunciWib(agenda.mulai)
  return (
    perluas(rangkaian, pengecualian, hari, hari).find(
      (item) => item.mulai.getTime() === mulai && item.judul === agenda.judul,
    ) ?? null
  )
}

export default function KalenderPage() {
  const [rangkaian, setRangkaian] = React.useState<MeetingSeries[]>(() => [
    ...rangkaianRapat,
  ])
  const [pengecualian, setPengecualian] = React.useState<
    PengecualianPertemuan[]
  >(() => [...pengecualianRapat])
  const [minggu, setMinggu] = React.useState<KunciTanggal>(MINGGU_INI)
  const [dialog, setDialog] = React.useState<DialogAktif | null>(null)
  const [pesan, setPesan] = React.useState<Pesan | null>(null)
  const [pesanEkspor, setPesanEkspor] = React.useState<{ rincian: string } | null>(null)
  const [daftarRujukan, setDaftarRujukan] = React.useState<
    Record<string, RujukanRapat>
  >(() => ({ ...rujukanRapat }))
  const [sekarang, setSekarang] = React.useState(SEKARANG)
  const [bunyi, setBunyi] = React.useState<string[]>([])
  const [konfirmasiBuang, setKonfirmasiBuang] = React.useState(false)

  const pemicuRef = React.useRef<HTMLElement | null>(null)
  const wilayahRef = React.useRef<HTMLDivElement>(null)
  const bunyiRef = React.useRef<HTMLDivElement>(null)
  const terakhirCekRef = React.useRef(SEKARANG)
  const kotorRef = React.useRef(false)
  const terakhirFormRef = React.useRef<HTMLElement | null>(null)
  const pesanRef = React.useRef<HTMLDivElement>(null)
  const eksporRef = React.useRef<HTMLDivElement>(null)
  const dialogRef = React.useRef<DialogAktif | null>(null)
  const terakhirRef = React.useRef<DialogAktif | null>(null)
  const isiTerakhirRef = React.useRef<React.ReactNode>(null)
  const awalRef = React.useRef(true)
  dialogRef.current = dialog
  if (dialog) terakhirRef.current = dialog
  const tampilan = dialog ?? terakhirRef.current

  const kejadianMinggu = React.useMemo(
    () =>
      perluas(rangkaian, pengecualian, minggu, tambahHari(minggu, 6), {
        sertakanBatal: true,
      }),
    [rangkaian, pengecualian, minggu],
  )
  const kejadianAgenda = React.useMemo(
    () => perluas(rangkaian, pengecualian, HARI_INI, AKHIR_AGENDA),
    [rangkaian, pengecualian],
  )
  const pengingat = React.useMemo(
    () => pengingatJendela(rangkaian, pengecualian, sekarang, HARI_AGENDA),
    [rangkaian, pengecualian, sekarang],
  )
  const rutin = rangkaian.filter((seri) => seri.pola.tipe !== "sekali")
  const kosong = keadaanKalender(rangkaian) === "kosong"
  const belumDikonfirmasi = rutin.filter(
    (seri) => statusSeri(seri) === "belum-dikonfirmasi",
  )
  const kandidat = belumDikonfirmasi[0] ?? rutin.find((seri) => !seri.aktif) ?? null
  const terakhirDikonfirmasi =
    rutin
      .flatMap((seri) => (seri.dikonfirmasiPada ? [seri.dikonfirmasiPada] : []))
      .sort()
      .at(-1) ?? null
  const kejadianBunyi = bunyi.flatMap((id) => {
    const kejadian = cariKejadian(rangkaian, pengecualian, id)
    return kejadian && pengingatTercapai(kejadian, sekarang) ? [kejadian] : []
  })

  const fokusPemicu = () => {
    const pemicu = pemicuRef.current
    if (pemicu?.isConnected) pemicu.focus({ preventScroll: true })
    else wilayahRef.current?.focus({ preventScroll: true })
  }

  const catatPemicu = () => {
    pemicuRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }

  const dalamDialog = (aksi: () => void) => () => {
    if (dialogRef.current !== null) aksi()
  }

  const buka = (berikutnya: DialogAktif) => {
    if (dialogRef.current === null) catatPemicu()
    telanKlikGanda()
    setDialog(berikutnya)
  }
  const tutup = () => {
    kotorRef.current = false
    setKonfirmasiBuang(false)
    setDialog(null)
  }
  const mintaTutup = () => {
    if (!kotorRef.current) {
      tutup()
      return
    }
    terakhirFormRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setKonfirmasiBuang(true)
  }

  const kembalikanFokus = (event: Event) => {
    event.preventDefault()
    if (dialogRef.current === null) fokusPemicu()
  }

  React.useEffect(() => {
    const parameter = new URLSearchParams(window.location.search)
    const id = parameter.get("id")
    const kejadian = id
      ? (cariKejadian(rangkaianRapat, pengecualianRapat, id) ??
        cariDariAgenda(id, rangkaianRapat, pengecualianRapat))
      : null
    const mingguParameter = mingguDariParameter(parameter.get("minggu") ?? "")
    pemicuRef.current = null
    if (kejadian) {
      setMinggu(seninPekan(kejadian.tanggal))
      setDialog({ tipe: "kejadian", kejadian })
    } else if (id && rangkaianRapat.some((seri) => seri.id === id)) {
      setDialog({ tipe: "seri", seriId: id })
    }
    if (!kejadian && mingguParameter) setMinggu(mingguParameter)
    if (id && !kejadian && !rangkaianRapat.some((seri) => seri.id === id)) {
      setPesan({
        tone: "warning",
        judul: "Pertemuan tidak ditemukan",
        rincian:
          "Alamat yang dibuka merujuk ke pertemuan atau rangkaian yang tidak ada, sudah dibatalkan, atau tidak aktif. Pilih rapat dari kalender atau agenda.",
      })
    }
  }, [])

  React.useEffect(() => {
    if (pesan) pesanRef.current?.scrollIntoView({ block: "nearest" })
  }, [pesan])

  React.useEffect(() => {
    if (pesanEkspor) eksporRef.current?.scrollIntoView({ block: "nearest" })
  }, [pesanEkspor])

  // ponytail: pengingat hanya hidup selama halaman Kalender terbuka. Upgrade: pindahkan ke shell begitu backend menyajikan kalender, agar pengingat tetap berbunyi di halaman lain.
  React.useEffect(() => {
    const dimuat = Date.now()
    const periksa = () =>
      setSekarang(new Date(SEKARANG.getTime() + Date.now() - dimuat))
    const saatTampil = () => {
      if (document.visibilityState === "visible") periksa()
    }
    const timer = window.setInterval(periksa, INTERVAL_PERIKSA_MS)
    document.addEventListener("visibilitychange", saatTampil)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", saatTampil)
    }
  }, [])

  React.useEffect(() => {
    const dari = terakhirCekRef.current
    if (sekarang.getTime() <= dari.getTime()) return
    terakhirCekRef.current = sekarang
    const jatuhTempo = pengingatJatuhTempo(rangkaian, pengecualian, dari, sekarang)
    if (jatuhTempo.length === 0) return
    setBunyi((sebelumnya) => [
      ...sebelumnya,
      ...jatuhTempo
        .map((item) => item.kejadian.id)
        .filter((id) => !sebelumnya.includes(id)),
    ])
  }, [sekarang])

  React.useEffect(() => {
    if (awalRef.current) {
      awalRef.current = false
      return
    }
    const alamat = new URL(window.location.href)
    if (minggu === MINGGU_INI) alamat.searchParams.delete("minggu")
    else alamat.searchParams.set("minggu", minggu)
    const id =
      dialog?.tipe === "kejadian" && dialog.kejadian.status !== "batal"
        ? dialog.kejadian.id
        : dialog?.tipe === "seri"
          ? dialog.seriId
          : null
    if (id) alamat.searchParams.set("id", id)
    else alamat.searchParams.delete("id")
    window.history.replaceState(null, "", alamat)
  }, [minggu, dialog])

  const terapkan = (
    rangkaianBaru: MeetingSeries[],
    pengecualianBaru: PengecualianPertemuan[],
    hasil: Omit<Pesan, "snapshot">,
  ) => {
    setPesan({
      ...hasil,
      rincian: `${hasil.rincian} ${CATATAN_CONTOH}`,
      snapshot: { rangkaian, pengecualian },
    })
    setPesanEkspor(null)
    setRangkaian(rangkaianBaru)
    setPengecualian(pengecualianBaru)
    telanKlikGanda()
    tutup()
  }

  const batalkan = (kejadian: Kejadian) =>
    terapkan(rangkaian, batalkanKejadian(pengecualian, kejadian), {
      tone: "success",
      judul: "Pertemuan dibatalkan",
      rincian: `${kejadian.judul}, ${formatHariTanggal(kejadian.mulai)} ${labelRentangJam(kejadian)}. ${kejadian.versi.pola.tipe === "sekali" ? "Rapat lain tidak berubah." : "Pertemuan lain dalam rangkaian tidak berubah."}`,
    })

  const simpanKejadian = (kejadian: Kejadian, perubahan: PerubahanKejadian) => {
    if (dialogRef.current === null) return
    const seri = rangkaian.find((item) => item.id === kejadian.serieId)
    if (!seri) return
    if (perubahanSama(perubahan, kejadian)) {
      tutup()
      return
    }
    const sekali = seri.pola.tipe === "sekali"
    const baru = ubahKejadian(seri, pengecualian, kejadian.tanggalAsli, perubahan)
    const sama = !baru.some(
      (item) =>
        item.serieId === kejadian.serieId &&
        item.tanggalAsli === kejadian.tanggalAsli,
    )
    terapkan(rangkaian, baru, {
      tone: "success",
      judul: sama
        ? sekali
          ? "Rapat kembali ke jadwal awal"
          : "Pertemuan mengikuti jadwal rangkaian"
        : "Pertemuan diubah",
      rincian: sama
        ? `${kejadian.judul} tidak lagi punya pengecualian.`
        : `${kejadian.judul} menjadi ${formatHariTanggal(tanggalDariKunci(perubahan.tanggal, perubahan.jam))}, ${labelJam(perubahan.jam)}, ${perubahan.durasiMenit} menit. ${sekali ? "Rapat lain tidak bergeser." : "Pertemuan berikutnya dalam rangkaian tidak bergeser."}`,
    })
  }

  const kembalikan = (kejadian: Kejadian, judul: string) =>
    terapkan(
      rangkaian,
      pulihkanKejadian(pengecualian, kejadian.serieId, kejadian.tanggalAsli),
      {
        tone: "success",
        judul,
        rincian: `${kejadian.judul}, ${formatHariTanggal(tanggalDariKunci(kejadian.tanggalAsli))}, kembali ${kejadian.versi.pola.tipe === "sekali" ? "ke jadwal awal" : "mengikuti jadwal rangkaian"}.`,
      },
    )

  const pulihkan = (kejadian: Kejadian) => {
    telanKlikGanda()
    kembalikan(kejadian, "Pembatalan dipulihkan")
    // Fokus ke wilayah kalender, bukan ke blok yang dipulihkan: blok membuka rincian, jadi Enter berikutnya akan membukanya.
    window.setTimeout(() => wilayahRef.current?.focus({ preventScroll: true }), 0)
  }

  const simpanFormSeri = (seri: MeetingSeries, nilai: NilaiSeri) => {
    if (dialogRef.current === null) return
    if (seriTakBerubah(seri, nilai)) {
      tutup()
      return
    }
    const pertama = statusSeri(seri) === "belum-dikonfirmasi"
    const baru = terapkanSeri(seri, nilai, sekarang, pengecualian)
    const { sisa, terbuang } = pisahPengecualian(baru, pengecualian)
    const tetap = pengecualianBerlaku(baru, sisa).length
    const mulaiBerlaku = baru.riwayat?.at(-1)?.sampaiSebelum
    const keterangan = [
      mulaiBerlaku
        ? `Berlaku mulai ${formatHariTanggal(tanggalDariKunci(mulaiBerlaku))}; pertemuan sebelumnya tidak berubah.`
        : null,
      tetap > 0 ? `${tetap} pertemuan yang diubah atau dibatalkan satu per satu tetap.` : null,
      terbuang.length > 0
        ? `${terbuang.length} pengecualian dibuang karena tanggalnya tidak cocok lagi dengan pola baru.`
        : null,
    ].filter((teks) => teks !== null)
    terapkan(simpanSeri(rangkaian, baru), sisa, {
      tone: "success",
      letak: "rangkaian",
      judul: pertama ? "Jadwal dikonfirmasi" : "Rangkaian diperbarui",
      rincian: pertama
        ? `${baru.judul}: ${labelPola(baru)}, ${labelJam(baru.jam)}. Pertemuannya muncul di kalender, agenda, pengingat, dan ekspor ICS.`
        : [`${baru.judul}: ${labelPola(baru)}, ${labelJam(baru.jam)}.`, ...keterangan].join(" "),
    })
  }

  const tambahRapat = (nilai: NilaiSeri & { jenis: JenisRapat }) => {
    if (dialogRef.current?.tipe !== "baru") return
    const baru = buatSeri(nilai.jenis, nilai, sekarang, idSeriDipakai(rangkaian, daftarRujukan))
    const sekali = baru.pola.tipe === "sekali"
    if (sekali) setMinggu(seninPekan(baru.mulai))
    terapkan([...rangkaian, baru], pengecualian, {
      tone: "success",
      judul: sekali ? "Rapat sekali ditambahkan" : "Rangkaian ditambahkan",
      rincian: sekali
        ? `${baru.judul}, ${formatHariTanggal(tanggalDariKunci(baru.mulai, baru.jam))}, ${labelJam(baru.jam)}. Rapatnya muncul di kalender, agenda, pengingat, dan ekspor ICS.`
        : `${baru.judul}: ${labelPola(baru)}, ${labelJam(baru.jam)}. Pertemuannya muncul di kalender, agenda, pengingat, dan ekspor ICS.`,
    })
  }

  const ubahRujukan = (
    kejadian: Kejadian,
    ubah: (rujukan: RujukanRapat) => RujukanRapat,
  ) => {
    if (!bisaDitautkan(kejadian)) return
    setDaftarRujukan((sebelumnya) => ({
      ...sebelumnya,
      [kejadian.id]: ubah(sebelumnya[kejadian.id] ?? RUJUKAN_KOSONG),
    }))
  }

  const bukaPengingat = (kejadian: Kejadian) => buka({ tipe: "kejadian", kejadian })

  const tutupPengingat = (kejadian: Kejadian) => {
    setBunyi((sebelumnya) => sebelumnya.filter((id) => id !== kejadian.id))
    window.setTimeout(
      () => (bunyiRef.current ?? wilayahRef.current)?.focus({ preventScroll: true }),
      0,
    )
  }

  const ubahAktif = (seri: MeetingSeries, aktif: boolean) =>
    terapkan(simpanSeri(rangkaian, { ...seri, aktif }), pengecualian, {
      tone: "success",
      letak: "rangkaian",
      judul: aktif ? "Rangkaian diaktifkan kembali" : "Rangkaian dinonaktifkan",
      rincian: aktif
        ? `${seri.judul} muncul lagi di kalender dan ekspor ICS.`
        : `${seri.judul} tidak tampil di kalender dan ekspor ICS. Jadwal dan pengecualiannya tetap tersimpan.`,
    })

  const urungkan = () => {
    if (!pesan?.snapshot) return
    setRangkaian(pesan.snapshot.rangkaian)
    setPengecualian(pesan.snapshot.pengecualian)
    setPesan({
      tone: "info",
      letak: pesan.letak,
      judul: "Perubahan diurungkan",
      rincian: "Jadwal kembali seperti sebelum perubahan terakhir.",
    })
    window.setTimeout(fokusPemicu, 0)
  }

  const ekspor = () => {
    catatPemicu()
    const nama = `kolaris-ops-jadwal-${HARI_INI}.ics`
    const isi = bangunIcs(rangkaian, pengecualian, sekarang)
    const alamat = URL.createObjectURL(
      new Blob([isi], { type: "text/calendar;charset=utf-8" }),
    )
    const tautan = document.createElement("a")
    tautan.href = alamat
    tautan.download = nama
    document.body.append(tautan)
    tautan.click()
    tautan.remove()
    window.setTimeout(() => URL.revokeObjectURL(alamat), 1000)

    const jumlah = ringkasIcs(rangkaian, pengecualian)
    setPesanEkspor({
      rincian: `${nama}: ${jumlah.rangkaian} rangkaian aktif, ${jumlah.sekali} rapat sekali, ${jumlah.pengecualian} pengecualian, zona waktu Asia/Jakarta (WIB). Ini salinan jadwal pada ${formatTanggalJam(sekarang)}; perubahan setelahnya tidak ikut ter-update di Apple Calendar.`,
    })
  }

  const seriDi = (id: string) => rangkaian.find((seri) => seri.id === id)

  let isi: React.ReactNode = null
  if (dialog) {
    switch (dialog.tipe) {
      case "kejadian": {
        const { kejadian } = dialog
        isi = (
          <IsiDetailKejadian
            kejadian={kejadian}
            rujukan={daftarRujukan[kejadian.id]}
            sekarang={sekarang}
            onEdit={() =>
              buka({
                tipe: kejadian.versi.pola.tipe === "sekali" ? "form-kejadian" : "lingkup",
                kejadian,
              })
            }
            onBatal={() => buka({ tipe: "batal", kejadian })}
            onKembalikan={dalamDialog(() =>
              kembalikan(
                kejadian,
                kejadian.versi.pola.tipe === "sekali"
                  ? "Rapat kembali ke jadwal awal"
                  : "Pertemuan kembali ke jadwal rangkaian",
              ),
            )}
            onPulihkan={dalamDialog(() => pulihkan(kejadian))}
            onUbahRujukan={(ubah) => ubahRujukan(kejadian, ubah)}
          />
        )
        break
      }
      case "lingkup": {
        const { kejadian } = dialog
        isi = (
          <IsiLingkup
            kejadian={kejadian}
            onLanjut={(lingkup) =>
              buka(
                lingkup === "kejadian"
                  ? { tipe: "form-kejadian", kejadian }
                  : { tipe: "form-seri", seriId: kejadian.serieId },
              )
            }
            onBatal={tutup}
          />
        )
        break
      }
      case "form-kejadian": {
        const { kejadian } = dialog
        isi = (
          <IsiFormKejadian
            kejadian={kejadian}
            sekarang={sekarang}
            onSimpan={(perubahan) => simpanKejadian(kejadian, perubahan)}
            onBatal={tutup}
          />
        )
        break
      }
      case "batal": {
        const { kejadian } = dialog
        const jadwal = `${formatHariTanggal(kejadian.mulai)}, ${labelRentangJam(kejadian)}`
        isi = (
          <IsiKonfirmasi
            judul={`Batalkan ${kejadian.judul}?`}
            uraian={
              kejadian.versi.pola.tipe === "sekali"
                ? `Hanya rapat ${jadwal} yang dibatalkan. Rapat lain tidak berubah. Pembatalan bisa diurungkan setelahnya.`
                : `Hanya pertemuan ${jadwal} yang dibatalkan. Pertemuan berikutnya dalam rangkaian tetap berjalan. Pembatalan bisa diurungkan setelahnya.`
            }
            labelAman="Pertahankan pertemuan"
            labelDestruktif="Batalkan pertemuan"
            onAman={tutup}
            onSetuju={dalamDialog(() => batalkan(kejadian))}
          />
        )
        break
      }
      case "seri": {
        const seri = seriDi(dialog.seriId)
        isi = seri ? (
          <IsiDetailSeri
            seri={seri}
            pengecualian={pengecualian}
            hariIni={HARI_INI}
            onEdit={() => buka({ tipe: "form-seri", seriId: seri.id })}
            onNonaktifkan={() => buka({ tipe: "nonaktif", seriId: seri.id })}
            onAktifkan={dalamDialog(() => ubahAktif(seri, true))}
          />
        ) : null
        break
      }
      case "form-seri": {
        const seri = seriDi(dialog.seriId)
        isi = seri ? (
          <IsiFormSeri
            seri={seri}
            pengecualian={pengecualian}
            sekarang={sekarang}
            onSimpan={(nilai) => simpanFormSeri(seri, nilai)}
            onBatal={tutup}
          />
        ) : null
        break
      }
      case "baru": {
        isi = (
          <IsiFormSeri
            seri={null}
            sekali={dialog.sekali}
            pengecualian={[]}
            sekarang={sekarang}
            kotorRef={kotorRef}
            onSimpan={tambahRapat}
            onBatal={mintaTutup}
          />
        )
        break
      }
      case "nonaktif": {
        const seri = seriDi(dialog.seriId)
        isi = seri ? (
          <IsiKonfirmasi
            judul={`Nonaktifkan ${seri.judul}?`}
            uraian="Semua pertemuan dalam rangkaian ini hilang dari kalender, agenda, pengingat, dan ekspor ICS. Jadwal dan pengecualiannya tetap tersimpan; rangkaian bisa diaktifkan kembali."
            labelAman="Pertahankan aktif"
            labelDestruktif="Nonaktifkan"
            onAman={tutup}
            onSetuju={dalamDialog(() => ubahAktif(seri, false))}
          />
        ) : null
        break
      }
    }
  }

  if (dialog) isiTerakhirRef.current = isi

  const sempit = tampilan?.tipe === "batal" || tampilan?.tipe === "nonaktif"

  const kabar = pesan ? (
    <Notice
      ref={pesanRef}
      className="scroll-my-4"
      tone={pesan.tone}
      title={pesan.judul}
      onDismiss={() => {
        setPesan(null)
        window.setTimeout(fokusPemicu, 0)
      }}
      action={
        pesan.snapshot ? (
          <Button type="button" size="sm" variant="outline" onClick={urungkan}>
            Urungkan
          </Button>
        ) : undefined
      }
    >
      {pesan.rincian}
    </Notice>
  ) : null

  const kabarEkspor = pesanEkspor ? (
    <Notice
      ref={eksporRef}
      className="scroll-my-4"
      tone="success"
      title="Berkas ICS dibuat"
      onDismiss={() => {
        setPesanEkspor(null)
        window.setTimeout(fokusPemicu, 0)
      }}
    >
      {pesanEkspor.rincian}
    </Notice>
  ) : null

  return (
    <div className={cn("flex flex-col gap-grid", kejadianBunyi.length > 0 && "pb-72")}>
      <PengingatBunyi
        kejadian={kejadianBunyi}
        daftarRef={bunyiRef}
        onBuka={bukaPengingat}
        onTutup={tutupPengingat}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => buka({ tipe: "baru", sekali: false })}>
          Tambah rangkaian
        </Button>
        <Button type="button" onClick={() => buka({ tipe: "baru", sekali: true })}>
          Tambah rapat sekali
        </Button>
      </div>
      {kabarEkspor}
      {pesan?.letak !== "rangkaian" ? kabar : null}

      {kosong ? (
        <DataState
          kind="kosong"
          title="Belum ada jadwal aktif"
          description="Template rapat belum aktif sampai Ari mengonfirmasi jam dan polanya. Konfirmasi satu template untuk mengisi kalender, agenda, dan pengingat."
          action={
            kandidat ? (
              <Button
                type="button"
                onClick={() => buka({ tipe: "form-seri", seriId: kandidat.id })}
              >
                Konfirmasi jadwal {kandidat.judul}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {belumDikonfirmasi.length > 0 ? (
            <Notice
              tone="info"
              title={`${belumDikonfirmasi.length} template belum aktif`}
            >
              <p>Template aktif setelah Ari mengonfirmasi jam dan polanya.</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {belumDikonfirmasi.map((seri) => (
                  <li
                    key={seri.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1"
                  >
                    <span className="min-w-0 flex-1 font-medium">{seri.judul}</span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      className="bg-card"
                      aria-label={`Konfirmasi jadwal ${seri.judul}`}
                      onClick={() => buka({ tipe: "form-seri", seriId: seri.id })}
                    >
                      Konfirmasi jadwal
                    </Button>
                  </li>
                ))}
              </ul>
            </Notice>
          ) : null}
          <KalenderMingguan
            minggu={minggu}
            hariIni={HARI_INI}
            sekarang={sekarang}
            kejadian={kejadianMinggu}
            terakhirDikonfirmasi={terakhirDikonfirmasi}
            wilayahRef={wilayahRef}
            onBuka={(kejadian) => buka({ tipe: "kejadian", kejadian })}
            onPulihkan={pulihkan}
            onSebelumnya={() => setMinggu((sebelumnya) => geserMinggu(sebelumnya, -1))}
            onBerikutnya={() => setMinggu((sebelumnya) => geserMinggu(sebelumnya, 1))}
            onHariIni={() => setMinggu(MINGGU_INI)}
            onEkspor={ekspor}
          />
          <AgendaTabel
            kejadian={kejadianAgenda}
            hariIni={HARI_INI}
            onBuka={(kejadian) => buka({ tipe: "kejadian", kejadian })}
          />
          <PengingatCard pengingat={pengingat} sekarang={sekarang} index={1} />
        </>
      )}

      {pesan?.letak === "rangkaian" ? kabar : null}
      <RangkaianTabel
        rangkaian={rutin}
        pengecualian={pengecualian}
        hariIni={HARI_INI}
        onBuka={(seri) => buka({ tipe: "seri", seriId: seri.id })}
      />

      <Dialog
        open={dialog !== null}
        onOpenChange={(terbuka) => {
          if (!terbuka) mintaTutup()
        }}
      >
        <DialogContent
          className={cn(
            "max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl",
            sempit && "sm:max-w-md",
          )}
          onCloseAutoFocus={kembalikanFokus}
          onInteractOutside={(event) => {
            if (
              dialog?.tipe === "form-kejadian" ||
              dialog?.tipe === "form-seri" ||
              dialog?.tipe === "baru"
            ) {
              event.preventDefault()
            }
          }}
        >
          {dialog ? isi : isiTerakhirRef.current}
        </DialogContent>
        <Dialog open={konfirmasiBuang} onOpenChange={setKonfirmasiBuang}>
          <DialogContent
            showCloseButton={false}
            className="sm:max-w-md"
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              if (dialogRef.current !== null && terakhirFormRef.current?.isConnected) {
                terakhirFormRef.current.focus()
              }
            }}
          >
            <DialogHeader>
              <DialogTitle>Buang isian?</DialogTitle>
              <DialogDescription>
                Isian yang sudah diketik belum disimpan dan akan hilang.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                autoFocus
                onClick={() => setKonfirmasiBuang(false)}
              >
                Lanjut mengisi
              </Button>
              <Button type="button" variant="destructive" onClick={tutup}>
                Buang isian
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Dialog>
    </div>
  )
}
