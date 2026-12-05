import * as React from "react"
import { Plus } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Field,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { TindakLanjutRetro, WeeklyReview } from "@/fixtures/retro"
import { formatTanggalJam } from "@/lib/format"
import {
  batasTenggat,
  bukaKembaliTindakLanjut,
  buktiMeta,
  hariAcuan,
  maksTeks,
  simpanHasilTindakLanjut,
  statusTindakLanjut,
  statusTindakLanjutMeta,
  tambahTindakLanjut,
  tutupTindakLanjut,
  validasiHasilTindakLanjut,
  validasiTindakLanjut,
  waktuPembaruanTindakLanjut,
  type DraftTindakLanjut,
  type StatusTindakLanjut,
} from "@/lib/retro"
import type { KunciTanggal } from "@/lib/tanggal"
import BuktiBadge, { BarisKedua } from "./BuktiBadge"
import DialogForm from "./DialogForm"
import {
  berubah,
  namaOrang,
  orangUrut,
  petunjukPanjang,
  tanggalKunci,
  TEKS_MODE_CONTOH,
  usePembuka,
} from "./bantu"

interface BarisTindakLanjut {
  item: TindakLanjutRetro
  pemilik: string
  status: StatusTindakLanjut
}

const helper = createDataTableColumnHelper<BarisTindakLanjut>()
const getRowId = (baris: BarisTindakLanjut) => baris.item.id

const facets: DataTableFacet[] = [
  {
    columnId: "status",
    title: "Status",
    options: Object.values(statusTindakLanjutMeta).map(({ label }) => ({
      value: label,
      label,
    })),
  },
]

const pemilikUrut = [{ id: "ari", nama: namaOrang("ari") }, ...orangUrut]

const draftKosong: DraftTindakLanjut = {
  judul: "",
  pemilikId: "",
  tenggat: "",
  percobaan: "",
}

export interface TindakLanjutSectionProps {
  review: WeeklyReview
  hariIni: KunciTanggal
  sekarang: Date
  onUbah: (daftar: TindakLanjutRetro[]) => void
  index?: number
}

