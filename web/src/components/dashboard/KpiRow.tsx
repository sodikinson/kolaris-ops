import {
  AlarmClock,
  Briefcase,
  CalendarCheck,
  Gavel,
  Hourglass,
  type LucideIcon,
} from "lucide-react"
import { DeltaChip, SourceStamp, StatCard } from "@/components/data"
import { actions, HARI_INI, kpiMingguLalu, SEKARANG } from "@/fixtures"
import { hitungTampilan } from "@/lib/actions"
import { formatAngka } from "@/lib/format"
import { hrefTampilan, kartuKpi, type TampilanKpi } from "@/lib/ringkasan"

type Kpi = {
  icon: LucideIcon
  lastWeek?: number
  fewerIsBetter?: boolean
}

const kpi: Record<TampilanKpi, Kpi> = {
  "menunggu-ari": {
    icon: Gavel,
    lastWeek: kpiMingguLalu.keputusanAri,
    fewerIsBetter: true,
  },
  "follow-up-hari-ini": { icon: CalendarCheck },
  terlambat: {
    icon: AlarmClock,
    lastWeek: kpiMingguLalu.terlambat,
    fewerIsBetter: true,
  },
  "menunggu-pic-lain": {
    icon: Hourglass,
    lastWeek: kpiMingguLalu.menungguPicLain,
    fewerIsBetter: true,
  },
  "untuk-holding": { icon: Briefcase, lastWeek: kpiMingguLalu.untukHolding },
}

const hitung = hitungTampilan(actions, HARI_INI)

export default function KpiRow() {
  return (
    <div className="grid grid-cols-6 gap-grid wide:grid-cols-5">
      {kartuKpi.map(({ tampilan, label }, index) => {
        const { icon, lastWeek, fewerIsBetter } = kpi[tampilan]
        const value = hitung[tampilan]
        return (
          <StatCard
            key={tampilan}
            icon={icon}
            label={label}
            value={formatAngka(value)}
            href={hrefTampilan(tampilan)}
            delta={
              lastWeek ? (
                <DeltaChip
                  value={((value - lastWeek) / lastWeek) * 100}
                  positiveIsGood={!fewerIsBetter}
                  baseline="dibanding minggu lalu"
                  title="Dibanding minggu lalu"
                />
              ) : undefined
            }
            footer={<SourceStamp source="Action Tracker" updatedAt={SEKARANG} />}
            className={
              index < 3 ? "col-span-2 wide:col-span-1" : "col-span-3 wide:col-span-1"
            }
            index={index}
          />
        )
      })}
    </div>
  )
}
