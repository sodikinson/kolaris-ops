import * as React from "react"
import { Pencil, Trash2 } from "lucide-react"
import { DetailItem, DetailList, Notice, SourceStamp, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DocumentViewer } from "@/components/viewer"
import type { Dokumen } from "@/fixtures/documents"
import { agendaTerdekat } from "@/fixtures/meetings"
import {
  bolehHapusVersi,
  formatUkuran,
  kategoriLabel,
  namaPic,
  namaProyek,
  propsViewer,
  versiTerbaru,
  type NilaiMetadata,
} from "@/lib/dokumen"
import { formatTanggal, formatTanggalJam } from "@/lib/format"
import { hrefAction, hrefRapat } from "@/lib/ringkasan"
import { tanggalDariKunci } from "@/lib/tanggal"
import { tentukanTampilan, type KegagalanViewer } from "@/lib/viewer"
import {
  daftarAction,
  KETERANGAN_METADATA,
  labelKegagalan,
  StatusAction,
  Tautan,
  type AksiData,
} from "./bersama"
import { UbahMetadata } from "./UbahMetadata"

export type HasilHapusVersi =
  | { ok: true; jumlahVersi: number }
  | { ok: false; alasan: string }

interface Props {
  dokumen: Dokumen
  action: AksiData
  saatHapusVersi: (nomor: number) => HasilHapusVersi
  saatKegagalan: (nomor: number, kegagalan: KegagalanViewer) => void
  saatSimpanMetadata: (nilai: NilaiMetadata) => void
}

const ringkasChecksum = (sha: string) => `${sha.slice(0, 16)}…`