export default function TindakLanjutSection({
  review,
  hariIni,
  sekarang,
  onUbah,
  index,
}: TindakLanjutSectionProps) {
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const [tambahTerbuka, setTambahTerbuka] = React.useState(false)
  const [draftTambah, setDraftTambah] = React.useState(draftKosong)
  const [hasilTerbuka, setHasilTerbuka] = React.useState(false)
  const [draftHasil, setDraftHasil] = React.useState("")
  const [pesan, setPesan] = React.useState<{ judul: string; isi: string } | null>(null)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const sudahUbahRef = React.useRef(false)
  const detail = usePembuka(kartuRef)
  const tambah = usePembuka(kartuRef)
  const hasil = usePembuka(kartuRef)
  const acuan = hariAcuan(review, hariIni)
  const rentang = batasTenggat(review, acuan)

  const baris = React.useMemo<BarisTindakLanjut[]>(
    () =>
      review.tindakLanjut.map((item) => ({
        item,
        pemilik: namaOrang(item.pemilikId),
        status: statusTindakLanjut(item, acuan),
      })),
    [review, acuan],
  )

  const kolom = React.useMemo(
    () =>
      helper.columns([
        helper.accessor((baris) => `${baris.item.judul} ${baris.item.hasil ?? ""}`, {
          id: "judul",
          header: "Tindak lanjut",
          meta: { primary: true },
          cell: ({ row }) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{row.original.item.judul}</span>
              <BarisKedua bukti={row.original.item.bukti}>
                {row.original.item.hasil
                  ? `Hasil: ${row.original.item.hasil}`
                  : "Hasil percobaan belum ada"}
              </BarisKedua>
            </span>
          ),
        }),
        helper.accessor((baris) => baris.pemilik, {
          id: "pemilik",
          header: "Pemilik",
          meta: { width: "9rem" },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((baris) => baris.item.tenggat, {
          id: "tenggat",
          header: "Tenggat",
          meta: { width: "7rem" },
          cell: ({ getValue }) => (
            <span className="tabular-nums">{tanggalKunci(getValue())}</span>
          ),
        }),
        helper.accessor((baris) => statusTindakLanjutMeta[baris.status].label, {
          id: "status",
          header: "Status",
          meta: { width: "9.5rem" },
          cell: ({ row }) => {
            const meta = statusTindakLanjutMeta[row.original.status]
            return (
              <ToneBadge tone={meta.tone} dot>
                {meta.label}
              </ToneBadge>
            )
          },
        }),
        helper.accessor((baris) => buktiMeta[baris.item.bukti].label, {
          id: "bukti",
          header: "Bukti",
          meta: { width: "12.5rem", hideBelowXl: true },
          cell: ({ row }) => <BuktiBadge bukti={row.original.item.bukti} />,
        }),
      ]),
    [],
  )

  const terpilih = baris.find((item) => item.item.id === detailId) ?? null
  const galatTambah = validasiTindakLanjut(draftTambah, review, acuan)
  const galatHasil = validasiHasilTindakLanjut(draftHasil)

  const bukaTambah = () => {
    tambah.ingat()
    setDraftTambah(draftKosong)
    setTambahTerbuka(true)
  }

  const simpanTambah = () => {
    const daftar = tambahTindakLanjut(review.tindakLanjut, draftTambah, review, acuan, sekarang)
    if (!daftar) return
    onUbah(daftar)
    setTambahTerbuka(false)
    setPesan({
      judul: "Kesepakatan perbaikan ditambahkan",
      isi: `${draftTambah.judul.trim()} (${namaOrang(draftTambah.pemilikId as TindakLanjutRetro["pemilikId"])}), tenggat ${tanggalKunci(draftTambah.tenggat)}. Disepakati ${tanggalKunci(acuan)}, dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual. ${TEKS_MODE_CONTOH}`,
    })
  }

  const bukaHasil = () => {
    if (!terpilih) return
    hasil.ingat()
    setDraftHasil(terpilih.item.hasil ?? "")
    setHasilTerbuka(true)
  }

  const simpanHasil = () => {
    if (!terpilih) return
    const daftar = simpanHasilTindakLanjut(review.tindakLanjut, terpilih.item.id, draftHasil, sekarang)
    if (!daftar) return
    hasil.lepas()
    setHasilTerbuka(false)
    setTerbuka(false)
    if (!berubah(daftar, review.tindakLanjut)) return
    onUbah(daftar)
    setPesan({
      judul: "Hasil percobaan disimpan",
      isi: `Hasil untuk ${terpilih.item.judul} (${terpilih.pemilik}) dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual. ${TEKS_MODE_CONTOH}`,
    })
  }

  const ubahStatus = () => {
    if (!terpilih || sudahUbahRef.current) return
    sudahUbahRef.current = true
    const tutup = terpilih.item.masihTerbuka
    const daftar = (tutup ? tutupTindakLanjut : bukaKembaliTindakLanjut)(
      review.tindakLanjut,
      terpilih.item.id,
      sekarang,
    )
    const baru = daftar.find((item) => item.id === terpilih.item.id)!
    onUbah(daftar)
    setTerbuka(false)
    setPesan({
      judul: tutup ? "Tindak lanjut ditandai selesai" : "Tindak lanjut dibuka kembali",
      isi: `${terpilih.item.judul} (${terpilih.pemilik}) ${tutup ? "ditandai selesai" : "dibuka kembali"} ${formatTanggalJam(sekarang)}. Status sekarang: ${statusTindakLanjutMeta[statusTindakLanjut(baru, acuan)].label}. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      title="Tindak lanjut retro"
      description="Kesepakatan perbaikan dari retro sebelumnya: pemilik, tenggat, hasil percobaan, dan yang masih terbuka."
      divider
      action={
        <Button type="button" variant="outline" size="sm" onClick={bukaTambah}>
          <Plus />
          Tambah kesepakatan
        </Button>
      }
      footer={
        <SourceStamp
          source="MoM Retrospective dan konfirmasi Ari"
          updatedAt={waktuPembaruanTindakLanjut(review.tindakLanjut)}
          state={review.tindakLanjut.length > 0 ? undefined : "kosong"}
        />
      }
      index={index}
      className="focus-visible:outline-none!"
      contentClassName="p-0"
    >
      {pesan ? (
        <div className="px-card pt-card">
          <Notice
            tone="success"
            title={pesan.judul}
            className="wrap-anywhere"
            onDismiss={() => {
              setPesan(null)
              kartuRef.current?.focus()
            }}
          >
            {pesan.isi}
          </Notice>
        </div>
      ) : null}
      <DataTable
        columns={kolom}
        data={baris}
        getRowId={getRowId}
        facets={facets}
        searchableColumns={["judul"]}
        searchPlaceholder="Cari tindak lanjut atau hasil…"
        onRowOpen={(item) => {
          detail.ingat()
          sudahUbahRef.current = false
          setDetailId(item.item.id)
          setTerbuka(true)
        }}
        pageSize={10}
        initialSorting={[{ id: "tenggat", desc: false }]}
        caption="Daftar tindak lanjut retro dengan pemilik, tenggat, status, dan label bukti"
        className={pesan ? "mt-card rounded-none border-0 shadow-none" : "rounded-none border-0 shadow-none"}
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Belum ada tindak lanjut."
            description="Tindak lanjut muncul setelah retro sebelumnya mencatat kesepakatan perbaikan."
          />
        }
      />

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="grid-cols-[minmax(0,1fr)] wrap-anywhere sm:max-w-xl"
          onCloseAutoFocus={detail.kembalikan}
        >
          {terpilih ? (
            <>
              <DialogHeader>
                <DialogTitle>{terpilih.item.judul}</DialogTitle>
                <DialogDescription>
                  Disepakati di retro {tanggalKunci(terpilih.item.disepakatiPada)}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status">
                  <ToneBadge tone={statusTindakLanjutMeta[terpilih.status].tone} dot>
                    {statusTindakLanjutMeta[terpilih.status].label}
                  </ToneBadge>
                </DetailItem>
                <DetailItem label="Pemilik">{terpilih.pemilik}</DetailItem>
                <DetailItem label="Tenggat">{tanggalKunci(terpilih.item.tenggat)}</DetailItem>
                <DetailItem label="Label bukti">
                  <BuktiBadge bukti={terpilih.item.bukti} />
                </DetailItem>
                <DetailItem label="Percobaan perbaikan" className="col-span-2">
                  {terpilih.item.percobaan}
                </DetailItem>
                <DetailItem label="Hasil percobaan" className="col-span-2">
                  {terpilih.item.hasil ?? (
                    <span className="text-muted-foreground">Belum ada hasil.</span>
                  )}
                </DetailItem>
              </DetailList>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Tutup
                  </Button>
                </DialogClose>
                <Button type="button" variant="outline" onClick={bukaHasil}>
                  {terpilih.item.hasil ? "Ubah hasil" : "Tulis hasil"}
                </Button>
                <Button type="button" onClick={ubahStatus}>
                  {terpilih.item.masihTerbuka ? "Tandai selesai" : "Buka kembali"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
        {terpilih ? (
          <DialogForm
            open={hasilTerbuka}
            onOpenChange={setHasilTerbuka}
            judul="Hasil percobaan"
            deskripsi={`${terpilih.item.judul} (${terpilih.pemilik}). Dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
            kotor={berubah(draftHasil, terpilih.item.hasil ?? "")}
            galat={galatHasil ? { hasil: galatHasil } : {}}
            simpan="Simpan hasil"
            onSimpan={simpanHasil}
            onCloseAutoFocus={hasil.kembalikan}
          >
            {(tampil) => (
              <Field
                label="Hasil percobaan"
                hint={petunjukPanjang(maksTeks.hasil)}
                error={tampil("hasil")}
              >
                {(control) => (
                  <Textarea
                    {...control}
                    aria-required="true"
                    value={draftHasil}
                    onChange={(event) => setDraftHasil(event.target.value)}
                    placeholder="Apa yang terjadi setelah percobaan ini dijalankan?"
                    rows={4}
                  />
                )}
              </Field>
            )}
          </DialogForm>
        ) : null}
      </Dialog>

      <DialogForm
        open={tambahTerbuka}
        onOpenChange={setTambahTerbuka}
        judul="Kesepakatan perbaikan baru"
        deskripsi={`Disepakati ${tanggalKunci(acuan)}. Dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
        kotor={berubah(draftTambah, draftKosong)}
        galat={galatTambah}
        simpan="Simpan kesepakatan"
        onSimpan={simpanTambah}
        onCloseAutoFocus={tambah.kembalikan}
      >
        {(tampil) => (
          <>
            <Field
              label="Judul kesepakatan"
              hint={petunjukPanjang(maksTeks.judul)}
              error={tampil("judul")}
            >
              {(control) => (
                <Input
                  {...control}
                  aria-required="true"
                  value={draftTambah.judul}
                  onChange={(event) => setDraftTambah({ ...draftTambah, judul: event.target.value })}
                  placeholder="Perbaikan yang disepakati tim"
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <Field label="Pemilik" error={tampil("pemilikId")}>
                {(control) => (
                  <Select
                    required
                    value={draftTambah.pemilikId}
                    onValueChange={(pemilikId) => setDraftTambah({ ...draftTambah, pemilikId })}
                  >
                    <SelectTrigger {...control} className="w-full">
                      <SelectValue placeholder="Pilih pemilik" />
                    </SelectTrigger>
                    <SelectContent>
                      {pemilikUrut.map((orang) => (
                        <SelectItem key={orang.id} value={orang.id}>
                          {orang.nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
              <Field label="Tenggat" error={tampil("tenggat")}>
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    aria-required="true"
                    min={rentang.min}
                    max={rentang.maks}
                    value={draftTambah.tenggat}
                    onChange={(event) => setDraftTambah({ ...draftTambah, tenggat: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <Field
              label="Percobaan perbaikan"
              hint={petunjukPanjang(maksTeks.percobaan)}
              error={tampil("percobaan")}
            >
              {(control) => (
                <Textarea
                  {...control}
                  aria-required="true"
                  value={draftTambah.percobaan}
                  onChange={(event) => setDraftTambah({ ...draftTambah, percobaan: event.target.value })}
                  placeholder="Apa yang akan dicoba, dan bagaimana tim tahu hasilnya?"
                  rows={3}
                />
              )}
            </Field>
          </>
        )}
      </DialogForm>
    </SectionCard>
  )
}
