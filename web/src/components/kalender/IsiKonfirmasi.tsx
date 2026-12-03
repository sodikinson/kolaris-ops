import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function IsiKonfirmasi({
  judul,
  uraian,
  labelAman,
  labelDestruktif,
  onAman,
  onSetuju,
}: {
  judul: string
  uraian: string
  labelAman: string
  labelDestruktif: string
  onAman: () => void
  onSetuju: () => void
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{uraian}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type="button" variant="outline" autoFocus onClick={onAman}>
          {labelAman}
        </Button>
        <Button type="button" variant="destructive" onClick={onSetuju}>
          {labelDestruktif}
        </Button>
      </DialogFooter>
    </>
  )
}
