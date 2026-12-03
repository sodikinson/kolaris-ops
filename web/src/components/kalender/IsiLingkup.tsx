import * as React from "react"
import { RadioCard } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatHariTanggal } from "@/lib/format"
import { labelPola, type Kejadian } from "@/lib/kalender"
import { tanggalDariKunci } from "@/lib/tanggal"

export type Lingkup = "kejadian" | "rangkaian"

export default function IsiLingkup({
  kejadian,
  onLanjut,
  onBatal,
}: {
  kejadian: Kejadian
  onLanjut: (lingkup: Lingkup) => void
  onBatal: () => void
}) {
  const [lingkup, setLingkup] = React.useState<Lingkup>("kejadian")
  const tanggalAsli = formatHariTanggal(tanggalDariKunci(kejadian.tanggalAsli))

  const opsi: { nilai: Lingkup; judul: string; uraian: string }[] = [
    {
      nilai: "kejadian",
      judul: "Pertemuan ini saja",
      uraian: `Hanya ${tanggalAsli}. Pertemuan lain dalam rangkaian tidak berubah.`,
    },
    {
      nilai: "rangkaian",
      judul: "Seluruh rangkaian",
      uraian:
        "Semua pertemuan yang belum berlangsung berubah. Pertemuan yang sudah berlangsung, atau sudah diubah atau dibatalkan satu per satu, tidak ikut berubah.",
    },
  ]

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        onLanjut(lingkup)
      }}
    >
      <DialogHeader>
        <DialogTitle>Edit pertemuan berulang</DialogTitle>
        <DialogDescription>
          {kejadian.judul} adalah bagian dari rangkaian “{labelPola(kejadian.versi)}”.
          Pilih apa yang ingin diubah.
        </DialogDescription>
      </DialogHeader>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Lingkup perubahan</legend>
        {opsi.map((item) => (
          <RadioCard
            key={item.nilai}
            name="lingkup"
            value={item.nilai}
            checked={lingkup === item.nilai}
            onChange={() => setLingkup(item.nilai)}
            autoFocus={item.nilai === "kejadian"}
          >
            <span className="text-body font-medium text-foreground">
              {item.judul}
            </span>
            <span className="text-small text-muted-foreground">
              {item.uraian}
            </span>
          </RadioCard>
        ))}
      </fieldset>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onBatal}>
          Batal
        </Button>
        <Button type="submit">Lanjut</Button>
      </DialogFooter>
    </form>
  )
}
