import type { CSSProperties, ReactNode } from "react"
import { RefreshCw } from "lucide-react"
import { DataState, SectionCard, SourceStamp } from "@/components/data"
import { Button } from "@/components/ui/button"
import { SEKARANG } from "@/fixtures"
import { dataStateMeta, type DataStateKind } from "@/lib/status"

const kinds = Object.keys(dataStateMeta) as DataStateKind[]

const retry = (
  <Button size="sm" variant="outline">
    <RefreshCw />
    Coba lagi
  </Button>
)

const sync = (
  <Button size="sm">
    <RefreshCw />
    Sinkronkan sekarang
  </Button>
)

const detail: Partial<Record<DataStateKind, string>> = {
  parsial: "Pumble: 3 dari 5 channel standup tertarik.",
  offline: "Terakhir tersimpan 2 Des 2026 09.32 WIB.",
  gagal: "Jira menjawab 401. Periksa token di Pengaturan > Integrasi.",
}

const action: Partial<Record<DataStateKind, ReactNode>> = {
  "belum-sinkron": sync,
  gagal: retry,
}

export default function DataStateShowcase() {
  return (
    <div className="flex flex-col gap-grid">
      <div className="grid grid-cols-1 gap-grid lg:grid-cols-2 xl:grid-cols-6">
        {kinds.map((kind, index) => (
          <DataState
            key={kind}
            kind={kind}
            detail={detail[kind]}
            action={action[kind]}
            className={index < 3 ? "reveal xl:col-span-2" : "reveal xl:col-span-3"}
            style={{ "--reveal-index": index } as CSSProperties}
          />
        ))}
      </div>

      <SectionCard
        headingLevel={3}
        title="Varian inline"
        description="Untuk di dalam kartu atau tabel. Tidak membuat kartu bersarang."
        index={5}
      >
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {kinds.map((kind) => (
            <DataState
              key={kind}
              kind={kind}
              variant="inline"
              detail={detail[kind]}
              action={action[kind]}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        headingLevel={3}
        title="Stempel sumber (SourceStamp)"
        description="Selalu di dekat angka yang dipakai untuk keputusan: sumber, waktu pembaruan, dan keadaan data bila tidak normal."
        index={6}
      >
        <div className="grid grid-cols-1 gap-x-grid gap-y-3 lg:grid-cols-2">
          <SourceStamp source="Action Tracker" updatedAt={SEKARANG} />
          <SourceStamp
            source="Jira"
            updatedAt={null}
            state="belum-sinkron"
          />
          <SourceStamp
            source="Pumble"
            updatedAt="2026-12-02T01:10:00Z"
            state="parsial"
          />
          <SourceStamp
            source="Jira"
            updatedAt="2026-12-01T09:30:00Z"
            state="offline"
          />
          <SourceStamp
            source="Pumble"
            updatedAt="2026-11-30T08:00:00Z"
            state="gagal"
          />
          <SourceStamp source="Retrospective" updatedAt={null} />
          <SourceStamp source="Dokumen" updatedAt={null} state="kosong" />
        </div>
      </SectionCard>
    </div>
  )
}
