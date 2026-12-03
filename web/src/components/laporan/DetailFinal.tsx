import * as React from "react"
import { FilePen, History } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Notice,
  ProgressRow,
  SectionCard,
  ToneBadge,
} from "@/components/data"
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
import { formatAngka, formatTanggal, formatTanggalJam } from "@/lib/format"
import {
  DAMPAK_KOSONG,
  perubahanProgres,
  revisiTerbaru,
  totalProgres,
  type Laporan,
  type SnapshotLaporan,
} from "@/lib/laporan"
import { teksProgresKosong } from "@/lib/retro"
import { actionStatusMeta, dataStateMeta } from "@/lib/status"
import { labelRentang } from "@/lib/tanggal"
import DaftarSumber, { StempelSumber } from "./DaftarSumber"
import KepalaLaporan from "./KepalaLaporan"
import PratinjauEkspor from "./PratinjauEkspor"

function TidakUntukHolding() {
  return <ToneBadge tone="neutral">Tidak untuk Holding</ToneBadge>
}

function RiwayatRevisi({
  laporan,
  dilihat,
  onPilih,
  onLanjutkanDraf,
}: {
  laporan: Laporan
  dilihat: number
  onPilih: (revisi: number) => void
  onLanjutkanDraf: () => void
}) {
  const terbaru = revisiTerbaru(laporan)
  const daftar = [...laporan.revisi].reverse()
  return (
    <SectionCard
      headingLevel={3}
      title="Riwayat revisi"
      description="Setiap revisi berdiri sendiri dan tetap bisa dibaca."
      divider
      contentClassName="px-0 pt-0 pb-0"
    >
      <ul className="divide-y">
        {laporan.draf ? (
          <li className="flex items-center gap-3 px-card py-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-body font-medium text-foreground">
                Revisi {laporan.draf.revisi}
                <ToneBadge tone="info" dot>
                  Draf
                </ToneBadge>
              </p>
              <p className="text-small text-muted-foreground">
                Koreksi atas revisi {laporan.draf.dasarRevisi}, belum final.
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onLanjutkanDraf}>
              Lanjutkan draf
            </Button>
          </li>
        ) : null}
        {daftar.map((r) => (
          <li key={r.revisi} className="flex items-center gap-3 px-card py-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-body font-medium text-foreground">
                Revisi {r.revisi}
                {r.revisi === terbaru?.revisi ? (
                  <ToneBadge tone="success" dot>
                    Terbaru
                  </ToneBadge>
                ) : null}
              </p>
              <p className="text-small text-muted-foreground">
                <span className="tabular-nums">{formatTanggalJam(r.difinalkanPada)}</span>
                {r.dasarRevisi === null
                  ? " · revisi pertama"
                  : ` · koreksi atas revisi ${r.dasarRevisi}`}
              </p>
            </div>
            {r.revisi === dilihat ? (
              <ToneBadge tone="info">Sedang dilihat</ToneBadge>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPilih(r.revisi)}
              >
                Lihat revisi {r.revisi}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}

function Pilihan({
  judul,
  terpilih,
  total,
}: {
  judul: string
  terpilih: number
  total: number
}) {
  return (
    <DetailItem label={judul}>
      {terpilih} dari {total} dipilih
    </DetailItem>
  )
}

function IsiSnapshot({ snapshot }: { snapshot: SnapshotLaporan }) {
  const retrospective = snapshot.sumber.find((s) => s.id === "retrospective")
  const bermasalah = snapshot.sumber.filter((s) => s.state !== null)
  const teksKosong = teksProgresKosong(totalProgres(snapshot.progres).penyebut)
  const dipilih = (daftar: readonly string[], id: string) => daftar.includes(id)

  return (
    <>
      <SectionCard headingLevel={3} title="Ringkasan eksekutif" divider>
        <p className="max-w-3xl text-body whitespace-pre-line wrap-anywhere text-foreground">
          {snapshot.ringkasanEksekutif}
        </p>
      </SectionCard>

      <div className="grid grid-cols-1 gap-grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <SectionCard
          headingLevel={3}
          title="Progres per proyek"
          description="Hasil awal yang dikonfirmasi selesai dibagi komitmen awal."
          divider
          footer={<StempelSumber sumber={retrospective} />}
        >
          <ul className="flex flex-col gap-4">
            {snapshot.progres.map((p) => (
              <li key={p.projectId} className="flex flex-col gap-1">
                <ProgressRow
                  label={p.proyek}
                  pembilang={p.pembilang}
                  penyebut={p.penyebut}
                  unavailableText={teksKosong}
                />
                {p.narasi ? (
                  <p className="text-small whitespace-pre-line wrap-anywhere text-muted-foreground">
                    {p.narasi}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          headingLevel={3}
          title="Sumber data"
          description="Waktu tarik dan keadaan data saat finalisasi."
          divider
        >
          <div className="flex flex-col gap-4">
            <DaftarSumber sumber={snapshot.sumber} />
            {bermasalah.map((s) =>
              s.state ? (
                <DataState
                  key={s.id}
                  kind={s.state}
                  variant="inline"
                  title={`${s.nama}: ${dataStateMeta[s.state].title.toLowerCase()}.`}
                  description="Angka dari sumber ini tercatat apa adanya saat finalisasi."
                  detail={s.cakupan}
                />
              ) : null,
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <SectionCard
          headingLevel={3}
          title="Blocker dan dampaknya"
          divider
          contentClassName="px-0 pt-0 pb-0"
        >
          {snapshot.blocker.length === 0 ? (
            <p className="px-card py-4 text-small text-muted-foreground">
              Tidak ada blocker pada snapshot ini.
            </p>
          ) : (
            <ul className="divide-y">
              {snapshot.blocker.map((b) => (
                <li key={b.id} className="flex flex-col gap-1 px-card py-3">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-foreground">
                    <span className="font-mono text-caption text-muted-foreground">{b.key}</span>
                    <span className="font-medium">{b.judul}</span>
                    {dipilih(snapshot.publikasi.blocker, b.id) ? null : <TidakUntukHolding />}
                  </p>
                  <p className="text-small text-muted-foreground">
                    {b.proyek} · PIC {b.pic} · menunggu {b.pihakBerikutnya} · tenggat{" "}
                    {formatTanggal(b.tenggat)}
                  </p>
                  <p className="text-small whitespace-pre-line wrap-anywhere text-foreground">
                    {b.dampak.trim() === "" ? DAMPAK_KOSONG : `Dampak: ${b.dampak}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          headingLevel={3}
          title="Keputusan yang diminta"
          divider
          contentClassName="px-0 pt-0 pb-0"
        >
          {snapshot.keputusan.length === 0 ? (
            <p className="px-card py-4 text-small text-muted-foreground">
              Tidak ada keputusan yang diminta pada snapshot ini.
            </p>
          ) : (
            <ul className="divide-y">
              {snapshot.keputusan.map((k) => (
                <li key={k.id} className="flex flex-col gap-1 px-card py-3">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-foreground">
                    <span className="font-mono text-caption text-muted-foreground">{k.key}</span>
                    <span className="font-medium">{k.pertanyaan}</span>
                    {dipilih(snapshot.publikasi.keputusan, k.id) ? null : <TidakUntukHolding />}
                  </p>
                  <p className="text-small text-muted-foreground">
                    {k.proyek} · PIC {k.pic} · diputuskan oleh {k.pemutus} · tenggat{" "}
                    {formatTanggal(k.tenggat)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        headingLevel={3}
        title="Komitmen minggu depan"
        description="Action aktif dengan tenggat di pekan berikutnya."
        divider
        contentClassName="px-0 pt-0 pb-2"
      >
        {snapshot.komitmen.length === 0 ? (
          <p className="px-card py-4 text-small text-muted-foreground">
            Belum ada komitmen untuk minggu depan.
          </p>
        ) : (
          <ul className="divide-y">
            {snapshot.komitmen.map((k) => (
              <li key={k.id} className="flex flex-col gap-1 px-card py-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-foreground">
                  <span className="font-mono text-caption text-muted-foreground">{k.key}</span>
                  <span className="font-medium">{k.judul}</span>
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground">
                  <span>{k.proyek}</span>
                  <span>PIC {k.pic}</span>
                  <span>
                    Tenggat <span className="tabular-nums">{formatTanggal(k.tenggat)}</span>
                  </span>
                  <ToneBadge tone={actionStatusMeta[k.status].tone} dot>
                    {k.statusLabel}
                  </ToneBadge>
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        headingLevel={3}
        title="Item untuk Holding"
        description="Action yang ditandai untuk Holding pada saat finalisasi."
        divider
        contentClassName="px-0 pt-0 pb-2"
      >
        {snapshot.aksi.length === 0 ? (
          <p className="px-card py-4 text-small text-muted-foreground">
            Tidak ada item untuk Holding.
          </p>
        ) : (
          <ul className="divide-y">
            {snapshot.aksi.map((a) => (
              <li key={a.id} className="flex flex-col gap-1 px-card py-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-foreground">
                  <span className="font-mono text-caption text-muted-foreground">{a.key}</span>
                  <span className="font-medium">{a.judul}</span>
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground">
                  <span>{a.proyek}</span>
                  <span>PIC {a.pic}</span>
                  <span>
                    Tenggat <span className="tabular-nums">{formatTanggal(a.tenggat)}</span>
                  </span>
                  <ToneBadge tone={actionStatusMeta[a.status].tone} dot>
                    {a.statusLabel}
                  </ToneBadge>
                  {dipilih(snapshot.publikasi.aksi, a.id) ? (
                    <ToneBadge tone="info">Untuk Holding</ToneBadge>
                  ) : (
                    <TidakUntukHolding />
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </>
  )
}

export default function DetailFinal({
  laporan,
  revisiDipilih,
  onPilihRevisi,
  onBuatRevisi,
  onLanjutkanDraf,
  onKembali,
  headingRef,
}: {
  laporan: Laporan
  revisiDipilih: number | null
  onPilihRevisi: (revisi: number) => void
  onBuatRevisi: () => void
  onLanjutkanDraf: () => void
  onKembali: () => void
  headingRef: React.Ref<HTMLHeadingElement>
}) {
  const [dialogRevisi, setDialogRevisi] = React.useState(false)
  const pemicuRef = React.useRef<HTMLButtonElement>(null)
  const terbaru = revisiTerbaru(laporan) as SnapshotLaporan
  const revisiCocok = laporan.revisi.find((r) => r.revisi === revisiDipilih)
  const snapshot = revisiCocok ?? terbaru
  const revisiTidakAda = revisiDipilih !== null && !revisiCocok
  const lama = snapshot.revisi !== terbaru.revisi
  const revisiBaru = terbaru.revisi + 1
  const periode = labelRentang(snapshot.periode.mulai, snapshot.periode.selesai)
  const pilihan = snapshot.publikasi
  const dasar = laporan.revisi.find((r) => r.revisi === snapshot.dasarRevisi)
  const angkaBerubah = dasar ? perubahanProgres(dasar.progres, snapshot.progres) : []

  return (
    <div className="flex flex-col gap-grid">
      <KepalaLaporan
        judul={`Laporan pekan ${periode}`}
        headingRef={headingRef}
        onKembali={onKembali}
        meta={
          <>
            <span className="font-mono">{snapshot.id}</span>
            <ToneBadge tone="success" dot>
              Final
            </ToneBadge>
            <span>
              Revisi {snapshot.revisi}
              {lama ? "" : " (terbaru)"}
            </span>
            <span>
              Difinalkan{" "}
              <span className="tabular-nums">{formatTanggalJam(snapshot.difinalkanPada)}</span>
            </span>
          </>
        }
        actions={
          lama ? null : laporan.draf ? (
            <Button type="button" onClick={onLanjutkanDraf}>
              <FilePen />
              Lanjutkan draf revisi {laporan.draf.revisi}
            </Button>
          ) : (
            <Button ref={pemicuRef} type="button" onClick={() => setDialogRevisi(true)}>
              <FilePen />
              Buat revisi
            </Button>
          )
        }
      />

      {revisiTidakAda ? (
        <Notice tone="warning" title={`Revisi ${revisiDipilih} tidak ada`}>
          Laporan {snapshot.id} punya revisi 1 sampai {terbaru.revisi}. Yang
          ditampilkan: revisi {terbaru.revisi} (terbaru).
        </Notice>
      ) : null}

      {lama ? (
        <Notice
          tone="warning"
          title={`Anda melihat revisi ${snapshot.revisi}, bukan revisi terbaru`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-card"
              onClick={() => onPilihRevisi(terbaru.revisi)}
            >
              <History />
              Lihat revisi {terbaru.revisi}
            </Button>
          }
        >
          Revisi ini tetap bisa dibaca dan tidak berubah. Koreksi dibuat dari revisi terbaru.
        </Notice>
      ) : (
        <Notice tone="info" title="Laporan final bersifat baca saja">
          Koreksi dibuat lewat revisi baru. Revisi sebelumnya tetap tersimpan dan bisa dibaca.
        </Notice>
      )}

      {angkaBerubah.length > 0 ? (
        <Notice tone="info" title={`Angka progres dikoreksi dari revisi ${snapshot.dasarRevisi}`}>
          <ul className="mt-1 list-disc pl-4">
            {angkaBerubah.map((a) => (
              <li key={a.projectId}>
                {a.proyek}: {formatAngka(a.dari.pembilang)} dari {formatAngka(a.dari.penyebut)}{" "}
                menjadi {formatAngka(a.ke.pembilang)} dari {formatAngka(a.ke.penyebut)}
              </li>
            ))}
          </ul>
          {snapshot.alasanKoreksi ? (
            <p className="mt-2 whitespace-pre-line wrap-anywhere">
              Alasan: {snapshot.alasanKoreksi}
            </p>
          ) : null}
        </Notice>
      ) : null}

      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <RiwayatRevisi
          laporan={laporan}
          dilihat={snapshot.revisi}
          onPilih={onPilihRevisi}
          onLanjutkanDraf={onLanjutkanDraf}
        />
        <SectionCard
          headingLevel={3}
          title="Pilihan publikasi"
          description="Disalin saat finalisasi. Item yang tidak dipilih hanya ikut ekspor internal rinci."
          divider
        >
          <DetailList columns={2}>
            <Pilihan judul="Item untuk Holding" terpilih={pilihan.aksi.length} total={snapshot.aksi.length} />
            <Pilihan judul="Blocker" terpilih={pilihan.blocker.length} total={snapshot.blocker.length} />
            <Pilihan judul="Keputusan" terpilih={pilihan.keputusan.length} total={snapshot.keputusan.length} />
            <DetailItem label="Komitmen minggu depan">
              {snapshot.komitmen.length} action
            </DetailItem>
            <DetailItem label="Detail coaching">
              <ToneBadge tone={pilihan.detailCoaching ? "warning" : "neutral"}>
                {pilihan.detailCoaching ? "Disertakan" : "Tidak disertakan"}
              </ToneBadge>
            </DetailItem>
            <DetailItem label="Dokumen HR">
              <ToneBadge tone={pilihan.dokumenHr ? "warning" : "neutral"}>
                {pilihan.dokumenHr ? "Disertakan" : "Tidak disertakan"}
              </ToneBadge>
            </DetailItem>
          </DetailList>
        </SectionCard>
      </div>

      <IsiSnapshot snapshot={snapshot} />

      <PratinjauEkspor key={`${snapshot.id}-${snapshot.revisi}`} snapshot={snapshot} />

      <Dialog open={dialogRevisi} onOpenChange={setDialogRevisi}>
        <DialogContent
          className="sm:max-w-lg"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            pemicuRef.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Buat revisi {revisiBaru} dari revisi {terbaru.revisi}?</DialogTitle>
            <DialogDescription>
              Draf baru dibuat dari isi revisi {terbaru.revisi}. Revisi{" "}
              {terbaru.revisi} tidak berubah dan tetap bisa dibaca. Revisi{" "}
              {revisiBaru} baru berlaku setelah difinalisasi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </DialogClose>
            <Button
              type="button"
              onClick={() => {
                setDialogRevisi(false)
                onBuatRevisi()
              }}
            >
              Buat draf revisi {revisiBaru}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
