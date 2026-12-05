import type { MouseEvent, ReactNode } from "react"
import {
  uraiMarkdown,
  type BlokMd,
  type InlineMd,
} from "@/lib/dokumen"
import { Tautan } from "./bersama"

interface Props {
  isi: string
  saatTautan?: (href: string, pemicu: HTMLElement) => boolean
}

function Inline({
  isi,
  saatTautan,
}: {
  isi: readonly InlineMd[]
  saatTautan: Props["saatTautan"]
}): ReactNode {
  return isi.map((bagian, i) => {
    switch (bagian.t) {
      case "teks":
        return bagian.v
      case "tebal":
        return (
          <strong key={i} className="font-semibold">
            <Inline isi={bagian.v} saatTautan={saatTautan} />
          </strong>
        )
      case "miring":
        return (
          <em key={i}>
            <Inline isi={bagian.v} saatTautan={saatTautan} />
          </em>
        )
      case "kode":
        return (
          <code
            key={i}
            className="rounded-sm bg-muted px-1 font-mono text-small wrap-break-word"
          >
            {bagian.v}
          </code>
        )
      case "tautan":
        return (
          <Tautan
            key={i}
            href={bagian.href}
            onClick={(event: MouseEvent<HTMLAnchorElement>) => {
              if (saatTautan?.(bagian.href, event.currentTarget)) {
                event.preventDefault()
              }
            }}
          >
            <Inline isi={bagian.v} saatTautan={saatTautan} />
          </Tautan>
        )
    }
  })
}

function Blok({
  blok,
  tingkat,
  saatTautan,
}: {
  blok: BlokMd
  tingkat: number
  saatTautan: Props["saatTautan"]
}) {
  switch (blok.t) {
    case "judul":
      if (tingkat === 3) {
        return (
          <h3 className="text-card-title">
            <Inline isi={blok.isi} saatTautan={saatTautan} />
          </h3>
        )
      }
      if (tingkat === 4) {
        return (
          <h4 className="text-body font-semibold">
            <Inline isi={blok.isi} saatTautan={saatTautan} />
          </h4>
        )
      }
      return (
        <h5 className="text-small font-semibold">
          <Inline isi={blok.isi} saatTautan={saatTautan} />
        </h5>
      )
    case "paragraf":
      return (
        <p className="wrap-break-word">
          <Inline isi={blok.isi} saatTautan={saatTautan} />
        </p>
      )
    case "daftar": {
      const Daftar = blok.berurutan ? "ol" : "ul"
      return (
        <Daftar
          className={
            blok.berurutan
              ? "flex list-decimal flex-col gap-1 pl-5"
              : "flex list-disc flex-col gap-1 pl-5"
          }
        >
          {blok.butir.map((butir, i) => (
            <li key={i} className="wrap-break-word">
              <Inline isi={butir} saatTautan={saatTautan} />
            </li>
          ))}
        </Daftar>
      )
    }
    case "kutipan":
      return (
        <blockquote className="border-l-2 border-input pl-3 text-muted-foreground">
          <Inline isi={blok.isi} saatTautan={saatTautan} />
        </blockquote>
      )
    case "kode-blok":
      return (
        <pre className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-small">
          {blok.isi}
        </pre>
      )
    case "pemisah":
      return <hr className="border-border" />
  }
}

export function MarkdownAman({ isi, saatTautan }: Props) {
  // Judul dialog adalah h2: level judul catatan dijepit agar tidak melompat dari h2 ke h4.
  let tingkat = 2
  const blok = uraiMarkdown(isi).map((b) => {
    if (b.t === "judul") tingkat = Math.min(b.level + 2, tingkat + 1)
    return { b, tingkat }
  })
  return (
    <div className="flex flex-col gap-3 text-body">
      {blok.map(({ b, tingkat }, i) => (
        <Blok key={i} blok={b} tingkat={tingkat} saatTautan={saatTautan} />
      ))}
    </div>
  )
}
