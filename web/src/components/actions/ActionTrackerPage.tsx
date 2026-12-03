import * as React from "react"
import { Plus } from "lucide-react"
import {
  DataState,
  Notice,
  SourceStamp,
  type NoticeTone,
} from "@/components/data"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { GalatApi, get, send } from "@/lib/api"
import {
  buatAction,
  draftDari,
  draftKosong,
  filterRentangFollowUp,
  filterTampilan,
  gagalDari,
  gantiItem,
  hitungTampilan,
  inputDari,
  isTampilan,
  isTerlambat,
  labelTanggal,
  rentangTerbalik,
  simpanEdit,
  tampilanItem,
  tampilanMeta,
  type ActionItem,
  type DraftAction,
  type GagalAksi,
  type Orang,
  type Proyek,
  type Tampilan,
} from "@/lib/actions"
import { DetailAction, type FokusDetail } from "./DetailAction"
import { FilterTanggal, rentangDari, type NilaiTanggal } from "./FilterTanggal"
import { FormAction } from "./FormAction"
import { ArsipKonfirmasi, SelesaiForm } from "./KonfirmasiAction"
import { TampilanTabs } from "./TampilanTabs"
import { buatFacets, buatKolom } from "./kolom"

type Layar =
  | { jenis: "detail"; id: string; fokus?: FokusDetail }
  | { jenis: "form"; id: string | null }
  | { jenis: "selesai"; id: string }
  | { jenis: "arsip"; id: string }

interface Pemberitahuan {
  kunci: number
  tone: NoticeTone
  judul: string
  rincian: string
  aksi?: { label: string; jalankan: () => void }
}

const ukuranDialog: Record<Layar["jenis"], string> = {
  detail: "sm:max-w-xl",
  form: "sm:max-w-2xl",
  selesai: "sm:max-w-md",
  arsip: "sm:max-w-md",
}

const getRowId = (row: ActionItem) => row.id

function tulisUrl(
  mode: "push" | "replace",
  { tampilan, id }: { tampilan?: Tampilan; id?: string | null },
) {
  const url = new URL(window.location.href)
  if (tampilan) url.searchParams.set("tampilan", tampilan)
  if (id === null) url.searchParams.delete("id")
  else if (id) url.searchParams.set("id", id)
  const berubah = url.search !== window.location.search
  if (mode === "push" && berubah) window.history.pushState(null, "", url)
  else if (berubah) window.history.replaceState(null, "", url)
}

const urlAction = (id: string) => `/api/actions/${encodeURIComponent(id)}`

