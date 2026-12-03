import * as React from "react"
import { SEKARANG, HARI_INI } from "@/fixtures/clock"
import { dataLaporanLive, laporanAwal, momTerakhir } from "@/fixtures/reports"
import { DataState, Notice, SectionHeading } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  buangDraf,
  finalkanLaporan,
  laporanBaru,
  mulaiKoreksi,
  periodeDiBaseline,
  periodeLaporan,
  revisiTerbaru,
  ringkasLaporan,
  type DrafLaporan,
  type Laporan,
} from "@/lib/laporan"
import BahanMonthly from "./BahanMonthly"
import DaftarLaporan from "./DaftarLaporan"
import DetailFinal from "./DetailFinal"
import EditorDraf from "./EditorDraf"

interface Lokasi {
  id: string | null
  revisi: number | null
}

interface Pesan {
  tone: "success" | "info"
  title: string
  isi: string
}

type TargetFokus = "detail" | "daftar" | null

function bacaLokasi(): Lokasi {
  const param = new URLSearchParams(window.location.search)
  const revisi = Number(param.get("revisi"))
  return {
    id: param.get("id") || null,
    revisi: Number.isInteger(revisi) && revisi > 0 ? revisi : null,
  }
}

function urlUntuk(lokasi: Lokasi): string {
  const param = new URLSearchParams()
  if (lokasi.id) param.set("id", lokasi.id)
  if (lokasi.id && lokasi.revisi) param.set("revisi", String(lokasi.revisi))
  const query = param.toString()
  return `${window.location.pathname}${query ? `?${query}` : ""}`
}

