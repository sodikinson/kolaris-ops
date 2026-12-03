import * as React from "react"
import { CountTabs, Notice, type NoticeTone } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import type {
  BerkasVault,
  CatatanTerindeks,
  Dokumen,
} from "@/fixtures/documents"
import {
  hapusVersi,
  terapkanKegagalan,
  versiTerbaru,
  type PilihanKonflik,
} from "@/lib/dokumen"
import { formatTanggalJam } from "@/lib/format"
import type { KegagalanViewer } from "@/lib/viewer"
import { DetailCatatan } from "./DetailCatatan"
import { DetailDokumen, type HasilHapusVersi } from "./DetailDokumen"
import { ImporDokumen, type HasilImpor } from "./ImporDokumen"
import { KonflikCatatan } from "./KonflikCatatan"
import { susunCatatan, TabCatatan } from "./TabCatatan"
import { TabDokumen } from "./TabDokumen"
import { useVault } from "./useVault"

type Tab = "dokumen" | "catatan"

type Layar =
  | { jenis: "detail"; id: string }
  | { jenis: "impor" }
  | { jenis: "catatan"; id: string }
  | { jenis: "konflik"; path: string; ringkasan?: string }

interface Pemberitahuan {
  kunci: number
  tone: NoticeTone
  judul: string
  rincian: string
  aksi?: { label: string; jalankan: () => void }
}

interface Props {
  awalDokumen: Dokumen[]
  awalIndeks: CatatanTerindeks[]
  awalDisk: BerkasVault[]
  diindeksPada: string
  sekarang: string
  hariIni: string
}

const ukuranDialog: Record<Layar["jenis"], string> = {
  detail:
    "sm:max-w-[min(64rem,calc(100%-4rem))] max-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto",
  impor:
    "sm:max-w-2xl max-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto",
  catatan:
    "sm:max-w-3xl max-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto",
  konflik:
    "sm:max-w-[min(60rem,calc(100%-4rem))] max-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto",
}

const tampak = (elemen: HTMLElement | null | undefined): elemen is HTMLElement =>
  !!elemen && elemen.isConnected && elemen.getClientRects().length > 0

const sertakanRingkasan = (rincian: string, ringkasan?: string) =>
  ringkasan ? `${rincian} Hasil pemindaian: ${ringkasan}` : rincian

function tulisUrl({ tab, id }: { tab?: Tab; id?: string | null }) {
  const url = new URL(window.location.href)
  if (tab === "catatan") url.searchParams.set("tab", "catatan")
  else if (tab === "dokumen") url.searchParams.delete("tab")
  if (id === null) url.searchParams.delete("id")
  else if (id) url.searchParams.set("id", id)
  if (url.search !== window.location.search) window.history.replaceState(null, "", url)
}

