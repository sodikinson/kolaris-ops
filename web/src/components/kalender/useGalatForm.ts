import * as React from "react"
import type { GalatForm } from "@/lib/kalender"

export function useGalatForm<Kolom extends string>(galat: GalatForm<Kolom>) {
  const [disentuh, setDisentuh] = React.useState<ReadonlySet<Kolom>>(new Set())
  const [terkirim, setTerkirim] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)

  return {
    formRef,
    galat: (kolom: Kolom) =>
      terkirim || disentuh.has(kolom) ? galat[kolom] : undefined,
    sentuh: (kolom: Kolom) =>
      setDisentuh((sebelumnya) => new Set(sebelumnya).add(kolom)),
    kirim: (valid: boolean) => {
      setTerkirim(true)
      if (!valid) {
        requestAnimationFrame(() =>
          formRef.current
            ?.querySelector<HTMLElement>('[aria-invalid="true"]')
            ?.focus(),
        )
      }
    },
  }
}
