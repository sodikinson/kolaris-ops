import { Button } from "@/components/ui/button"
import { perluMulai, type GalatApi } from "@/lib/api"
import { DataState } from "./DataState"

export function GagalMuat({
  galat,
  mencoba,
  onCobaLagi,
  variant = "full",
  judul = "Action belum dapat dimuat.",
  className,
}: {
  galat: GalatApi
  mencoba: boolean
  onCobaLagi: () => void
  variant?: "full" | "inline"
  judul?: string
  className?: string
}) {
  return (
    <DataState
      kind="gagal"
      variant={variant}
      className={className}
      title={judul}
      description={
        perluMulai(galat) ? (
          <>
            {galat.galat} Mulai aplikasi dengan{" "}
            <code className="font-mono">./mulai.sh</code>, lalu coba lagi.
          </>
        ) : (
          `${galat.galat} Coba lagi atau muat ulang halaman.`
        )
      }
      action={
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-disabled={mencoba}
          onClick={() => {
            if (!mencoba) onCobaLagi()
          }}
        >
          {mencoba ? "Mencoba lagi…" : "Coba lagi"}
        </Button>
      }
    />
  )
}
