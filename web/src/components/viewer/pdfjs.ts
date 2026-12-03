import type * as Pdfjs from "pdfjs-dist"

export type ModulPdfjs = typeof Pdfjs

let dimuat: Promise<ModulPdfjs> | null = null

export function muatPdfjs(): Promise<ModulPdfjs> {
  dimuat ??= Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ])
    .then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      return pdfjs
    })
    .catch((galat: unknown) => {
      dimuat = null
      throw galat
    })
  return dimuat
}
