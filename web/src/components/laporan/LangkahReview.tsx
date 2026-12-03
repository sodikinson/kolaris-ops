import { ListChecks, Settings } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Notice,
  ProgressRow,
  SectionCard,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { dataStateMeta } from "@/lib/status"
import {
  ID_SUMBER_BASELINE,
  totalProgres,
  type DrafLaporan,
  type ProgresLaporan,
} from "@/lib/laporan"
import { teksProgresKosong } from "@/lib/retro"
import DaftarSumber, { StempelSumber } from "./DaftarSumber"
import KoreksiAngka from "./KoreksiAngka"

export default function LangkahReview({
  draf,
  progresDasar,
  tampilkanGalat,
  onUbah,
}: {
  draf: DrafLaporan
  progresDasar: readonly ProgresLaporan[] | undefined
  tampilkanGalat: boolean
  onUbah: (draf: DrafLaporan) => void
}) {
  const retrospective = draf.sumber.find((s) => s.id === ID_SUMBER_BASELINE)
  const actionTracker = draf.sumber.find((s) => s.id === "action-tracker")
  const bermasalah = draf.sumber.filter((s) => s.state !== null)
  const teksKosong = teksProgresKosong(totalProgres(draf.progres).penyebut)

  return (
    <SectionCard
      title="2. Review data"
      headingLevel={3}
      description="Angka di bawah disalin ke snapshot saat finalisasi. Periksa sumber dan waktu pembaruannya."
      divider
    >
      <div className="flex flex-col gap-grid">
        {draf.dasarRevisi !== null ? (
          <Notice tone="info" title={`Angka dan sumber disalin dari revisi ${draf.dasarRevisi}`}>
            Revisi tidak mengambil ulang data, jadi waktu sinkron sumber tetap.
            Yang bisa dikoreksi: angka progres (dengan alasan), narasi, dampak
            blocker, dan pilihan item untuk Holding.
          </Notice>
        ) : null}
        {bermasalah.map((s) =>
          s.state ? (
            <DataState
              key={s.id}
              kind={s.state}
              variant="inline"
              title={`${s.nama}: ${dataStateMeta[s.state].title.toLowerCase()}.`}
              description={
                s.catatan
                  ? `${s.catatan} Angka yang bersumber dari ${s.nama} bisa belum lengkap dan akan tercatat apa adanya di snapshot.`
                  : `Angka yang bersumber dari ${s.nama} bisa belum lengkap dan akan tercatat apa adanya di snapshot.`
              }
              detail={s.cakupan}
              action={
                <Button asChild variant="outline" size="sm">
                  {s.id === ID_SUMBER_BASELINE ? (
                    <a href="/retrospective">
                      <ListChecks />
                      Buka Retrospective
                    </a>
                  ) : (
                    <a href="/pengaturan/integrasi">
                      <Settings />
                      Buka Integrasi
                    </a>
                  )}
                </Button>
              }
            />
          ) : null,
        )}

        <div className="grid grid-cols-1 gap-grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <SectionCard
            headingLevel={3}
            title="Progres komitmen per proyek"
            description="Hasil awal yang dikonfirmasi selesai dibagi komitmen awal Senin."
            divider
            footer={<StempelSumber sumber={retrospective} />}
          >
            <div className="flex flex-col gap-4">
              {draf.progres.map((p) => (
                <ProgressRow
                  key={p.projectId}
                  label={p.proyek}
                  pembilang={p.pembilang}
                  penyebut={p.penyebut}
                  unavailableText={teksKosong}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard
            headingLevel={3}
            title="Item yang masuk laporan"
            description="Dihitung dari Action Tracker."
            divider
            footer={<StempelSumber sumber={actionTracker} />}
          >
            <DetailList columns={1}>
              <DetailItem label="Item untuk Holding">
                {draf.aksi.length} action
              </DetailItem>
              <DetailItem label="Blocker">{draf.blocker.length} action</DetailItem>
              <DetailItem label="Keputusan menunggu">
                {draf.keputusan.length} pertanyaan
              </DetailItem>
              <DetailItem label="Komitmen minggu depan">
                {draf.komitmen.length} action
              </DetailItem>
            </DetailList>
          </SectionCard>
        </div>

        {progresDasar ? (
          <KoreksiAngka
            draf={draf}
            progresDasar={progresDasar}
            sumber={retrospective}
            tampilkanGalat={tampilkanGalat}
            onUbah={onUbah}
          />
        ) : null}

        <SectionCard
          headingLevel={3}
          title="Sumber data"
          description="Waktu tarik terakhir dan keadaan data tiap sumber."
          divider
        >
          <DaftarSumber sumber={draf.sumber} />
        </SectionCard>
      </div>
    </SectionCard>
  )
}
