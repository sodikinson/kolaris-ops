import { Field, ToneBadge } from "@/components/data"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { WeeklyReview } from "@/fixtures/retro"
import { formatHariTanggal } from "@/lib/format"
import type { StatusPekan } from "@/lib/retro"
import type { Tone } from "@/lib/status"
import { labelRentang } from "@/lib/tanggal"

const statusMeta: Record<StatusPekan, { label: string; tone: Tone; opsi: string }> = {
  mendatang: { label: "Belum dimulai", tone: "neutral", opsi: "Minggu depan" },
  berjalan: { label: "Berjalan", tone: "info", opsi: "Minggu ini" },
  selesai: { label: "Selesai", tone: "success", opsi: "Selesai" },
}

export interface PekanBarProps {
  daftar: readonly WeeklyReview[]
  terpilih: WeeklyReview
  statusPerPekan: Record<string, StatusPekan>
  sekarang: Date
  onPilih: (id: string) => void
}

export default function PekanBar({
  daftar,
  terpilih,
  statusPerPekan,
  sekarang,
  onPilih,
}: PekanBarProps) {
  const status = statusPerPekan[terpilih.id]!
  const meta = statusMeta[status]

  return (
    <Card className="flex-row flex-wrap items-end gap-x-6 gap-y-3 px-card py-4">
      <Field label="Minggu kerja" className="w-72">
        {(control) => (
          <Select value={terpilih.id} onValueChange={onPilih}>
            <SelectTrigger {...control} className="w-full">
              <SelectValue>
                {labelRentang(terpilih.mulai, terpilih.selesai)} · {meta.opsi}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {daftar.map((pekan) => (
                <SelectItem key={pekan.id} value={pekan.id}>
                  {labelRentang(pekan.mulai, pekan.selesai)} ·{" "}
                  {statusMeta[statusPerPekan[pekan.id]!].opsi}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
      <div className="flex min-h-9 items-center gap-3">
        <ToneBadge tone={meta.tone} dot>
          {meta.label}
        </ToneBadge>
        <p className="text-small text-muted-foreground">
          Senin sampai Jumat · hari ini {formatHariTanggal(sekarang)}
        </p>
      </div>
      {terpilih.tautan.length > 0 ? (
        <nav
          aria-label="Dokumen terkait minggu ini"
          className="flex basis-full flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3"
        >
          <span className="text-caption text-muted-foreground">Terkait:</span>
          {terpilih.tautan.map((tautan) => (
            <a
              key={tautan.href}
              href={tautan.href}
              className="rounded-sm text-small font-medium text-primary underline-offset-4 hover:underline"
            >
              {tautan.label}
            </a>
          ))}
        </nav>
      ) : null}
    </Card>
  )
}
