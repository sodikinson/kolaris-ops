import type { CSSProperties } from "react"

export function revealProps(index: number | undefined): {
  className?: string
  style?: CSSProperties
} {
  if (index === undefined) return {}
  return {
    className: "reveal",
    style: { "--reveal-index": index } as CSSProperties,
  }
}
