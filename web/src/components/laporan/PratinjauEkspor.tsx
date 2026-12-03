import * as React from "react"
import { FileSpreadsheet, Presentation } from "lucide-react"
import { Notice, SectionCard } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  bangunSlide,
  bangunWorkbook,
  type SnapshotLaporan,
} from "@/lib/laporan"
import PratinjauSlide from "./PratinjauSlide"
import PratinjauWorkbook from "./PratinjauWorkbook"

interface PesanEkspor {
  jenis: string
  berkas: string
}

function PanelEkspor({
  id,
  judul,
  deskripsi,
  identitas,
  children,
}: {
  id: string
  judul: string
  deskripsi: string
  identitas: string
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-lg border bg-muted p-4"
    >
      <div className="flex flex-col gap-1">
        <h4 id={id} className="text-body font-semibold text-foreground">
          {judul}
        </h4>
        <p className="text-small text-muted-foreground">{deskripsi}</p>
        <p className="font-mono text-caption text-muted-foreground">{identitas}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

export default function PratinjauEkspor({
  snapshot,
}: {
  snapshot: SnapshotLaporan
}) {
  const slide = React.useMemo(() => bangunSlide(snapshot), [snapshot])
  const holding = React.useMemo(() => bangunWorkbook(snapshot, "holding"), [snapshot])
  const internal = React.useMemo(() => bangunWorkbook(snapshot, "internal"), [snapshot])
  const [pesan, setPesan] = React.useState<PesanEkspor | null>(null)
  const pemicuRef = React.useRef<HTMLButtonElement | null>(null)
  const uid = React.useId()
  const identitas = `${snapshot.id} · Revisi ${snapshot.revisi}`

  const ekspor =
    (jenis: string, berkas: string) =>
    (event: React.MouseEvent<HTMLButtonElement>) => {
      pemicuRef.current = event.currentTarget
      setPesan({ jenis, berkas })
    }

  return (
    <SectionCard
      headingLevel={3}
      title="Ekspor dan pratinjau"
      description="Materi Holding dan ekspor internal rinci berasal dari snapshot dan revisi yang sama."
      divider
    >
      <div className="flex flex-col gap-grid">
        <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
          <PanelEkspor
            id={`${uid}-holding`}
            judul="Materi Holding"
            deskripsi="Untuk rapat Holding: hanya item yang dipilih. Detail coaching dan dokumen HR tidak ikut kecuali dipilih secara eksplisit."
            identitas={identitas}
          >
            <Button
              type="button"
              variant="outline"
              className="bg-card"
              onClick={ekspor("Materi Holding", "PPTX")}
            >
              <Presentation />
              Ekspor PPTX
            </Button>
            <Button
              type="button"
              variant="outline"
              className="bg-card"
              onClick={ekspor("Materi Holding", "XLSX")}
            >
              <FileSpreadsheet />
              Ekspor XLSX
            </Button>
          </PanelEkspor>
          <PanelEkspor
            id={`${uid}-internal`}
            judul="Ekspor internal rinci"
            deskripsi="Untuk Ari: semua item termasuk yang tidak dipilih untuk Holding, ditambah rincian sumber data. Tidak untuk dibagikan."
            identitas={identitas}
          >
            <Button
              type="button"
              variant="outline"
              className="bg-card"
              onClick={ekspor("Ekspor internal rinci", "XLSX")}
            >
              <FileSpreadsheet />
              Ekspor XLSX internal
            </Button>
          </PanelEkspor>
        </div>

        {pesan ? (
          <Notice
            tone="info"
            title={`${pesan.jenis} (${pesan.berkas}) belum bisa dibuat di tahap ini`}
            onDismiss={() => {
              setPesan(null)
              pemicuRef.current?.focus()
            }}
          >
            Berkas dibuat oleh server lokal di tahap berikutnya. Pratinjau di
            bawah menunjukkan isi yang akan diekspor dari snapshot{" "}
            <span className="font-mono">{snapshot.id}</span> revisi{" "}
            {snapshot.revisi}; angkanya tidak berubah walau data sumber berubah.
          </Notice>
        ) : null}

        <div className="flex flex-col gap-3">
          <h4 className="text-body font-semibold text-foreground">
            Pratinjau isi ekspor
          </h4>
          <Tabs defaultValue="slide" className="gap-3">
            <TabsList aria-label="Jenis pratinjau">
              <TabsTrigger value="slide" className="px-3">
                Slide Holding (PPTX)
              </TabsTrigger>
              <TabsTrigger value="holding" className="px-3">
                Workbook Holding (XLSX)
              </TabsTrigger>
              <TabsTrigger value="internal" className="px-3">
                Ekspor internal (XLSX)
              </TabsTrigger>
            </TabsList>
            <TabsContent value="slide">
              <PratinjauSlide slide={slide} />
            </TabsContent>
            <TabsContent value="holding">
              <PratinjauWorkbook sheets={holding} />
            </TabsContent>
            <TabsContent value="internal">
              <PratinjauWorkbook sheets={internal} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SectionCard>
  )
}
