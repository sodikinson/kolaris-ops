import {
  SectionCard,
  SignalList,
  SourceStamp,
  type SignalItem,
} from "@/components/data"
import {
  actions,
  HARI_INI,
  pekanTerakhir,
  retroSelesaiPada,
  SEKARANG,
  sumberSinkron,
} from "@/fixtures"
import { formatAngka, formatPersen, formatTanggalPendek } from "@/lib/format"
import { daftarKpi, hrefAction, hrefRetro, hrefTampilan } from "@/lib/ringkasan"
import { tanggalDariKunci } from "@/lib/tanggal"
import TautanKartu from "./TautanKartu"

const daftar = daftarKpi(actions, HARI_INI)
const keputusanAri = daftar["menunggu-ari"]
const terlambat = daftar.terlambat
const untukHolding = daftar["untuk-holding"]
const terdekat = keputusanAri[0]
const pumble = sumberSinkron.find((sumber) => sumber.id === "pumble")

const waktuSumber = [
  SEKARANG,
  pumble?.berhasilPada ?? null,
  retroSelesaiPada,
]
const tercatat = waktuSumber.filter((waktu) => waktu !== null)
const waktuTerlama =
  tercatat.length < waktuSumber.length
    ? null
    : new Date(Math.min(...tercatat.map((waktu) => new Date(waktu).getTime())))

const items: SignalItem[] = [
  {
    id: "terlambat",
    tone: "danger",
    text: `${formatAngka(terlambat.length)} action melewati tanggal follow-up, ${formatAngka(terlambat.filter((item) => item.status === "blocked").length)} di antaranya berstatus Blocked`,
    href: hrefTampilan("terlambat"),
  },
  {
    id: "keputusan",
    tone: "warning",
    text: terdekat
      ? `${formatAngka(keputusanAri.length)} keputusan menunggu Ari. Terdekat ${terdekat.key}, deadline ${formatTanggalPendek(tanggalDariKunci(terdekat.deadline))}`
      : "Tidak ada keputusan yang menunggu Ari",
    href: terdekat
      ? hrefAction(terdekat.id)
      : hrefTampilan("menunggu-ari"),
  },
  {
    id: "pumble",
    tone: "warning",
    text: `Pumble belum lengkap: ${pumble?.cakupan ?? "cakupan parsial"}`,
    href: "/pengaturan/integrasi",
  },
  {
    id: "holding",
    tone: "info",
    text: `${formatAngka(untukHolding.length)} item disiapkan untuk weekly Holding Jumat`,
    href: hrefTampilan("untuk-holding"),
  },
  {
    id: "komitmen",
    tone: "success",
    text: `Komitmen minggu ${pekanTerakhir.label} terpenuhi ${pekanTerakhir.pembilang}/${pekanTerakhir.penyebut} (${formatPersen(pekanTerakhir.persen, { fractionDigits: 1 })})`,
    href: hrefRetro(pekanTerakhir.mulai),
  },
]

export default function PerhatianCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Perlu perhatian"
      description="Sinyal yang membutuhkan keputusan atau tindak lanjut Ari."
      divider
      action={<TautanKartu href="/actions" label="Buka Action Tracker" />}
      footer={
        <SourceStamp
          source="Action Tracker, Pumble, Retrospective"
          updatedAt={waktuTerlama}
          state={pumble?.state ?? undefined}
        />
      }
      className={className}
      index={index}
      contentClassName="pt-3"
    >
      <SignalList items={items} />
    </SectionCard>
  )
}
