import { DataState, DataStateIcon, DetailItem, DetailList, SectionCard, SourceStamp, ToneBadge } from "@/components/data"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { people } from "@/fixtures/people"
import type { KpiPeran, WeeklyReview } from "@/fixtures/retro"
import { formatAngka } from "@/lib/format"
import {
  gabungKontribusi,
  hasilSelesaiUnik,
  jenisKontribusiLabel,
  kontribusiPerPic,
  statusKpi,
  statusKpiMeta,
  totalKontribusiTim,
  urutanJenisKontribusi,
  type KelengkapanStandup,
  type KontribusiPic,
} from "@/lib/retro"
import { dataStateMeta, toneClasses, type DataStateKind } from "@/lib/status"
import { cn } from "@/lib/utils"
import BuktiBadge from "./BuktiBadge"
import { inisial, TiketDaftar } from "./bantu"

const judulState: Record<DataStateKind, string> = {
  kosong: "Minggu belum dimulai.",
  "belum-sinkron": "Standup belum ditarik.",
  parsial: "Data standup belum lengkap.",
  offline: "Standup dari penyimpanan terakhir.",
  gagal: "Penarikan standup gagal.",
}

const nilaiKpi = (angka: number, satuan: string) =>
  `${formatAngka(angka, 1)}${satuan === "%" ? "%" : ` ${satuan}`}`

function KpiPanel({ kpi }: { kpi: KpiPeran }) {
  const status = statusKpiMeta[statusKpi(kpi)]
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
      <p className="text-small font-medium text-foreground">{kpi.nama}</p>
      <dl className="grid grid-cols-2 gap-x-3 text-small">
        <div>
          <dt className="text-caption text-muted-foreground">Target</dt>
          <dd className="tabular-nums text-foreground">
            {kpi.arah === "naik" ? "min." : "maks."} {nilaiKpi(kpi.target, kpi.satuan)}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">Aktual</dt>
          <dd className="tabular-nums text-foreground">
            {kpi.aktual === null ? "Belum tersedia" : nilaiKpi(kpi.aktual, kpi.satuan)}
          </dd>
        </div>
      </dl>
      <div>
        <ToneBadge tone={status.tone} dot>
          {status.label}
        </ToneBadge>
      </div>
      <p className="text-caption text-muted-foreground">Periode: {kpi.periode}</p>
      <p className="text-caption text-muted-foreground">Bukti: {kpi.buktiTeks}</p>
      <div>
        <BuktiBadge bukti={kpi.bukti} />
      </div>
    </div>
  )
}

