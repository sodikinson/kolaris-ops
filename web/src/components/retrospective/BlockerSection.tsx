import * as React from "react"
import {
  DataState,
  DetailItem,
  DetailList,
  Field,
  Notice,
  SectionCard,
  SourceStamp,
  StatusBadge,
} from "@/components/data"
import { DataTable, createDataTableColumnHelper } from "@/components/data-table"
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
import type { BlockerPekan, WeeklyReview } from "@/fixtures/retro"
import { formatTanggalJam } from "@/lib/format"
import {
  acuanWaktu,
  batasMulaiBlocker,
  buktiMeta,
  draftWaktuDariRiwayat,
  formatDurasi,
  hanyaStatusSaatIni,
  konfirmasiWaktuBlocker,
  validasiWaktuBlocker,
  waktuInputWib,
  waktuTungguBlocker,
  type DraftWaktuBlocker,
  type KelengkapanStandup,
  type WaktuTunggu,
} from "@/lib/retro"
import { actionStatusMeta } from "@/lib/status"
import BuktiBadge, { BarisKedua } from "./BuktiBadge"
import DialogForm from "./DialogForm"
import {
  berubah,
  namaOrang,
  TEKS_MODE_CONTOH,
  TiketDaftar,
  usePembuka,
  waktuSingkat,
} from "./bantu"

const draftAwal: DraftWaktuBlocker = { mulai: "", selesai: "" }

interface BarisBlocker {
  blocker: BlockerPekan
  nama: string
  waktu: WaktuTunggu
}

const helper = createDataTableColumnHelper<BarisBlocker>()
const getRowId = (baris: BarisBlocker) => baris.blocker.id

const sumberRiwayatTeks = {
  jira: "Histori transisi dari Jira",
  dikonfirmasi: "Waktu blocker dikonfirmasi Ari",
} as const

function WaktuCell({ waktu }: { waktu: WaktuTunggu }) {
  if (waktu.jenis === "observasi") {
    return (
      <span className="flex flex-col">
        <span>{actionStatusMeta[waktu.status].label} · terobservasi</span>
        <span className="text-caption font-normal text-muted-foreground">
          pertama {waktuSingkat(waktu.terobservasiPada)}
        </span>
      </span>
    )
  }
  return (
    <span className="flex flex-col">
      <span className="tabular-nums">{formatDurasi(waktu.menit)}</span>
      <span className="text-caption font-normal text-muted-foreground">
        {waktu.berlangsung
          ? `sejak ${waktuSingkat(waktu.mulai)}`
          : `selesai ${waktuSingkat(waktu.selesai!)}`}
      </span>
      {waktu.sumber === "dikonfirmasi" ? (
        <span className="text-caption font-normal text-muted-foreground">
          dikonfirmasi Ari
        </span>
      ) : null}
    </span>
  )
}

export interface BlockerSectionProps {
  review: WeeklyReview
  sekarang: Date
  kelengkapan: KelengkapanStandup
  waktuSumber: string | null
  onUbah: (daftar: BlockerPekan[]) => void
  index?: number
}

