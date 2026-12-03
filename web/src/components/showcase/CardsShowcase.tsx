import { ArrowUpRight, Briefcase, Gavel, Hourglass } from "lucide-react"
import {
  DeltaChip,
  DetailItem,
  DetailList,
  MetricList,
  ProgressRow,
  SectionCard,
  SignalList,
  SourceStamp,
  StatCard,
  StatusBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { SEKARANG, actorNames } from "@/fixtures"
import { formatTanggal } from "@/lib/format"
import { tanggalDariKunci } from "@/lib/tanggal"

const stamp = <SourceStamp source="Action Tracker" updatedAt={SEKARANG} />

export default function CardsShowcase() {
  return (
    <div className="flex flex-col gap-grid">
      <div className="grid grid-cols-1 gap-grid lg:grid-cols-3">
        <StatCard
          icon={Gavel}
          label="Dengan delta"
          value="4"
          delta={<DeltaChip value={-20} positiveIsGood={false} />}
          footer={stamp}
          index={0}
        />
        <StatCard
          icon={Hourglass}
          label="Tanpa delta"
          value="6"
          footer={stamp}
          index={1}
        />
        <StatCard
          icon={Briefcase}
          label="Seluruh kartu menjadi tautan"
          value="7"
          delta={<DeltaChip value={16.8} />}
          footer={stamp}
          href="#kartu"
          index={2}
        />
      </div>

      <div className="grid grid-cols-1 gap-grid lg:grid-cols-3">
        <SectionCard
          headingLevel={3}
          title="SectionCard polos"
          description="Judul, deskripsi, isi. Tanpa pemisah."
          index={3}
        >
          <p className="text-small text-muted-foreground">
            Isi kartu memakai padding 20px. Header memakai 16px 20px.
          </p>
        </SectionCard>
        <SectionCard
          headingLevel={3}
          title="Dengan pemisah"
          description="Garis tipis di bawah header, seperti pada referensi."
          divider
          action={
            <Button
              asChild
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
            >
              <a href="#kartu" aria-label="Buka bagian Kartu">
                <ArrowUpRight />
              </a>
            </Button>
          }
          index={4}
        >
          <p className="text-small text-muted-foreground">
            Slot aksi di kanan atas untuk tautan atau menu.
          </p>
        </SectionCard>
        <SectionCard
          headingLevel={3}
          title="Dengan footer"
          description="Footer memuat stempel sumber."
          footer={stamp}
          index={5}
        >
          <p className="text-small text-muted-foreground">
            Footer selalu menempel di dasar kartu, sejajar antar kartu pada
            satu baris.
          </p>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-grid xl:grid-cols-3">
        <SectionCard headingLevel={3} title="MetricList" description="Titik tone, label, nilai. Status ditulis di dalam nilai." divider index={6}>
          <MetricList
            items={[
              { label: "Uptime", value: "Baik · 99,98%", tone: "success" },
              { label: "Insiden", value: "Bermasalah · 2 aktif", tone: "danger" },
              { label: "Waktu respons", value: "220 ms" },
              { label: "Antrian sinkron", value: "Tertunda · 3 item", tone: "warning" },
            ]}
          />
        </SectionCard>
        <SectionCard headingLevel={3} title="ProgressRow" description="Pembilang dan penyebut selalu tertulis." divider index={7}>
          <div className="flex flex-col gap-4">
            <ProgressRow label="Mode hitung" pembilang={7} penyebut={10} />
            <ProgressRow label="Mode persen" percent={42} />
            <ProgressRow label="Selesai" pembilang={10} penyebut={10} />
            <ProgressRow
              label="Tanpa baseline"
              pembilang={0}
              penyebut={0}
              unavailableText="Baseline belum tersedia"
            />
          </div>
        </SectionCard>
        <SectionCard headingLevel={3} title="SignalList" description="Biasa, tautan, atau bisa dibuka." divider index={8}>
          <SignalList
            items={[
              { tone: "danger", text: "Baris biasa dengan tone bahaya" },
              {
                tone: "warning",
                text: "Baris tautan dengan panah",
                href: "#kartu",
              },
              {
                tone: "info",
                text: "Baris yang bisa dibuka",
                detail:
                  "Panel detail muncul di bawah baris. Native details/summary, bisa dibuka dengan Enter atau Spasi.",
              },
              { tone: "success", text: "Baris sukses" },
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard
        headingLevel={3}
        title="DetailList"
        description="Daftar label-nilai untuk detail: dl/dt/dd, satu sampai tiga kolom. DetailItem membentang lewat className."
        divider
        index={9}
      >
        <div className="flex flex-col divide-y">
          <div className="flex flex-col gap-3 pb-5">
            <p className="font-mono text-caption text-muted-foreground">
              columns={"{1}"}
            </p>
            <DetailList columns={1}>
              <DetailItem label="PIC">{actorNames.sekar}</DetailItem>
              <DetailItem label="Pihak yang bertindak berikutnya">
                {actorNames.ari}
              </DetailItem>
            </DetailList>
          </div>
          <div className="flex flex-col gap-3 py-5">
            <p className="font-mono text-caption text-muted-foreground">
              columns={"{2}"}
            </p>
            <DetailList columns={2}>
              <DetailItem label="Status">
                <StatusBadge status="menunggu" />
              </DetailItem>
              <DetailItem label="Follow-up">{formatTanggal(tanggalDariKunci("2026-12-02"))}</DetailItem>
              <DetailItem label="Sumber" className="col-span-2">
                Jira ATL-118, standup Pumble 30 Nov
              </DetailItem>
            </DetailList>
          </div>
          <div className="flex flex-col gap-3 pt-5">
            <p className="font-mono text-caption text-muted-foreground">
              columns={"{3}"}
            </p>
            <DetailList columns={3}>
              <DetailItem label="Proyek">Portal Mitra Atlas</DetailItem>
              <DetailItem label="PIC">{actorNames.sekar}</DetailItem>
              <DetailItem label="Deadline hasil">{formatTanggal(tanggalDariKunci("2026-12-04"))}</DetailItem>
              <DetailItem label="Pertanyaan atau keputusan" className="col-span-3">
                Setujui skema bagi hasil 70/30 untuk mitra tahap satu?
              </DetailItem>
            </DetailList>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
