import type { Ref } from "react"
import { CountTabs } from "@/components/data"
import { TAMPILAN, tampilanMeta, type Tampilan } from "@/lib/actions"
import type { Tone } from "@/lib/status"

const toneCacah: Partial<Record<Tampilan, Tone>> = {
  terlambat: "danger",
  "menunggu-ari": "warning",
}

export function TampilanTabs({
  hitung,
  listRef,
}: {
  hitung: Record<Tampilan, number>
  listRef: Ref<HTMLDivElement>
}) {
  return (
    <CountTabs
      ariaLabel="Tampilan action"
      listRef={listRef}
      items={TAMPILAN.map((tampilan) => ({
        value: tampilan,
        label: tampilanMeta[tampilan].label,
        count: hitung[tampilan],
        tone: hitung[tampilan] > 0 ? toneCacah[tampilan] : undefined,
      }))}
    />
  )
}
