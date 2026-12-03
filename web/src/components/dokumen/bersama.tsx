import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const kelasTautan =
  "rounded-sm text-primary underline underline-offset-2 hover:text-brand-strong"

export function Tautan({ className, ...props }: ComponentProps<"a">) {
  return <a className={cn(kelasTautan, className)} {...props} />
}

export function idDokumenDariTautan(href: string): string | null {
  if (!href.startsWith("/dokumen?")) return null
  return new URL(href, "http://lokal").searchParams.get("id")
}

export const labelKegagalan = {
  berpassword: "Berpassword",
  "konversi-gagal": "Konversi gagal",
  "libreoffice-belum-terpasang": "LibreOffice belum terpasang",
  "format-belum-didukung": "Format belum didukung",
} as const