export default function LaporanPage() {
  const [daftar, setDaftar] = React.useState<Laporan[]>(() => [...laporanAwal])
  const [lokasi, setLokasi] = React.useState<Lokasi>({ id: null, revisi: null })
  const [menyunting, setMenyunting] = React.useState(false)
  const [langkah, setLangkah] = React.useState(1)
  const [pesan, setPesan] = React.useState<Pesan | null>(null)

  const detailRef = React.useRef<HTMLHeadingElement>(null)
  const daftarRef = React.useRef<HTMLHeadingElement>(null)
  const daftarWadahRef = React.useRef<HTMLDivElement>(null)
  const fokus = React.useRef<TargetFokus>(null)
  const idTerakhir = React.useRef<string | null>(null)

  React.useEffect(() => {
    setLokasi(bacaLokasi())
    const saatPopState = () => {
      const baru = bacaLokasi()
      fokus.current = baru.id ? "detail" : "daftar"
      setMenyunting(false)
      setLangkah(1)
      setPesan(null)
      setLokasi(baru)
    }
    window.addEventListener("popstate", saatPopState)
    return () => window.removeEventListener("popstate", saatPopState)
  }, [])

  const laporan = lokasi.id ? daftar.find((l) => l.id === lokasi.id) : undefined
  const tampilDetail = lokasi.id !== null
  const tampilEditor =
    laporan?.draf != null && (laporan.revisi.length === 0 || menyunting)

  if (lokasi.id) idTerakhir.current = lokasi.id

  React.useEffect(() => {
    const target = fokus.current
    fokus.current = null
    if (target === "detail") {
      detailRef.current?.focus()
    } else if (target === "daftar") {
      const tombol = [
        ...(daftarWadahRef.current?.querySelectorAll<HTMLButtonElement>(
          "button[data-row-open]",
        ) ?? []),
      ].find((b) => idTerakhir.current && b.textContent?.includes(idTerakhir.current))
      ;(tombol ?? daftarRef.current)?.focus()
    }
  }, [lokasi, menyunting, langkah])

  const pindah = (baru: Lokasi, opsi: { sunting?: boolean; langkah?: number } = {}) => {
    window.history.pushState(null, "", urlUntuk(baru))
    fokus.current = baru.id ? "detail" : "daftar"
    setMenyunting(opsi.sunting ?? false)
    setLangkah(opsi.langkah ?? 1)
    setPesan(null)
    setLokasi(baru)
  }

  const buka = (id: string) => pindah({ id, revisi: null })
  const kembali = () => pindah({ id: null, revisi: null })

  const ganti = (id: string, perbarui: (l: Laporan) => Laporan) =>
    setDaftar((sekarang) => sekarang.map((l) => (l.id === id ? perbarui(l) : l)))

  const ubahDraf = (draf: DrafLaporan) => {
    ganti(draf.id, (l) => ({ ...l, draf }))
  }

  const drafBaru = () => {
    const baru = laporanBaru(daftar, dataLaporanLive, SEKARANG, HARI_INI)
    setDaftar((sekarang) => [baru, ...sekarang])
    pindah({ id: baru.id, revisi: null })
    const berbaseline = periodeDiBaseline(periodeLaporan(baru), dataLaporanLive)
    setPesan({
      tone: "success",
      title: `Draf ${baru.id} dibuat`,
      isi: `Atur periode di langkah 1, lalu lengkapi narasi dan pilih item untuk Holding.${berbaseline ? "" : " Baseline komitmen belum tersedia untuk periode ini, jadi progres per proyek tampil sebagai belum tersedia."}`,
    })
  }

  const finalkan = (id: string) => {
    const sudah = daftar.find((l) => l.id === id)
    if (!sudah) return
    const hasil = finalkanLaporan(sudah, SEKARANG)
    const revisi = revisiTerbaru(hasil)?.revisi
    ganti(id, () => hasil)
    window.history.replaceState(null, "", urlUntuk({ id, revisi: null }))
    fokus.current = "detail"
    setMenyunting(false)
    setLangkah(1)
    setLokasi({ id, revisi: null })
    setPesan({
      tone: "success",
      title: `Laporan ${id} difinalisasi sebagai revisi ${revisi}`,
      isi: "Snapshot terkunci dan tidak berubah walau data sumber berubah. Koreksi dibuat lewat Buat revisi.",
    })
  }

  const buatRevisi = (id: string) => {
    const sudah = daftar.find((l) => l.id === id)
    if (!sudah) return
    const hasil = mulaiKoreksi(sudah, SEKARANG)
    ganti(id, () => hasil)
    window.history.replaceState(null, "", urlUntuk({ id, revisi: null }))
    fokus.current = "detail"
    setMenyunting(true)
    setLangkah(1)
    setLokasi({ id, revisi: null })
    setPesan({
      tone: "success",
      title: `Draf revisi ${hasil.draf?.revisi} dibuat`,
      isi: `Isinya disalin dari revisi ${hasil.draf?.dasarRevisi}, yang tetap bisa dibaca. Ubah yang perlu dikoreksi, lalu finalisasi.`,
    })
  }

  const buang = (id: string) => {
    const sudah = daftar.find((l) => l.id === id)
    if (!sudah?.draf) return
    const nomor = sudah.draf.revisi
    const hasil = buangDraf(sudah)
    setMenyunting(false)
    setLangkah(1)
    if (hasil === null) {
      setDaftar((sekarang) => sekarang.filter((l) => l.id !== id))
      window.history.replaceState(null, "", urlUntuk({ id: null, revisi: null }))
      fokus.current = "daftar"
      setLokasi({ id: null, revisi: null })
      setPesan({
        tone: "success",
        title: `Draf ${id} dibuang`,
        isi: "Laporan ini belum punya revisi final, jadi dihapus dari daftar.",
      })
      return
    }
    ganti(id, () => hasil)
    window.history.replaceState(null, "", urlUntuk({ id, revisi: null }))
    fokus.current = "detail"
    setLokasi({ id, revisi: null })
    setPesan({
      tone: "success",
      title: `Draf revisi ${nomor} dibuang`,
      isi: `Revisi ${revisiTerbaru(hasil)?.revisi} tetap seperti semula dan bisa dibaca.`,
    })
  }

  const lanjutkanDraf = () => {
    fokus.current = "detail"
    setMenyunting(true)
    setLangkah(1)
    setPesan(null)
  }

  const pilihRevisi = (revisi: number) => {
    if (!lokasi.id) return
    const baru = { id: lokasi.id, revisi }
    window.history.pushState(null, "", urlUntuk(baru))
    fokus.current = "detail"
    setLokasi(baru)
  }

  const tutupPesan = () => {
    setPesan(null)
    ;(tampilDetail ? detailRef.current : daftarRef.current)?.focus()
  }

  const data = React.useMemo(
    () => daftar.map(ringkasLaporan).sort((a, b) => b.mulai.localeCompare(a.mulai)),
    [daftar],
  )

  return (
    <div className="flex flex-col gap-grid">
      {pesan ? (
        <Notice tone={pesan.tone} title={pesan.title} onDismiss={tutupPesan}>
          {pesan.isi}
        </Notice>
      ) : null}

      <div hidden={tampilDetail} ref={daftarWadahRef} className="flex flex-col gap-grid">
        <section aria-labelledby="judul-daftar" className="flex flex-col gap-3">
          <SectionHeading
            id="judul-daftar"
            title="Laporan mingguan"
            description="Buka laporan untuk membaca, menyusun, atau membuat revisi."
            headingRef={daftarRef}
            focusable
          />
          <DaftarLaporan data={data} onBuka={buka} onDrafBaru={drafBaru} />
        </section>
        <BahanMonthly
          laporan={daftar}
          live={dataLaporanLive}
          hariIni={HARI_INI}
          mom={momTerakhir}
          onBuka={buka}
        />
      </div>

      {tampilDetail && !laporan ? (
        <DataState
          kind="kosong"
          title="Laporan tidak ditemukan"
          description={`Tidak ada laporan dengan ID ${lokasi.id}. Mungkin tautannya salah atau laporan belum dibuat.`}
          action={
            <Button type="button" variant="outline" onClick={kembali}>
              Kembali ke daftar laporan
            </Button>
          }
        />
      ) : null}

      {laporan && tampilEditor ? (
        <EditorDraf
          key={laporan.id}
          laporan={laporan}
          semua={daftar}
          live={dataLaporanLive}
          langkah={langkah}
          onLangkah={setLangkah}
          onUbah={ubahDraf}
          onFinalkan={() => finalkan(laporan.id)}
          onBuang={() => buang(laporan.id)}
          onKembali={kembali}
          headingRef={detailRef}
        />
      ) : null}

      {laporan && !tampilEditor && revisiTerbaru(laporan) ? (
        <DetailFinal
          laporan={laporan}
          revisiDipilih={lokasi.revisi}
          onPilihRevisi={pilihRevisi}
          onBuatRevisi={() => buatRevisi(laporan.id)}
          onLanjutkanDraf={lanjutkanDraf}
          onKembali={kembali}
          headingRef={detailRef}
        />
      ) : null}
    </div>
  )
}
