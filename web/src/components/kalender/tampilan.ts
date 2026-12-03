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
