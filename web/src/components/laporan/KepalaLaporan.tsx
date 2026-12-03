import type { ReactNode, Ref } from "react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function KepalaLaporan({
  judul,
  headingRef,
  meta,
  actions,
  onKembali,
}: {
  judul: string
  headingRef: Ref<HTMLHeadingElement>
  meta: ReactNode
  actions?: ReactNode
  onKembali: () => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2.5"
          onClick={onKembali}
        >
          <ArrowLeft />
          Semua laporan
        </Button>
      </div>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-page-title text-foreground"
          >
            {judul}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-small text-muted-foreground">
            {meta}
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  )
}
