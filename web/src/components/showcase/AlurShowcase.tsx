import * as React from "react"
import {
  CountTabs,
  MetricList,
  RadioCard,
  SectionCard,
  SectionHeading,
  Stepper,
} from "@/components/data"
import { Tabs, TabsContent } from "@/components/ui/tabs"

const langkah = [
  { id: "pilih", label: "Pilih paket", status: "selesai" },
  { id: "validasi", label: "Validasi", status: "sekarang" },
  { id: "pulihkan", label: "Pulihkan", status: "berikutnya" },
] as const

const langkahPerbaikan = [
  { id: "periode", label: "Periode", status: "selesai", caption: "Sudah dilihat" },
  { id: "narasi", label: "Narasi", status: "perlu-diperbaiki" },
  { id: "tinjau", label: "Tinjau", status: "sekarang" },
] as const

const langkahDitolak = [
  { id: "pilih", label: "Pilih paket", status: "selesai" },
  { id: "validasi", label: "Validasi", status: "ditolak", caption: "Checksum tidak cocok" },
  { id: "pulihkan", label: "Pulihkan", status: "berikutnya" },
] as const

export default function AlurShowcase() {
  const uid = React.useId()
  const [pilihan, setPilihan] = React.useState("mingguan")
  const [tab, setTab] = React.useState("aktif")

  return (
    <div className="flex flex-col gap-grid">
      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <SectionCard
          headingLevel={3}
          title="Stepper"
          description="Urutan langkah dengan status berupa teks, ikon, dan garis berwarna: selesai, sekarang, ditolak, perlu diperbaiki (langkah yang sudah dilihat tetapi masih punya galat), berikutnya. Tanpa onSelect berupa daftar; dengan onSelect tiap langkah menjadi tombol."
          index={0}
        >
          <div className="flex flex-col gap-5">
            <Stepper items={langkah} ariaLabel="Contoh langkah restore" />
            <Stepper items={langkahDitolak} ariaLabel="Contoh langkah restore ditolak" />
            <Stepper items={langkahPerbaikan} ariaLabel="Contoh langkah yang perlu diperbaiki" />
          </div>
        </SectionCard>

        <SectionCard
          headingLevel={3}
          title="RadioCard"
          description="Pilihan tunggal dengan penjelasan. Seluruh kartu bisa diklik; yang terpilih bergaris merek."
          index={1}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Frekuensi laporan</legend>
            {[
              ["mingguan", "Mingguan", "Satu snapshot tiap Jumat."],
              ["bulanan", "Bulanan", "Gabungan laporan mingguan dalam satu bulan."],
            ].map(([nilai, judul, uraian]) => (
              <RadioCard
                key={nilai}
                name={`${uid}-frekuensi`}
                value={nilai}
                checked={pilihan === nilai}
                onChange={() => setPilihan(nilai!)}
              >
                <span className="text-small font-medium text-foreground">{judul}</span>
                <span className="text-small text-muted-foreground">{uraian}</span>
              </RadioCard>
            ))}
          </fieldset>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <SectionCard
          headingLevel={3}
          title="CountTabs"
          description="Tab berbentuk pil dengan jumlah baris. Warna jumlah hanya muncul saat angkanya perlu perhatian."
          index={2}
        >
          <Tabs value={tab} onValueChange={setTab}>
            <CountTabs
              ariaLabel="Contoh tampilan"
              items={[
                { value: "aktif", label: "Aktif", count: 20 },
                { value: "terlambat", label: "Terlambat", count: 4, tone: "danger" },
                { value: "menunggu", label: "Menunggu Ari", count: 4, tone: "warning" },
                { value: "selesai", label: "Selesai", count: 0 },
              ]}
            />
            <TabsContent value={tab} className="pt-3 text-small text-muted-foreground">
              Tampilan terpilih: {tab}. Isi tab berupa tabel di halaman nyata.
            </TabsContent>
          </Tabs>
        </SectionCard>

        <div className="flex flex-col gap-grid">
          <SectionHeading
            id={`${uid}-judul`}
            level={3}
            title="SectionHeading"
            description="Judul h2 atau h3 untuk blok di atas tabel atau daftar yang tidak berada dalam kartu."
          />
          <MetricList
            items={[
              { label: "Terlambat", value: "4", tone: "danger", href: "/actions?tampilan=terlambat" },
              { label: "Menunggu Ari", value: "4", tone: "warning", href: "/actions?tampilan=menunggu-ari" },
              { label: "Tanpa tautan", value: "7" },
            ]}
          />
        </div>
      </div>
    </div>
  )
}
