import * as React from "react"
import type { GalatForm } from "@/lib/kalender"

export function useGalatForm<Kolom extends string>(galat: GalatForm<Kolom>) {
  const [disentuh, setDisentuh] = React.useState<ReadonlySet<Kolom>>(new Set())
  const [terkirim, setTerkirim] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const ditekanRef = React.useRef(false)

  React.useEffect(() => {
    const turun = (event: PointerEvent) => {
      if (event.button === 0) ditekanRef.current = true
    }
    const naik = () => {
      ditekanRef.current = false
    }
    document.addEventListener("pointerdown", turun, true)
    document.addEventListener("pointerup", naik, true)
    return () => {
      document.removeEventListener("pointerdown", turun, true)
      document.removeEventListener("pointerup", naik, true)
    }
  }, [])

  return {
    formRef,
    galat: (kolom: Kolom) =>
      terkirim || disentuh.has(kolom) ? galat[kolom] : undefined,
    // Ditunda sampai fokus mendarat dan tombol mouse dilepas: galat yang menggantikan petunjuk di antara dua elemen membuat FocusScope Radix menarik fokus ke dialog, dan baris galat baru menggeser kontrol yang sedang ditekan sebelum klik selesai.
    sentuh: (kolom: Kolom) => {
      const terapkan = () =>
        setDisentuh((sebelumnya) => new Set(sebelumnya).add(kolom))
      window.setTimeout(() => {
        if (!ditekanRef.current) terapkan()
        else
          document.addEventListener(
            "pointerup",
            () => window.setTimeout(terapkan, 0),
            { once: true, capture: true },
          )
      }, 0)
    },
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