function KartuPic({
  data,
  kelengkapan,
}: {
  data: KontribusiPic
  kelengkapan: KelengkapanStandup
}) {
  const { person, perJenis, kpi } = data
  const adaKontribusi = urutanJenisKontribusi.some((jenis) => perJenis[jenis].length > 0)
  const tanpaDariStandup =
    perJenis.review.length === 0 &&
    perJenis.bantuan.length === 0 &&
    perJenis["luar-jira"].length === 0
  const state = kelengkapan.state
  const namaDepan = person.nama.split(" ")[0]

  return (
    <article
      aria-labelledby={`kontribusi-${person.id}`}
      className="flex flex-col gap-4 rounded-lg border p-4"
    >
      <header className="flex items-center gap-3">
        <Avatar className="size-9">
          <AvatarFallback className="bg-brand-soft text-small font-semibold text-brand-strong">
            {inisial(person.nama)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 id={`kontribusi-${person.id}`} className="text-body font-semibold text-foreground">
            {person.nama}
          </h3>
          <p className="text-caption text-muted-foreground">{person.peran}</p>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-x-8 gap-y-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <div className="flex min-w-0 flex-col gap-3">
          {adaKontribusi ? (
            urutanJenisKontribusi
              .filter((jenis) => perJenis[jenis].length > 0)
              .map((jenis) => (
                <section key={jenis}>
                  <h4 className="text-caption text-muted-foreground">
                    {jenisKontribusiLabel[jenis]}
                  </h4>
                  <ul className="divide-y">
                    {perJenis[jenis].map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 py-2 text-small"
                      >
                        <span className="min-w-0 text-foreground">
                          {item.deskripsi}
                          {item.tiket.length > 0 ? (
                            <>
                              {" "}
                              <TiketDaftar tiket={item.tiket} tautan />
                            </>
                          ) : null}
                        </span>
                        <BuktiBadge bukti={item.bukti} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))
          ) : (
            <DataState
              kind={kelengkapan.lengkap ? "kosong" : (state ?? "kosong")}
              variant="inline"
              title={
                kelengkapan.lengkap
                  ? "Belum ada kontribusi tercatat."
                  : judulState[state ?? "kosong"]
              }
              description={
                kelengkapan.lengkap
                  ? "Belum ada hasil, review, atau bantuan yang tertaut minggu ini."
                  : `Belum ada kontribusi tertaut untuk ${namaDepan}. Ini bukan berarti tidak ada kontribusi: standup belum seluruhnya tertarik.`
              }
            />
          )}
          {adaKontribusi && tanpaDariStandup && !kelengkapan.lengkap && state ? (
            <p
              className={cn(
                "flex items-start gap-1.5 text-caption",
                toneClasses[dataStateMeta[state].tone].fg,
              )}
            >
              <DataStateIcon kind={state} className="mt-px size-3.5 shrink-0" />
              Review, bantuan lintas tim, dan pekerjaan di luar Jira belum tampil:
              standup belum lengkap, bukan berarti tidak ada.
            </p>
          ) : null}
        </div>
        <section className="flex min-w-0 flex-col gap-2">
          <h4 className="text-caption text-muted-foreground">KPI peran</h4>
          {kpi.length === 0 ? (
            <p className="text-small text-muted-foreground">
              Belum ada target KPI untuk peran ini.
            </p>
          ) : (
            kpi.map((item) => <KpiPanel key={item.id} kpi={item} />)
          )}
        </section>
      </div>
    </article>
  )
}

export interface KontribusiSectionProps {
  review: WeeklyReview
  kelengkapan: KelengkapanStandup
  cakupan: string | null
  catatan: string | null
  waktuSumber: string | null
  index?: number
}

export default function KontribusiSection({
  review,
  kelengkapan,
  cakupan,
  catatan,
  waktuSumber,
  index,
}: KontribusiSectionProps) {
  const belumMulai = kelengkapan.state === "kosong"
  const kontribusi = gabungKontribusi(review.kontribusi, review.baseline, review.selesai)
  const total = totalKontribusiTim(kontribusi)
  const selesai = hasilSelesaiUnik(kontribusi, review.baseline, review.selesai)
  const kelompok = kontribusiPerPic(kontribusi, review.kpi, people)

  return (
    <SectionCard
      title="Kontribusi per PIC"
      description="Bahan coaching, berurutan abjad. Tanpa peringkat dan tanpa perbandingan jumlah chat atau tiket antar orang."
      divider
      footer={
        <SourceStamp
          source="Jira, Pumble, dan konfirmasi Ari"
          updatedAt={waktuSumber}
          state={kelengkapan.state ?? undefined}
        />
      }
      index={index}
    >
      {belumMulai ? (
        <DataState
          kind="kosong"
          variant="inline"
          title="Minggu ini belum dimulai."
          description="Kontribusi tercatat dari Jira dan standup setelah minggu berjalan."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {!kelengkapan.lengkap && kelengkapan.state ? (
            <DataState
              kind={kelengkapan.state}
              variant="inline"
              title={judulState[kelengkapan.state]}
              description={`${kelengkapan.alasan} Kontribusi di bawah bisa belum lengkap; ini bukan berarti tidak ada kontribusi.`}
              detail={[cakupan, catatan].filter(Boolean).join(". ")}
            />
          ) : null}
          {kontribusi.length > 0 ? (
            <DetailList columns={2} className="rounded-lg bg-muted p-4">
              <DetailItem
                label={
                  kelengkapan.lengkap
                    ? "Hasil yang dikerjakan tim"
                    : "Hasil yang dikerjakan tim (sementara)"
                }
              >
                <span className="tabular-nums">{formatAngka(total.hasilUnik)} hasil</span>
                <span className="block text-small text-muted-foreground">
                  Tiap hasil dihitung sekali, walau dikerjakan beberapa orang.{" "}
                  {formatAngka(selesai)} di antaranya dikonfirmasi selesai.
                </span>
              </DetailItem>
              <DetailItem label="Kontribusi di luar daftar hasil">
                <span className="tabular-nums">{formatAngka(total.kontribusiLain)}</span>
                <span className="block text-small text-muted-foreground">
                  Bantuan lintas tim dan pekerjaan di luar Jira tanpa hasil awal.
                </span>
              </DetailItem>
            </DetailList>
          ) : null}
          <div className="flex flex-col gap-3">
            {kelompok.map((data) => (
              <KartuPic key={data.person.id} data={data} kelengkapan={kelengkapan} />
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  )
}