export default function DokumenPage({
  awalDokumen,
  awalIndeks,
  awalDisk,
  diindeksPada,
  sekarang,
  hariIni,
}: Props) {
  const [dokumen, setDokumen] = React.useState<Dokumen[]>(awalDokumen)
  const [tab, setTab] = React.useState<Tab>("dokumen")
  const [layar, setLayar] = React.useState<Layar | null>(null)
  const [notice, setNotice] = React.useState<Pemberitahuan | null>(null)
  const [buangImpor, setBuangImpor] = React.useState(false)

  const vault = useVault(
    { indeks: awalIndeks, disk: awalDisk, diindeksPada },
    sekarang,
  )
  const catatan = React.useMemo(
    () => susunCatatan(vault.indeks, vault.konflik, vault.hilang),
    [vault.indeks, vault.konflik, vault.hilang],
  )

  const rootRef = React.useRef<HTMLDivElement>(null)
  const tabsRef = React.useRef<HTMLDivElement>(null)
  const pemicuRef = React.useRef<HTMLElement | null>(null)
  const asalCatatanRef = React.useRef<string | null>(null)
  const fokusRef = React.useRef<string | null>(null)
  const imporKotorRef = React.useRef(false)
  const fokusImporRef = React.useRef<HTMLElement | null>(null)
  const kunciRef = React.useRef(0)
  const dokumenRef = React.useRef(dokumen)
  dokumenRef.current = dokumen
  const layarTerakhir = React.useRef<Layar | null>(null)
  if (layar) layarTerakhir.current = layar
  const layarRef = React.useRef(layar)
  layarRef.current = layar
  const terbukaSaatKlikRef = React.useRef(false)

  React.useEffect(() => {
    const catat = () => {
      terbukaSaatKlikRef.current = layarRef.current !== null
    }
    document.addEventListener("pointerdown", catat, true)
    return () => document.removeEventListener("pointerdown", catat, true)
  }, [])

  const beritahu = React.useCallback(
    (
      tone: NoticeTone,
      judul: string,
      rincian: string,
      aksi?: Pemberitahuan["aksi"],
    ) => setNotice({ kunci: ++kunciRef.current, tone, judul, rincian, aksi }),
    [],
  )

  React.useEffect(() => {
    const baca = () => {
      const params = new URLSearchParams(window.location.search)
      setTab(params.get("tab") === "catatan" ? "catatan" : "dokumen")
      const id = params.get("id")
      if (!id) {
        setLayar(null)
        return
      }
      pemicuRef.current = null
      asalCatatanRef.current = null
      if (dokumenRef.current.some((d) => d.id === id)) {
        setLayar({ jenis: "detail", id })
      } else {
        setLayar(null)
        beritahu(
          "warning",
          "Dokumen tidak ditemukan",
          `Tidak ada dokumen dengan id ${id.slice(0, 40)}. Pilih dokumen dari daftar di bawah.`,
        )
      }
    }
    baca()
    window.addEventListener("popstate", baca)
    return () => window.removeEventListener("popstate", baca)
  }, [beritahu])

  const fokusTab = () =>
    tabsRef.current
      ?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
      ?.focus()

  const fokusSetelahTutup = () => {
    const selektor = fokusRef.current
    const asal = asalCatatanRef.current
    fokusRef.current = null
    asalCatatanRef.current = null
    const cari = (pilih: string) => rootRef.current?.querySelector<HTMLElement>(pilih)
    const target = [
      selektor ? cari(selektor)?.closest<HTMLElement>("button") : null,
      pemicuRef.current,
      asal ? cari(`[data-catatan-id="${asal}"]`) : null,
    ].find(tampak)
    if (target) target.focus()
    else fokusTab()
  }

  const tutup = (selektorFokus?: string) => {
    fokusRef.current = selektorFokus ?? null
    imporKotorRef.current = false
    setBuangImpor(false)
    setLayar(null)
    tulisUrl({ id: null })
  }

  const mintaTutup = () => {
    if (layar?.jenis === "impor" && imporKotorRef.current) {
      fokusImporRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setBuangImpor(true)
      return
    }
    const idCatatan =
      layar?.jenis === "catatan"
        ? layar.id
        : layar?.jenis === "konflik"
          ? catatan.find((c) => c.path === layar.path)?.id
          : undefined
    tutup(
      layar?.jenis === "detail"
        ? `[data-dokumen-id="${layar.id}"]`
        : idCatatan
          ? `[data-catatan-id="${idCatatan}"]`
          : undefined,
    )
  }

  const pilihTab = (baru: string) => {
    const nilai: Tab = baru === "catatan" ? "catatan" : "dokumen"
    if (nilai === tab) return
    setTab(nilai)
    tulisUrl({ tab: nilai, id: null })
  }

  const bukaDetail = (id: string, pemicu: HTMLElement | null, asalCatatan?: string) => {
    pemicuRef.current = pemicu
    asalCatatanRef.current = asalCatatan ?? null
    setLayar({ jenis: "detail", id })
    tulisUrl({ id })
  }

  const bukaImpor = (pemicu: HTMLElement) => {
    pemicuRef.current = pemicu
    imporKotorRef.current = false
    setLayar({ jenis: "impor" })
  }

  const saatImporSelesai = ({ jenis, dokumen: hasil, berkas }: HasilImpor) => {
    setDokumen((lama) =>
      jenis === "baru"
        ? [...lama, hasil]
        : lama.map((d) => (d.id === hasil.id ? hasil : d)),
    )
    const versi = versiTerbaru(hasil)
    beritahu(
      "success",
      jenis === "baru" ? "Dokumen diimpor" : `Versi ${versi.nomor} disimpan`,
      `${hasil.judul} (${berkas.namaFile}) tercatat dengan path arsip ${versi.pathArsip}. Salinan ke arsip terkelola dibuat server lokal pada tahap berikutnya; sekarang file hanya bisa dilihat selama sesi ini.`,
      {
        label: "Buka dokumen",
        jalankan: () =>
          bukaDetail(
            hasil.id,
            document.activeElement instanceof HTMLElement ? document.activeElement : null,
          ),
      },
    )
    tutup(`[data-dokumen-id="${hasil.id}"]`)
    setTab("dokumen")
    tulisUrl({ tab: "dokumen", id: null })
  }

  const saatHapusVersi = (id: string, nomor: number): HasilHapusVersi => {
    const sasaran = dokumenRef.current.find((d) => d.id === id)
    if (!sasaran) return { ok: false, alasan: "Dokumen tidak ditemukan." }
    const hasil = hapusVersi(sasaran, nomor)
    if (!hasil.ok) return hasil
    const versi = sasaran.versi.find((v) => v.nomor === nomor)
    if (versi?.src.startsWith("blob:")) URL.revokeObjectURL(versi.src)
    setDokumen((lama) => lama.map((d) => (d.id === id ? hasil.dokumen : d)))
    return { ok: true, jumlahVersi: hasil.dokumen.versi.length }
  }

  const saatKegagalan = (id: string, nomor: number, kegagalan: KegagalanViewer) =>
    setDokumen((lama) =>
      lama.map((d) => (d.id === id ? terapkanKegagalan(d, nomor, kegagalan) : d)),
    )

  const segarkan = async (pemicu: HTMLElement) => {
    pemicuRef.current = pemicu
    const hasil = await vault.segarkan()
    const bagian = [
      hasil.baru > 0 ? `${hasil.baru} catatan baru diindeks` : null,
      hasil.hilang.length > 0 ? `${hasil.hilang.length} file tidak ada di folder` : null,
      `${hasil.sama} tidak berubah`,
    ].filter(Boolean)
    const ringkasan = `${bagian.join(", ")}. Dipindai ${formatTanggalJam(sekarang)}.`
    if (hasil.berubah.length > 0) {
      beritahu("info", "Folder catatan sudah dipindai", ringkasan)
      setLayar({ jenis: "konflik", path: hasil.berubah[0]!, ringkasan })
    } else {
      beritahu(
        "success",
        "Folder catatan sudah disegarkan",
        ringkasan,
      )
      requestAnimationFrame(() => pemicu.focus())
    }
  }

  const tinjauKonflik = (pemicu: HTMLElement | null, pathCatatan?: string) => {
    const path =
      pathCatatan && vault.konflik.includes(pathCatatan) ? pathCatatan : vault.konflik[0]
    if (!path) return
    pemicuRef.current = pemicu
    setLayar({ jenis: "konflik", path })
  }

  const pilihKonflik = (path: string, pilihan: PilihanKonflik, ringkasan?: string) => {
    const judul = catatan.find((c) => c.path === path)
    const nama = judul?.urai.ok ? judul.urai.catatan.judul : path
    vault.selesaikan(path, pilihan)
    beritahu(
      "success",
      pilihan === "pakai-folder"
        ? "Indeks diperbarui dari folder"
        : "File di folder ditimpa dengan versi aplikasi",
      sertakanRingkasan(
        pilihan === "pakai-folder"
          ? `${nama} sekarang memakai isi file di folder. Tidak ada file yang ditimpa.`
          : `${nama}: perubahan dari editor lain pada ${path} tidak lagi ada di folder.`,
        ringkasan,
      ),
    )
    tutup(judul ? `[data-catatan-id="${judul.id}"]` : undefined)
  }

  const kunciAktif = layar ?? layarTerakhir.current
  const dokumenAktif =
    kunciAktif?.jenis === "detail"
      ? (dokumen.find((d) => d.id === kunciAktif.id) ?? null)
      : null
  const catatanAktif =
    kunciAktif?.jenis === "catatan"
      ? (catatan.find((c) => c.id === kunciAktif.id) ?? null)
      : null
  const konflikAktif =
    kunciAktif?.jenis === "konflik"
      ? (catatan.find((c) => c.path === kunciAktif.path) ?? null)
      : null
  const isiDisk =
    kunciAktif?.jenis === "konflik"
      ? (vault.disk.find((b) => b.path === kunciAktif.path)?.isi ?? null)
      : null

  return (
    <div ref={rootRef} className="flex flex-col gap-grid">
      {notice ? (
        <Notice
          key={notice.kunci}
          tone={notice.tone}
          title={notice.judul}
          action={
            notice.aksi ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={notice.aksi.jalankan}
              >
                {notice.aksi.label}
              </Button>
            ) : undefined
          }
          onDismiss={() => {
            setNotice(null)
            fokusTab()
          }}
        >
          {notice.rincian}
        </Notice>
      ) : null}

      <Tabs value={tab} onValueChange={pilihTab} className="gap-grid">
        <CountTabs
          ariaLabel="Bagian Dokumen"
          listRef={tabsRef}
          items={[
            { value: "dokumen", label: "Dokumen", count: dokumen.length },
            { value: "catatan", label: "MoM & keputusan", count: catatan.length },
          ]}
        />

        <TabsContent value="dokumen" forceMount hidden={tab !== "dokumen"}>
          <TabDokumen
            dokumen={dokumen}
            saatBuka={(d) =>
              bukaDetail(
                d.id,
                document.activeElement instanceof HTMLElement
                  ? document.activeElement
                  : null,
              )
            }
            saatImpor={bukaImpor}
          />
        </TabsContent>

        <TabsContent value="catatan" forceMount hidden={tab !== "catatan"}>
          <TabCatatan
            catatan={catatan}
            diindeksPada={vault.diindeksPada}
            sudahDipindai={vault.sudahDipindai}
            memindai={vault.memindai}
            jumlahKonflik={vault.konflik.length}
            saatSegarkan={(pemicu) => void segarkan(pemicu)}
            saatBuka={(id, pemicu) => {
              pemicuRef.current = pemicu
              setLayar({ jenis: "catatan", id })
            }}
            saatTinjauKonflik={tinjauKonflik}
          />
        </TabsContent>
      </Tabs>

      <Dialog
        open={layar !== null}
        onOpenChange={(buka) => {
          if (!buka) mintaTutup()
        }}
      >
        <DialogContent
          className={kunciAktif ? ukuranDialog[kunciAktif.jenis] : undefined}
          onPointerDownOutside={(event) => {
            // Radix keeps a closing dialog mounted for its exit animation and reports
            // the click after our handlers ran, which would close a dialog just reopened.
            if (!terbukaSaatKlikRef.current) event.preventDefault()
          }}
          onOpenAutoFocus={(event) => {
            if (kunciAktif && kunciAktif.jenis !== "impor") {
              event.preventDefault()
              if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            fokusSetelahTutup()
          }}
        >
          {kunciAktif?.jenis === "detail" && dokumenAktif ? (
            <DetailDokumen
              key={dokumenAktif.id}
              dokumen={dokumenAktif}
              saatHapusVersi={(nomor) => saatHapusVersi(dokumenAktif.id, nomor)}
              saatKegagalan={(nomor, k) => saatKegagalan(dokumenAktif.id, nomor, k)}
            />
          ) : null}

          {kunciAktif?.jenis === "impor" ? (
            <ImporDokumen
              daftar={dokumen}
              hariIni={hariIni}
              sekarang={sekarang}
              saatKotor={(kotor) => {
                imporKotorRef.current = kotor
              }}
              saatBatal={mintaTutup}
              saatBukaDokumen={(id) => bukaDetail(id, pemicuRef.current)}
              saatSelesai={saatImporSelesai}
            />
          ) : null}

          {kunciAktif?.jenis === "catatan" && catatanAktif?.urai.ok ? (
            <DetailCatatan
              catatan={catatanAktif.urai.catatan}
              path={catatanAktif.path}
              konflik={catatanAktif.status === "konflik"}
              diindeksPada={vault.diindeksPada}
              dokumen={dokumen}
              saatBukaDokumen={(id, pemicu) => bukaDetail(id, pemicu, catatanAktif.id)}
              saatTinjauKonflik={() => tinjauKonflik(pemicuRef.current, catatanAktif.path)}
            />
          ) : null}

          {kunciAktif?.jenis === "konflik" && konflikAktif && isiDisk !== null ? (
            <KonflikCatatan
              path={konflikAktif.path}
              isiAplikasi={konflikAktif.isi}
              isiFolder={isiDisk}
              diindeksPada={diindeksPada}
              saatTunda={() => {
                beritahu(
                  "info",
                  "Keputusan ditunda",
                  sertakanRingkasan(
                    "Tidak ada yang diubah. Catatan tetap ditandai sampai Anda memilih versi.",
                    kunciAktif.ringkasan,
                  ),
                )
                tutup(`[data-catatan-id="${konflikAktif.id}"]`)
              }}
              saatPilih={(pilihan) =>
                pilihKonflik(konflikAktif.path, pilihan, kunciAktif.ringkasan)
              }
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={buangImpor} onOpenChange={setBuangImpor}>
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const target = fokusImporRef.current
            if (target?.isConnected) target.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Batalkan impor?</DialogTitle>
            <DialogDescription>
              File yang dipilih dan metadata yang sudah diisi akan dibuang. File
              asli di komputer Anda tidak berubah.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBuangImpor(false)}>
              Lanjutkan impor
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => tutup()}
            >
              Buang dan tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