export default function ActionTrackerPage({
  awal,
  orang,
  proyek,
  hariIni,
  sekarang,
  fokusTabAwal = false,
}: {
  awal: ActionItem[]
  orang: Orang[]
  proyek: Proyek[]
  hariIni: string
  sekarang: string
  fokusTabAwal?: boolean
}) {
  // ponytail: daftar, hariIni, dan sekarang dibekukan sejak muat pertama; tab yang dibiarkan lewat tengah malam menahan "hari ini" lama sampai dimuat ulang. Upgrade: muat ulang saat visibilitychange.
  const [daftar, setDaftar] = React.useState<ActionItem[]>(awal)
  const [tampilan, setTampilan] = React.useState<Tampilan>("aktif")
  const [tanggal, setTanggal] = React.useState<NilaiTanggal>({
    dari: "",
    sampai: "",
  })
  const [layar, setLayar] = React.useState<Layar | null>(null)
  const [buang, setBuang] = React.useState<"kembali" | "tutup" | null>(null)
  const [notice, setNotice] = React.useState<Pemberitahuan | null>(null)

  const rootRef = React.useRef<HTMLDivElement>(null)
  const tabsRef = React.useRef<HTMLDivElement>(null)
  const pemicuRef = React.useRef<HTMLElement | null>(null)
  const idFokusRef = React.useRef<string | null>(null)
  const kotorRef = React.useRef(false)
  const dariRef = React.useRef<HTMLInputElement>(null)
  const fokusTabNantiRef = React.useRef(false)
  const kunciRef = React.useRef(0)
  const daftarRef = React.useRef(daftar)
  const kirimRef = React.useRef(false)
  const layarRef = React.useRef<Layar | null>(null)
  const layarTerakhir = React.useRef<Layar | null>(null)
  daftarRef.current = daftar
  layarRef.current = layar
  if (layar) layarTerakhir.current = layar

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
      const diminta = params.get("tampilan")
      setTampilan(isTampilan(diminta) ? diminta : "aktif")
      if (kotorRef.current) {
        setBuang("tutup")
        return
      }
      const id = params.get("id")
      if (!id) {
        setLayar(null)
        return
      }
      pemicuRef.current = null
      if (daftarRef.current.some((item) => item.id === id)) {
        setLayar({ jenis: "detail", id })
      } else {
        setLayar(null)
        beritahu(
          "warning",
          "Action tidak ditemukan",
          `Tidak ada action dengan id ${id.slice(0, 40)}. Pilih action dari daftar di bawah.`,
        )
      }
    }
    baca()
    window.addEventListener("popstate", baca)
    return () => window.removeEventListener("popstate", baca)
  }, [beritahu])

  const hitung = React.useMemo(
    () => hitungTampilan(daftar, hariIni),
    [daftar, hariIni],
  )
  const rentang = React.useMemo(() => rentangDari(tanggal), [tanggal])
  const rentangSah = !rentangTerbalik(rentang)
  const filterTanggalAktif =
    rentangSah && (rentang.dari !== null || rentang.sampai !== null)
  const dalamTampilan = React.useMemo(
    () => filterTampilan(daftar, tampilan, hariIni),
    [daftar, tampilan, hariIni],
  )
  const data = React.useMemo(
    () =>
      rentangSah
        ? filterRentangFollowUp(dalamTampilan, rentang)
        : dalamTampilan,
    [dalamTampilan, rentangSah, rentang],
  )
  const kolom = React.useMemo(
    () => buatKolom(hariIni, orang, proyek),
    [hariIni, orang, proyek],
  )
  const facets = React.useMemo(
    () => buatFacets(orang, proyek),
    [orang, proyek],
  )

  const fokusTab = () =>
    tabsRef.current
      ?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
      ?.focus()

  React.useEffect(() => {
    if (!fokusTabNantiRef.current) return
    fokusTabNantiRef.current = false
    fokusTab()
  }, [tampilan])

  React.useEffect(() => {
    if (fokusTabAwal) fokusTab()
  }, [])

  const fokusSetelahTutup = () => {
    const id = idFokusRef.current
    const barisItem = id
      ? rootRef.current
          ?.querySelector(`[data-aksi-id="${id}"]`)
          ?.closest("button")
      : null
    const pemicu = pemicuRef.current
    const target =
      barisItem ??
      (pemicu?.isConnected && pemicu !== document.body ? pemicu : null)
    if (target instanceof HTMLElement) target.focus()
    else fokusTab()
  }

  const pilihTampilan = (baru: Tampilan) => {
    if (baru === tampilan) return
    setTampilan(baru)
    tulisUrl("push", { tampilan: baru, id: null })
  }

  const tutupDialog = (idFokus?: string) => {
    idFokusRef.current = idFokus ?? null
    kotorRef.current = false
    setBuang(null)
    setLayar(null)
    tulisUrl("replace", { id: null })
  }

  const keDetail = (id: string, fokus?: FokusDetail) => {
    kotorRef.current = false
    setBuang(null)
    setLayar({ jenis: "detail", id, fokus })
  }

  const mintaTutup = () => {
    if (layar?.jenis === "form" && kotorRef.current) {
      setBuang("tutup")
      return
    }
    tutupDialog(layar?.id ?? undefined)
  }

  const mintaKembali = (id: string, fokus: FokusDetail) => {
    if (layar?.jenis === "form" && kotorRef.current) {
      setBuang("kembali")
      return
    }
    keDetail(id, fokus)
  }

  const bukaDetail = (item: ActionItem) => {
    pemicuRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setLayar({ jenis: "detail", id: item.id })
    tulisUrl("replace", { id: item.id })
  }

  const bukaBaru = () => {
    pemicuRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setLayar({ jenis: "form", id: null })
  }

  const lihatDi = (baru: Tampilan) => ({
    label: `Lihat di ${tampilanMeta[baru].label}`,
    jalankan: () => pilihTampilan(baru),
  })

  const segarkan = () =>
    get<{ items: ActionItem[] }>("/api/actions").then(
      (jawaban) => setDaftar(jawaban.items),
      () => undefined,
    )

  const tutupBila = (dari: Layar, idFokus?: string) => {
    if (layarRef.current === dari) tutupDialog(idFokus)
  }

  const kirim = async (
    dari: Layar,
    panggil: () => Promise<ActionItem>,
  ): Promise<{ ok: true; item: ActionItem } | GagalAksi | null> => {
    if (kirimRef.current) {
      return {
        ok: false,
        pesan: "Perubahan sebelumnya masih disimpan. Coba lagi sebentar.",
      }
    }
    kirimRef.current = true
    try {
      return { ok: true, item: await panggil() }
    } catch (galat) {
      if (galat instanceof GalatApi && [404, 409].includes(galat.status)) {
        void segarkan()
      }
      if (galat instanceof GalatApi && galat.status === 404) {
        beritahu(
          "warning",
          "Action tidak ditemukan",
          `${galat.galat} Daftar action sudah diperbarui.`,
        )
        tutupBila(dari)
        return null
      }
      const gagal = gagalDari(galat)
      if (layarRef.current !== dari) {
        beritahu("danger", "Perubahan belum tersimpan", gagal.pesan)
        return null
      }
      return gagal
    } finally {
      kirimRef.current = false
    }
  }

  const simpanForm = async (draft: DraftAction): Promise<GagalAksi | null> => {
    if (layar === null) return null
    const lama =
      layar?.jenis === "form" && layar.id
        ? daftar.find((item) => item.id === layar.id)
        : undefined
    const pilihan = { orang, proyek }
    const periksa = lama
      ? simpanEdit(lama, draft, sekarang, hariIni, pilihan)
      : buatAction(draft, daftar, sekarang, hariIni, pilihan)
    if (!periksa.ok) return periksa
    if (lama && periksa.item === lama) {
      beritahu("info", "Tidak ada perubahan", `${lama.key} tidak diubah.`)
      tutupDialog(lama.id)
      return null
    }

    const hasil = await kirim(layar, () =>
      lama
        ? send<ActionItem>(
            "PUT",
            urlAction(lama.id),
            inputDari(periksa.item, periksa.item.riwayat?.at(-1)?.catatan ?? null),
          )
        : send<ActionItem>("POST", "/api/actions", inputDari(periksa.item)),
    )
    if (hasil === null) return null
    if (!hasil.ok) return hasil

    const { item } = hasil
    const { peringatan } = periksa
    const tone = peringatan.length > 0 ? "warning" : "success"
    if (!lama) {
      setDaftar((sebelumnya) => [...sebelumnya, item])
      beritahu(
        tone,
        "Action dibuat",
        [
          `${item.key} tercatat di ${tampilanMeta[tampilanItem(item)].label}.`,
          ...peringatan,
        ].join(" "),
        { label: "Lihat detail", jalankan: () => bukaDetail(item) },
      )
    } else {
      setDaftar((sebelumnya) => gantiItem(sebelumnya, item))
      beritahu(
        tone,
        "Perubahan disimpan",
        [
          `${item.key} diperbarui; riwayat mencatat bagian yang diubah.`,
          ...peringatan,
        ].join(" "),
        { label: "Lihat detail", jalankan: () => bukaDetail(item) },
      )
    }
    tutupBila(layar, item.id)
    return null
  }

  const simpanSelesai = async (
    item: ActionItem,
    hasilTeks: string,
  ): Promise<GagalAksi | null> => {
    if (layar === null) return null
    const hasil = await kirim(layar, () =>
      send<ActionItem>("POST", `${urlAction(item.id)}/selesai`, {
        hasil: hasilTeks.trim(),
      }),
    )
    if (hasil === null) return null
    if (!hasil.ok) return hasil
    setDaftar((sebelumnya) => gantiItem(sebelumnya, hasil.item))
    beritahu(
      "success",
      "Action ditandai selesai",
      `${item.key} pindah ke Selesai. Hasil dan waktu selesai tersimpan di riwayat.`,
      lihatDi("selesai"),
    )
    tutupBila(layar, item.id)
    return null
  }

  const bukaKembaliAksi = async (
    item: ActionItem,
  ): Promise<GagalAksi | null> => {
    if (layar === null) return null
    const hasil = await kirim(layar, () =>
      send<ActionItem>("POST", `${urlAction(item.id)}/buka-kembali`),
    )
    if (hasil === null) return null
    if (!hasil.ok) return hasil
    const baru = hasil.item
    setDaftar((sebelumnya) => gantiItem(sebelumnya, baru))
    const tujuan = tampilanItem(baru)
    if (item.diarsipkan) {
      beritahu(
        "success",
        "Action dikeluarkan dari arsip",
        `${item.key} kembali ke ${tampilanMeta[tujuan].label}.`,
        lihatDi(tujuan),
      )
    } else if (isTerlambat(baru, hariIni)) {
      beritahu(
        "warning",
        "Action dibuka kembali",
        `${item.key} berstatus Terbuka, tetapi tanggal follow-up ${labelTanggal(baru.followUp)} sudah lewat. Atur ulang bila perlu.`,
        {
          label: "Edit follow-up",
          jalankan: () => {
            pemicuRef.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null
            setLayar({ jenis: "form", id: baru.id })
          },
        },
      )
    } else {
      beritahu(
        "success",
        "Action dibuka kembali",
        `${item.key} kembali ke Aktif dengan status Terbuka.`,
        lihatDi("aktif"),
      )
    }
    tutupBila(layar, item.id)
    return null
  }

  const arsipkanAksi = async (item: ActionItem): Promise<GagalAksi | null> => {
    if (layar === null) return null
    const hasil = await kirim(layar, () =>
      send<ActionItem>("POST", `${urlAction(item.id)}/arsip`),
    )
    if (hasil === null) return null
    if (!hasil.ok) return hasil
    setDaftar((sebelumnya) => gantiItem(sebelumnya, hasil.item))
    beritahu(
      "success",
      "Action diarsipkan",
      `${item.key} pindah ke Arsip. Riwayat dan hasilnya tetap tersimpan.`,
      lihatDi("arsip"),
    )
    tutupBila(layar, item.id)
    return null
  }

  const layarTampil = layar ?? layarTerakhir.current
  const itemDialog =
    layarTampil && layarTampil.id
      ? (daftar.find((item) => item.id === layarTampil.id) ?? null)
      : null
  const meta = tampilanMeta[tampilan]

  const hapusTanggal = () => {
    setTanggal({ dari: "", sampai: "" })
    dariRef.current?.focus()
  }
  const aksiKosong =
    tampilan === "aktif" ? (
      <Button size="sm" onClick={bukaBaru}>
        <Plus />
        Action baru
      </Button>
    ) : (
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          fokusTabNantiRef.current = true
          pilihTampilan("aktif")
        }}
      >
        Lihat action aktif
      </Button>
    )
  const kosongKarenaTanggal = filterTanggalAktif && dalamTampilan.length > 0

  return (
    <div ref={rootRef} className="flex flex-col gap-grid">
      {notice ? (
        <Notice
          key={notice.kunci}
          tone={notice.tone}
          title={notice.judul}
          onDismiss={() => {
            setNotice(null)
            fokusTab()
          }}
          action={
            notice.aksi ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-card"
                onClick={notice.aksi.jalankan}
              >
                {notice.aksi.label}
              </Button>
            ) : undefined
          }
        >
          {notice.rincian}
        </Notice>
      ) : null}

      <Tabs
        value={tampilan}
        onValueChange={(nilai) => pilihTampilan(nilai as Tampilan)}
        activationMode="manual"
        className="gap-3"
      >
        <TampilanTabs hitung={hitung} listRef={tabsRef} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-0.5">
          <SourceStamp source="Workspace lokal" updatedAt={sekarang} />
          <SourceStamp
            source="Jira dan Pumble (belum terhubung)"
            updatedAt={null}
            state="belum-sinkron"
          />
        </div>
        <TabsContent
          value={tampilan}
          tabIndex={-1}
          className="flex flex-col gap-4 pt-1"
        >
          <FilterTanggal
            nilai={tanggal}
            hariIni={hariIni}
            dariRef={dariRef}
            onUbah={setTanggal}
          />
          <DataTable
            columns={kolom}
            data={data}
            getRowId={getRowId}
            searchableColumns={["judul"]}
            searchPlaceholder="Cari judul atau kunci tiket…"
            facets={facets}
            onRowOpen={bukaDetail}
            initialSorting={[{ id: "followUp", desc: false }]}
            caption={`Daftar action, tampilan ${meta.label}`}
            onReset={() => setTanggal({ dari: "", sampai: "" })}
            toolbarActions={
              <Button size="sm" onClick={bukaBaru}>
                <Plus />
                Action baru
              </Button>
            }
            emptyState={
              kosongKarenaTanggal ? (
                <DataState
                  kind="kosong"
                  variant="inline"
                  className="max-w-xl text-left"
                  title="Tidak ada follow-up pada rentang ini."
                  description={`Tampilan ${meta.label} punya ${dalamTampilan.length} action, tetapi tanggal follow-up-nya di luar filter.`}
                  action={
                    <Button size="sm" variant="outline" onClick={hapusTanggal}>
                      Hapus tanggal
                    </Button>
                  }
                />
              ) : (
                <DataState
                  kind="kosong"
                  variant="inline"
                  className="max-w-xl text-left"
                  title={`${meta.kosongJudul}.`}
                  description={meta.kosongUraian}
                  action={aksiKosong}
                />
              )
            }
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
          inert={layar === null}
          className={`flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden ${ukuranDialog[layarTampil?.jenis ?? "detail"]}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            fokusSetelahTutup()
          }}
        >
          {layarTampil?.jenis === "detail" && itemDialog ? (
            <DetailAction
              item={itemDialog}
              orang={orang}
              proyek={proyek}
              hariIni={hariIni}
              fokus={layarTampil.fokus}
              onEdit={() => setLayar({ jenis: "form", id: itemDialog.id })}
              onSelesai={() =>
                setLayar({ jenis: "selesai", id: itemDialog.id })
              }
              onBukaKembali={() => bukaKembaliAksi(itemDialog)}
              onArsip={() => setLayar({ jenis: "arsip", id: itemDialog.id })}
            />
          ) : null}
          {layarTampil?.jenis === "form" &&
          (layarTampil.id === null || itemDialog) ? (
            <FormAction
              key={layarTampil.id ?? "baru"}
              awal={itemDialog ? draftDari(itemDialog) : draftKosong(hariIni)}
              item={itemDialog}
              orang={orang}
              proyek={proyek}
              hariIni={hariIni}
              konfirmasiBuang={buang !== null}
              onDirtyChange={(kotor) => {
                kotorRef.current = kotor
              }}
              onSimpan={simpanForm}
              onBatal={() =>
                itemDialog ? mintaKembali(itemDialog.id, "edit") : mintaTutup()
              }
              onLanjutEdit={() => setBuang(null)}
              onBuang={() =>
                buang === "kembali" && itemDialog
                  ? keDetail(itemDialog.id, "edit")
                  : tutupDialog(itemDialog?.id)
              }
            />
          ) : null}
          {layarTampil?.jenis === "selesai" && itemDialog ? (
            <SelesaiForm
              key={itemDialog.id}
              item={itemDialog}
              onBatal={() => keDetail(itemDialog.id, "selesai")}
              onSimpan={(hasil) => simpanSelesai(itemDialog, hasil)}
            />
          ) : null}
          {layarTampil?.jenis === "arsip" && itemDialog ? (
            <ArsipKonfirmasi
              item={itemDialog}
              onBatal={() => keDetail(itemDialog.id, "arsip")}
              onArsip={() => arsipkanAksi(itemDialog)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