export default function BlockerSection({
  review,
  sekarang,
  kelengkapan,
  waktuSumber,
  onUbah,
  index,
}: BlockerSectionProps) {
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const [waktuTerbuka, setWaktuTerbuka] = React.useState(false)
  const [draft, setDraft] = React.useState(draftAwal)
  const [pesan, setPesan] = React.useState<{ judul: string; isi: string } | null>(null)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const detail = usePembuka(kartuRef)
  const waktu = usePembuka(kartuRef)

  const baris = React.useMemo<BarisBlocker[]>(() => {
    const sampai = acuanWaktu(review.selesai, sekarang)
    return review.blocker.map((blocker) => ({
      blocker,
      nama: namaOrang(blocker.picId),
      waktu: waktuTungguBlocker(blocker, sampai),
    }))
  }, [review, sekarang])

  const kolom = React.useMemo(
    () =>
      helper.columns([
        helper.accessor((item) => `${item.blocker.judul} ${item.blocker.tiket}`, {
          id: "blocker",
          header: "Blocker",
          meta: { primary: true },
          cell: ({ row }) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{row.original.blocker.judul}</span>
              <BarisKedua bukti={row.original.blocker.bukti}>
                <span className="font-mono">{row.original.blocker.tiket}</span> ·
                giliran {namaOrang(row.original.blocker.pihakBerikutnyaId)}
              </BarisKedua>
            </span>
          ),
        }),
        helper.accessor((item) => item.nama, {
          id: "pic",
          header: "PIC",
          meta: { width: "9rem" },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((item) => actionStatusMeta[item.blocker.statusSaatIni].label, {
          id: "status",
          header: "Status kini",
          meta: { width: "8.5rem" },
          cell: ({ row }) => <StatusBadge status={row.original.blocker.statusSaatIni} />,
        }),
        helper.accessor((item) => (item.waktu.jenis === "riwayat" ? item.waktu.menit : -1), {
          id: "waktu",
          header: "Waktu tunggu",
          meta: { width: "11rem" },
          cell: ({ row }) => <WaktuCell waktu={row.original.waktu} />,
        }),
        helper.accessor((item) => buktiMeta[item.blocker.bukti].label, {
          id: "bukti",
          header: "Bukti",
          meta: { width: "12.5rem", hideBelowXl: true },
          cell: ({ row }) => <BuktiBadge bukti={row.original.blocker.bukti} />,
        }),
      ]),
    [],
  )

  const terpilih = baris.find((item) => item.blocker.id === detailId) ?? null
  const galatWaktu = terpilih ? validasiWaktuBlocker(draft, terpilih.blocker, sekarang) : {}
  const draftRiwayat = terpilih ? draftWaktuDariRiwayat(terpilih.blocker) : null
  const awalWaktu = draftRiwayat ?? draftAwal
  const bisaKonfirmasi = terpilih ? hanyaStatusSaatIni(terpilih.blocker) : false
  const maksInput = waktuInputWib(sekarang)
  const batasMulai = terpilih ? batasMulaiBlocker(terpilih.blocker, sekarang) : sekarang

  const bukaWaktu = () => {
    waktu.ingat()
    setDraft(awalWaktu)
    setWaktuTerbuka(true)
  }

  const simpanWaktu = () => {
    if (!terpilih) return
    const daftar = konfirmasiWaktuBlocker(review.blocker, terpilih.blocker.id, draft, sekarang)
    if (!daftar) return
    waktu.lepas()
    setWaktuTerbuka(false)
    setTerbuka(false)
    if (!berubah(daftar, review.blocker)) return
    const baru = daftar.find((item) => item.id === terpilih.blocker.id)!
    const hitung = waktuTungguBlocker(baru, acuanWaktu(review.selesai, sekarang))
    const nama = `${terpilih.blocker.tiket} · ${terpilih.blocker.judul} (${terpilih.nama})`
    onUbah(daftar)
    setPesan({
      judul: draftRiwayat ? "Waktu blocker diperbarui" : "Waktu blocker dikonfirmasi",
      isi:
        nama +
        (hitung.jenis === "riwayat"
          ? `: Blocked sejak ${formatTanggalJam(hitung.mulai)}, ${hitung.selesai ? `berhenti ${formatTanggalJam(hitung.selesai)}` : "masih berlangsung"}. Waktu tunggu ${formatDurasi(hitung.menit)}. `
          : ". ") +
        `Waktu dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual; status kini tetap dari Jira. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      title="Blocker dan waktu tunggu"
      description="Waktu kalender, termasuk akhir pekan. Dihitung dari histori transisi atau waktu blocker yang dikonfirmasi; bila hanya ada status saat ini, yang tampil status dan waktu observasi pertama."
      divider
      footer={
        <SourceStamp
          source="Jira, Pumble, dan konfirmasi Ari"
          updatedAt={waktuSumber}
          state={kelengkapan.state ?? undefined}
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
        onRowOpen={(item) => {
          detail.ingat()
          setDetailId(item.blocker.id)
          setTerbuka(true)
        }}
        pageSize={10}
        initialSorting={[{ id: "waktu", desc: true }]}
        caption="Daftar blocker minggu ini dengan PIC, status, waktu tunggu, dan label bukti"
        className={pesan ? "mt-card rounded-none border-0 shadow-none" : "rounded-none border-0 shadow-none"}
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Belum ada blocker tercatat."
            description="Blocker muncul dari status Jira dan standup selama minggu berjalan."
          />
        }
      />

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="sm:max-w-xl"
          onCloseAutoFocus={detail.kembalikan}
        >
          {terpilih ? (
            <>
              <DialogHeader>
                <DialogTitle>{terpilih.blocker.judul}</DialogTitle>
                <DialogDescription>
                  <TiketDaftar tiket={[terpilih.blocker.tiket]} tautan className="text-small" />
                  {terpilih.blocker.catatan ? ` · ${terpilih.blocker.catatan}` : null}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status kini">
                  <StatusBadge status={terpilih.blocker.statusSaatIni} />
                </DetailItem>
                <DetailItem label="PIC">{terpilih.nama}</DetailItem>
                <DetailItem label="Tindakan berikutnya">
                  {namaOrang(terpilih.blocker.pihakBerikutnyaId)}
                </DetailItem>
                <DetailItem label="Label bukti">
                  <BuktiBadge bukti={terpilih.blocker.bukti} />
                </DetailItem>
                <DetailItem label="Waktu tunggu" className="col-span-2">
                  {terpilih.waktu.jenis === "riwayat" ? (
                    <>
                      {formatDurasi(terpilih.waktu.menit)}
                      <span className="block text-small text-muted-foreground">
                        {sumberRiwayatTeks[terpilih.waktu.sumber]}
                        {terpilih.waktu.berlangsung ? ", masih berlangsung" : ""}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-muted-foreground">
                        Histori transisi belum tersedia, jadi lama tunggu tidak
                        dihitung.
                      </span>
                      <span className="block text-small">
                        {actionStatusMeta[terpilih.waktu.status].label}, pertama
                        terobservasi {formatTanggalJam(terpilih.waktu.terobservasiPada)}
                      </span>
                    </>
                  )}
                </DetailItem>
              </DetailList>
              {terpilih.blocker.riwayat ? (
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-caption text-muted-foreground">
                    Transisi status
                  </p>
                  <ol className="mt-2 flex flex-col gap-1.5">
                    {terpilih.blocker.riwayat.transisi.map((transisi) => (
                      <li
                        key={transisi.pada}
                        className="flex items-center justify-between gap-3 text-small"
                      >
                        <StatusBadge status={transisi.status} />
                        <time dateTime={transisi.pada} className="tabular-nums text-foreground">
                          {formatTanggalJam(transisi.pada)}
                        </time>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Tutup
                  </Button>
                </DialogClose>
                {bisaKonfirmasi || draftRiwayat ? (
                  <Button type="button" onClick={bukaWaktu}>
                    {draftRiwayat ? "Ubah waktu blocker" : "Konfirmasi waktu blocker"}
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
        {terpilih ? (
          <DialogForm
            open={waktuTerbuka}
            onOpenChange={setWaktuTerbuka}
            judul={draftRiwayat ? "Ubah waktu blocker" : "Konfirmasi waktu blocker"}
            deskripsi={`${terpilih.blocker.tiket} · ${terpilih.blocker.judul} (${terpilih.nama}). Isi waktu dalam WIB. Dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
            kotor={berubah(draft, awalWaktu)}
            galat={galatWaktu}
            simpan="Simpan waktu"
            onSimpan={simpanWaktu}
            onCloseAutoFocus={waktu.kembalikan}
          >
            {(tampil) => (
              <>
                <Field
                  label="Mulai Blocked (WIB)"
                  hint={
                    terpilih.blocker.statusSaatIni === "blocked"
                      ? `Paling lambat ${formatTanggalJam(batasMulai)}, saat pertama terobservasi Blocked.`
                      : undefined
                  }
                  error={tampil("mulai")}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="datetime-local"
                      aria-required="true"
                      max={waktuInputWib(batasMulai)}
                      value={draft.mulai}
                      onChange={(event) => setDraft({ ...draft, mulai: event.target.value })}
                    />
                  )}
                </Field>
                <Field
                  label="Berhenti Blocked (WIB), opsional"
                  hint="Kosongkan bila masih Blocked. Setelah berhenti, status dicatat Berjalan; status kini tetap dari Jira."
                  error={tampil("selesai")}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="datetime-local"
                      max={maksInput}
                      value={draft.selesai}
                      onChange={(event) => setDraft({ ...draft, selesai: event.target.value })}
                    />
                  )}
                </Field>
              </>
            )}
          </DialogForm>
        ) : null}
      </Dialog>
    </SectionCard>
  )
}
