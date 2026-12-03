export type Tone = "neutral" | "info" | "warning" | "danger" | "success"

export type ToneClasses = {
  fg: string
  soft: string
  solid: string
}

export const toneClasses: Record<Tone, ToneClasses> = {
  neutral: {
    fg: "text-tone-neutral-fg",
    soft: "bg-tone-neutral-soft",
    solid: "bg-tone-neutral-solid",
  },
  info: {
    fg: "text-tone-info-fg",
    soft: "bg-tone-info-soft",
    solid: "bg-tone-info-solid",
  },
  warning: {
    fg: "text-tone-warning-fg",
    soft: "bg-tone-warning-soft",
    solid: "bg-tone-warning-solid",
  },
  danger: {
    fg: "text-tone-danger-fg",
    soft: "bg-tone-danger-soft",
    solid: "bg-tone-danger-solid",
  },
  success: {
    fg: "text-tone-success-fg",
    soft: "bg-tone-success-soft",
    solid: "bg-tone-success-solid",
  },
}

export const toneLabel: Record<Tone, string> = {
  neutral: "Netral",
  info: "Informasi",
  warning: "Perlu perhatian",
  danger: "Bermasalah",
  success: "Baik",
}

export type ActionStatus =
  | "terbuka"
  | "berjalan"
  | "menunggu"
  | "blocked"
  | "selesai"

export type ActionStatusMeta = {
  label: string
  tone: Tone
}

export const actionStatusMeta: Record<ActionStatus, ActionStatusMeta> = {
  terbuka: { label: "Terbuka", tone: "neutral" },
  berjalan: { label: "Berjalan", tone: "info" },
  menunggu: { label: "Menunggu", tone: "warning" },
  blocked: { label: "Blocked", tone: "danger" },
  selesai: { label: "Selesai", tone: "success" },
}

export type DataStateKind =
  | "kosong"
  | "belum-sinkron"
  | "parsial"
  | "offline"
  | "gagal"

export type DataStateIconName =
  | "inbox"
  | "refresh-cw-off"
  | "triangle-alert"
  | "wifi-off"
  | "circle-x"

export type DataStateMeta = {
  title: string
  description: string
  tone: Tone
  icon: DataStateIconName
}

export const dataStateMeta: Record<DataStateKind, DataStateMeta> = {
  kosong: {
    title: "Belum ada data",
    description: "Data akan tampil di sini setelah ditambahkan atau diimpor.",
    tone: "neutral",
    icon: "inbox",
  },
  "belum-sinkron": {
    title: "Belum disinkronkan",
    description:
      "Sumber ini belum pernah ditarik. Jalankan sinkronisasi untuk melihat data terbaru.",
    tone: "info",
    icon: "refresh-cw-off",
  },
  parsial: {
    title: "Data parsial",
    description:
      "Sebagian data belum berhasil diambil, sehingga angka di sini bisa belum lengkap.",
    tone: "warning",
    icon: "triangle-alert",
  },
  offline: {
    title: "Offline",
    description:
      "Tidak ada koneksi ke sumber. Menampilkan data terakhir yang tersimpan.",
    tone: "neutral",
    icon: "wifi-off",
  },
  gagal: {
    title: "Gagal",
    description:
      "Pengambilan data gagal. Coba lagi atau periksa pengaturan integrasi.",
    tone: "danger",
    icon: "circle-x",
  },
}

export function teksTanpaWaktu(state?: DataStateKind): string | null {
  if (state === "kosong") return null
  return state === "belum-sinkron"
    ? "Belum pernah disinkronkan"
    : "Belum pernah diperbarui"
}
