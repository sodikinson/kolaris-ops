import {
  DeltaChip,
  SectionCard,
  StatusBadge,
  ToneBadge,
} from "@/components/data"
import { actionStatusMeta, toneLabel, type Tone } from "@/lib/status"

const tones = Object.keys(toneLabel) as Tone[]

export default function StatusShowcase() {
  return (
    <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
      <SectionCard
        headingLevel={3}
        title="Status action"
        description="Lima status. Titik berwarna selalu disertai teks label."
        index={0}
        divider
        contentClassName="p-0"
      >
        <table className="w-full text-small">
          <thead>
            <tr className="bg-muted text-left text-caption text-muted-foreground">
              <th scope="col" className="py-2 pl-card font-medium">
                Status
              </th>
              <th scope="col" className="py-2 font-medium">
                Tone
              </th>
              <th scope="col" className="py-2 pr-card font-medium">
                Arti
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(
              [
                ["terbuka", "Belum dimulai atau belum ada tindakan."],
                ["berjalan", "Sedang dikerjakan PIC."],
                ["menunggu", "Menunggu pihak lain atau keputusan."],
                ["blocked", "Terhenti; butuh tindakan agar bisa lanjut."],
                ["selesai", "Hasil dikonfirmasi; keluar dari daftar aktif."],
              ] as const
            ).map(([status, arti]) => (
              <tr key={status}>
                <td className="py-2.5 pl-card">
                  <StatusBadge status={status} />
                </td>
                <td className="py-2.5 text-muted-foreground">
                  {toneLabel[actionStatusMeta[status].tone]}
                </td>
                <td className="py-2.5 pr-card text-muted-foreground">{arti}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionCard>

      <div className="flex flex-col gap-grid">
        <SectionCard
          headingLevel={3}
          title="Perubahan (DeltaChip)"
          description="Panah dan teks mengikuti arah; warna mengikuti baik atau buruknya arah itu."
          index={1}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-small text-muted-foreground">
            <span className="flex items-center gap-2">
              <DeltaChip value={16.8} />
              naik, baik
            </span>
            <span className="flex items-center gap-2">
              <DeltaChip value={-10.1} />
              turun, buruk
            </span>
            <span className="flex items-center gap-2">
              <DeltaChip value={-20} positiveIsGood={false} />
              turun, baik
            </span>
            <span className="flex items-center gap-2">
              <DeltaChip value={33.3} positiveIsGood={false} />
              naik, buruk
            </span>
            <span className="flex items-center gap-2">
              <DeltaChip value={0} />
              tidak berubah
            </span>
          </div>
        </SectionCard>

        <SectionCard
          headingLevel={3}
          title="Badge tone"
          description="ToneBadge generik untuk label non-status. Dengan atau tanpa titik."
          index={2}
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {tones.map((tone) => (
                <ToneBadge key={tone} tone={tone}>
                  {toneLabel[tone]}
                </ToneBadge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {tones.map((tone) => (
                <ToneBadge key={tone} tone={tone} dot>
                  {toneLabel[tone]}
                </ToneBadge>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
