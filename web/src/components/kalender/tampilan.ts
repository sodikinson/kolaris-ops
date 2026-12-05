import type { JenisRapat, StatusSeri } from "@/lib/kalender"
import type { Tone } from "@/lib/status"

export const toneJenis: Record<JenisRapat, Tone> = {
  briefing: "info",
  retrospective: "info",
  "sprint-planning": "neutral",
  "sprint-review": "neutral",
  "weekly-holding": "success",
  "monthly-holding": "success",
}

export const statusSeriMeta: Record<StatusSeri, { label: string; tone: Tone }> = {
  aktif: { label: "Aktif", tone: "success" },
  "belum-dikonfirmasi": { label: "Belum dikonfirmasi", tone: "warning" },
  nonaktif: { label: "Nonaktif", tone: "neutral" },
}

export const kelasTautan =
  "rounded-sm font-medium text-primary underline-offset-4 hover:underline"

export const CATATAN_CONTOH =
  "Mode contoh: perubahan hanya tersimpan selama halaman ini terbuka."

const JEDA_KLIK_GANDA_MS = 600

// Elemen yang baru dibuang atau dibuka menggeser isi di bawah penunjuk, jadi klik kedua dari klik ganda mengenai kontrol lain. Select dan penutup dialog Radix bereaksi pada pointerdown, yang tidak membawa hitungan klik. Jeda dihitung dari frame sesudah render: tekanan kedua yang antre di belakang render yang lambat tetap tertangkap.
export function telanKlikGanda() {
  const telanKlik = (event: MouseEvent) => {
    if (event.detail > 1) {
      event.stopPropagation()
      event.preventDefault()
    }
  }
  const telanTekan = (event: Event) => event.stopPropagation()
  document.addEventListener("click", telanKlik, true)
  document.addEventListener("pointerdown", telanTekan, true)
  window.requestAnimationFrame(() =>
    window.setTimeout(() => {
      document.removeEventListener("click", telanKlik, true)
      document.removeEventListener("pointerdown", telanTekan, true)
    }, JEDA_KLIK_GANDA_MS),
  )
}
