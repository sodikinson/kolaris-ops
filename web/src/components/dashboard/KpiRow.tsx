import * as React from "react"
import {
  AlarmClock,
  Briefcase,
  CalendarCheck,
  Gavel,
  Hourglass,
  type LucideIcon,
} from "lucide-react"
import { SourceStamp, StatCard } from "@/components/data"
import { GagalMuat } from "@/components/data/GagalMuat"
import { BarMemuat, StempelMemuat } from "@/components/data/Memuat"
import { useDataAction } from "@/components/data/useDataAction"
import { hitungTampilan } from "@/lib/actions"
import { formatAngka } from "@/lib/format"
import { hrefTampilan, kartuKpi, type TampilanKpi } from "@/lib/ringkasan"

const ikon: Record<TampilanKpi, LucideIcon> = {
  "menunggu-ari": Gavel,
  "follow-up-hari-ini": CalendarCheck,
  terlambat: AlarmClock,
  "menunggu-pic-lain": Hourglass,
  "untuk-holding": Briefcase,
}

export default function KpiRow() {
  const { keadaan, muatUlang } = useDataAction()
  const barisRef = React.useRef<HTMLDivElement>(null)
  const pulihRef = React.useRef(false)
  if (keadaan.jenis === "gagal") pulihRef.current = true

  React.useEffect(() => {
    if (keadaan.jenis === "siap" && pulihRef.current) {
      barisRef.current?.querySelector("a")?.focus()
    }
  }, [keadaan.jenis])

  const siap = keadaan.jenis === "siap" ? keadaan.data : null
  const hitung = siap ? hitungTampilan(siap.items, siap.hariIni) : null

  return (
    <>
      {keadaan.jenis === "gagal" ? (
        <GagalMuat
          variant="inline"
          galat={keadaan.galat}
          mencoba={keadaan.mencoba}
          onCobaLagi={muatUlang}
        />
      ) : null}
      <div
        ref={barisRef}
        aria-busy={keadaan.jenis === "memuat"}
        className="grid grid-cols-6 gap-grid wide:grid-cols-5"
      >
        {kartuKpi.map(({ tampilan, label }, index) => (
          <StatCard
            key={tampilan}
            icon={ikon[tampilan]}
            label={label}
            value={
              hitung ? (
                formatAngka(hitung[tampilan])
              ) : keadaan.jenis === "memuat" ? (
                <>
                  <BarMemuat className="inline-block h-6 w-10 align-middle" />
                  <span className="sr-only">Memuat</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">Tidak tersedia</span>
                </>
              )
            }
            href={hrefTampilan(tampilan)}
            footer={
              siap ? (
                <SourceStamp source="Action Tracker" updatedAt={siap.sekarang} />
              ) : keadaan.jenis === "memuat" ? (
                <StempelMemuat source="Action Tracker" />
              ) : (
                <SourceStamp source="Action Tracker" updatedAt={null} />
              )
            }
            className={
              index < 3
                ? "col-span-2 wide:col-span-1"
                : "col-span-3 wide:col-span-1"
            }
            index={index}
          />
        ))}
      </div>
    </>
  )
}
