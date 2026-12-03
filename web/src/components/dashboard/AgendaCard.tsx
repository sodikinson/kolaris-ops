import { SectionCard, ToneBadge } from "@/components/data"
import { agendaTerdekat, SEKARANG } from "@/fixtures"
import {
  formatHariTanggal,
  formatJam,
  formatRelatif,
  formatTanggal,
} from "@/lib/format"
import { hrefRapat, rapatBerikutnya } from "@/lib/ringkasan"
import TautanKartu from "./TautanKartu"

const hariIni = formatTanggal(SEKARANG)
const berikutnya = rapatBerikutnya(agendaTerdekat, SEKARANG)

export default function AgendaCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Agenda terdekat"
      description="Tujuh hari ke depan, jam WIB."
      divider
      action={<TautanKartu href="/kalender" label="Buka Kalender" />}
      className={className}
      index={index}
      contentClassName="pt-0 px-0 pb-2"
    >
      <ul className="divide-y">
        {agendaTerdekat.map((rapat) => (
          <li key={rapat.id}>
            <a
              href={hrefRapat(rapat.id)}
              className="grid grid-cols-[8rem_8.5rem_minmax(0,1fr)_8rem] items-center gap-x-4 px-card py-3 text-small hover:bg-accent focus-visible:-outline-offset-2"
            >
              <span className="text-muted-foreground">
                {formatHariTanggal(rapat.mulai)}
              </span>
              <span className="tabular-nums text-foreground">
                {formatJam(rapat.mulai)} · {rapat.durasiMenit} menit
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">
                  {rapat.judul}
                </span>
                <span className="block truncate text-caption font-normal text-muted-foreground">
                  {rapat.jenis} · {rapat.lokasi}
                </span>
              </span>
              <span className="justify-self-end">
                {rapat.id === berikutnya?.id ? (
                  <ToneBadge tone="info" dot>
                    Berikutnya · {formatRelatif(rapat.mulai, SEKARANG)}
                  </ToneBadge>
                ) : formatTanggal(rapat.mulai) === hariIni ? (
                  <ToneBadge tone="info" dot>
                    Hari ini
                  </ToneBadge>
                ) : (
                  <span className="text-muted-foreground">
                    {formatRelatif(rapat.mulai, SEKARANG)}
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}