export function DetailDokumen({
  dokumen,
  action,
  saatHapusVersi,
  saatKegagalan,
  saatSimpanMetadata,
}: Props) {
  const [nomor, setNomor] = React.useState(() => versiTerbaru(dokumen).nomor)
  const [hapus, setHapus] = React.useState<number | null>(null)
  const [hasilHapus, setHasilHapus] = React.useState<
    { nomor: number; jumlahVersi: number; alasan?: string } | null
  >(null)
  const [ubah, setUbah] = React.useState(false)
  const [metadataDisimpan, setMetadataDisimpan] = React.useState(0)
  const ubahRef = React.useRef<HTMLButtonElement>(null)
  const tabelRef = React.useRef<HTMLDivElement>(null)
  const judulPratinjauRef = React.useRef<HTMLHeadingElement>(null)
  const sesudahHapusRef = React.useRef(false)
  const idVersi = React.useId()
  const idPratinjau = React.useId()
  const idMetadata = React.useId()

  const terbaru = versiTerbaru(dokumen)
  const terpilih = dokumen.versi.find((v) => v.nomor === nomor) ?? terbaru
  const calonHapus = dokumen.versi.find((v) => v.nomor === hapus) ?? null
  const terakhirHapusRef = React.useRef(calonHapus)
  if (calonHapus) terakhirHapusRef.current = calonHapus
  const tampilHapus = calonHapus ?? terakhirHapusRef.current

  const rapat = dokumen.rapatIds.flatMap((id) => {
    const agenda = agendaTerdekat.find((a) => a.id === id)
    return agenda ? [agenda] : []
  })
  const daftar = daftarAction(action)

  const konfirmasiHapus = () => {
    if (hapus === null) return
    const hasil = saatHapusVersi(hapus)
    sesudahHapusRef.current = hasil.ok
    setHasilHapus(
      hasil.ok
        ? { nomor: hapus, jumlahVersi: hasil.jumlahVersi }
        : { nomor: hapus, jumlahVersi: dokumen.versi.length, alasan: hasil.alasan },
    )
    setHapus(null)
  }

  const lihatVersi = (nomorBaru: number) => {
    setNomor(nomorBaru)
    requestAnimationFrame(() => judulPratinjauRef.current?.focus())
  }

  const rencana = tentukanTampilan(propsViewer(terpilih))

  return (
    <>
      <DialogHeader>
        <DialogTitle>{dokumen.judul}</DialogTitle>
        <DialogDescription>
          {kategoriLabel[dokumen.kategori]}
          {dokumen.nomor ? <> · <span className="font-mono">{dokumen.nomor}</span></> : null}
          {" · "}
          {formatTanggal(tanggalDariKunci(dokumen.tanggal))}
        </DialogDescription>
      </DialogHeader>

      {dokumen.kategori === "kontrak-karyawan" ? (
        <Notice tone="info" title="Dokumen HR">
          Tidak disertakan dalam ekspor Holding kecuali dipilih secara eksplisit.
        </Notice>
      ) : null}

      <section aria-labelledby={idPratinjau} className="flex flex-col gap-3">
        <h3
          ref={judulPratinjauRef}
          id={idPratinjau}
          tabIndex={-1}
          className="text-card-title"
        >
          Pratinjau versi {terpilih.nomor}
        </h3>
        <DocumentViewer
          key={`${dokumen.id}-v${terpilih.nomor}`}
          {...propsViewer(terpilih)}
          className={
            rencana.tampilan === "fallback"
              ? undefined
              : "h-[calc(100dvh-13rem)] max-h-none min-h-[26rem]"
          }
          onKegagalan={(kegagalan) => saatKegagalan(terpilih.nomor, kegagalan)}
        />
        <DetailList columns={1}>
          <DetailItem label="Path arsip (relatif)">
            <span className="font-mono text-small break-all">{terpilih.pathArsip}</span>
          </DetailItem>
          <DetailItem label="Checksum SHA-256">
            <span className="font-mono text-small break-all">{terpilih.sha256}</span>
          </DetailItem>
        </DetailList>
        <SourceStamp source="arsip dokumen terkelola, salinan lokal" updatedAt={terpilih.diimporPada} />
      </section>

      <section aria-labelledby={idMetadata} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={idMetadata} className="text-card-title">
            Metadata dan relasi
          </h3>
          <Button
            ref={ubahRef}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setUbah(true)}
          >
            <Pencil aria-hidden="true" />
            Ubah metadata
          </Button>
        </div>
        {metadataDisimpan > 0 ? (
          <Notice
            key={metadataDisimpan}
            tone="success"
            title="Metadata disimpan"
            onDismiss={() => {
              setMetadataDisimpan(0)
              ubahRef.current?.focus()
            }}
          >
            Perubahan pada {dokumen.judul} langsung tampil di daftar dan
            pencarian. Id dokumen, path arsip, versi, dan checksum tidak
            berubah. {KETERANGAN_METADATA}
          </Notice>
        ) : null}
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <DetailList columns={2}>
            <DetailItem label="Proyek">{namaProyek(dokumen.projectId)}</DetailItem>
            <DetailItem label="PIC terkait">
              {dokumen.picId ? (
                namaPic(dokumen.picId)
              ) : (
                <span className="text-muted-foreground">Tanpa PIC</span>
              )}
            </DetailItem>
            <DetailItem label="Pihak terkait">
              {dokumen.pihak.length > 0 ? (
                dokumen.pihak.join(", ")
              ) : (
                <span className="text-muted-foreground">Tidak ada</span>
              )}
            </DetailItem>
          </DetailList>

          <DetailList columns={1}>
            <DetailItem label="Rapat terkait">
              {rapat.length > 0 ? (
                <ul className="flex flex-col gap-0.5">
                  {rapat.map((a) => (
                    <li key={a.id}>
                      <Tautan href={hrefRapat(a.id)}>{a.judul}</Tautan>
                      <span className="text-small text-muted-foreground">
                        {" "}
                        · rapat berulang, berikutnya {formatTanggal(a.mulai)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted-foreground">Tidak ada</span>
              )}
            </DetailItem>
            <DetailItem label="Action terkait">
              {dokumen.actionIds.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <StatusAction action={action} />
                  <ul className="flex flex-col gap-0.5">
                    {dokumen.actionIds.map((id) => {
                      const a = daftar?.find((x) => x.id === id)
                      return (
                        <li key={id}>
                          {a ? (
                            <Tautan href={hrefAction(a.id)}>
                              <span className="font-mono text-small">{a.key}</span> {a.judul}
                            </Tautan>
                          ) : daftar ? (
                            `Action tidak ditemukan (${id})`
                          ) : (
                            <span className="font-mono text-small">{id}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ) : (
                <span className="text-muted-foreground">Tidak ada</span>
              )}
            </DetailItem>
          </DetailList>
        </div>
      </section>

      <section aria-labelledby={idVersi} className="flex flex-col gap-2">
        <h3 id={idVersi} className="text-card-title">
          Versi ({dokumen.versi.length})
        </h3>
        {hasilHapus ? (
          <Notice
            tone={hasilHapus.alasan ? "danger" : "success"}
            title={hasilHapus.alasan ? "Versi tidak dihapus" : `Versi ${hasilHapus.nomor} dihapus`}
            onDismiss={() => setHasilHapus(null)}
          >
            {hasilHapus.alasan ??
              `${dokumen.judul} sekarang punya ${hasilHapus.jumlahVersi} versi. Versi lain dan file di folder asal tidak berubah.`}
          </Notice>
        ) : null}
        <div ref={tabelRef} className="rounded-lg border">
          <Table className="text-body">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 bg-muted px-3 text-caption text-muted-foreground">
                  Versi
                </TableHead>
                <TableHead className="h-9 bg-muted px-3 text-caption text-muted-foreground">
                  File asli
                </TableHead>
                <TableHead className="h-9 bg-muted px-3 text-caption text-muted-foreground">
                  Checksum SHA-256
                </TableHead>
                <TableHead className="h-9 bg-muted px-3 text-caption text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="h-9 bg-muted px-3 text-caption text-muted-foreground">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...dokumen.versi].reverse().map((v) => {
                const boleh = bolehHapusVersi(dokumen, v.nomor)
                const dirujuk = v.dirujukLaporanFinal.length > 0
                const aktif = v.nomor === terpilih.nomor
                return (
                  <TableRow key={v.nomor} className="hover:bg-transparent">
                    <TableCell className="px-3 align-top whitespace-normal">
                      <span className="font-semibold">v{v.nomor}</span>
                      {v.nomor === terbaru.nomor ? (
                        <span className="block text-caption text-muted-foreground">
                          Terbaru
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-64 px-3 align-top whitespace-normal">
                      <span className="block truncate" title={v.namaFile}>
                        {v.namaFile}
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {formatUkuran(v.ukuranByte)} · diimpor {formatTanggalJam(v.diimporPada)}
                      </span>
                    </TableCell>
                    <TableCell className="px-3 align-top">
                      <span className="font-mono text-caption">
                        {ringkasChecksum(v.sha256)}
                      </span>
                    </TableCell>
                    <TableCell className="px-3 align-top whitespace-normal">
                      <span className="flex flex-col items-start gap-1">
                        {dirujuk ? (
                          <>
                            <ToneBadge tone="info" dot>
                              Dirujuk laporan final
                            </ToneBadge>
                            <span className="text-caption text-muted-foreground">
                              Dipertahankan ·{" "}
                              {v.dirujukLaporanFinal.map((id, i) => (
                                <React.Fragment key={id}>
                                  {i > 0 ? ", " : null}
                                  <Tautan href={`/laporan?id=${id}`} className="font-mono">
                                    {id}
                                  </Tautan>
                                </React.Fragment>
                              ))}
                            </span>
                          </>
                        ) : !boleh.boleh ? (
                          <span className="text-caption text-muted-foreground">
                            Satu-satunya versi
                          </span>
                        ) : null}
                        {v.kegagalan ? (
                          <ToneBadge tone="warning">
                            Pratinjau: {labelKegagalan[v.kegagalan]}
                          </ToneBadge>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="px-3 align-top whitespace-normal">
                      <span className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant={aktif ? "secondary" : "outline"}
                          aria-current={aktif ? "true" : undefined}
                          data-versi-lihat={v.nomor}
                          onClick={() => lihatVersi(v.nomor)}
                        >
                          {aktif ? "Dilihat" : "Lihat"}
                          <span className="sr-only"> versi {v.nomor}</span>
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive"
                          aria-label={`Hapus versi ${v.nomor}`}
                          data-hapus-versi={v.nomor}
                          disabled={!boleh.boleh}
                          onClick={() => setHapus(v.nomor)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
        <p className="text-small text-muted-foreground">
          Versi yang dirujuk laporan final dipertahankan dan tidak bisa dihapus.
        </p>
      </section>

      <UbahMetadata
        buka={ubah}
        dokumen={dokumen}
        action={action}
        pemicuRef={ubahRef}
        saatTutup={() => setUbah(false)}
        saatSimpan={(nilai) => {
          saatSimpanMetadata(nilai)
          setUbah(false)
          setMetadataDisimpan((n) => n + 1)
        }}
      />

      <Dialog open={hapus !== null} onOpenChange={(buka) => !buka && setHapus(null)}>
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const sesudahHapus = sesudahHapusRef.current
            sesudahHapusRef.current = false
            requestAnimationFrame(() => {
              const tabel = tabelRef.current
              const target = sesudahHapus
                ? tabel?.querySelector<HTMLElement>("[data-versi-lihat]")
                : tabel?.querySelector<HTMLElement>(
                    `[data-hapus-versi="${terakhirHapusRef.current?.nomor}"]`,
                  )
              target?.focus()
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>Hapus versi {tampilHapus?.nomor}?</DialogTitle>
            <DialogDescription>
              Versi {tampilHapus?.nomor} ({tampilHapus?.namaFile}) dihapus dari
              arsip terkelola. Versi lain dan file di folder asal tidak
              berubah. Server lokal menghapus salinannya pada tahap berikutnya.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setHapus(null)}>
              Batal
            </Button>
            <Button type="button" variant="destructive" onClick={konfirmasiHapus}>
              Hapus versi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
