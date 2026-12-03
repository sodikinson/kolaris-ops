export type PersonId = "sekar" | "bagas" | "nirmala" | "taufik" | "laksmi"

export type ActorId = PersonId | "ari"

export interface Person {
  id: PersonId
  nama: string
  peran: string
}

export const people: readonly Person[] = [
  { id: "sekar", nama: "Sekar Wulandari", peran: "Product Manager" },
  { id: "bagas", nama: "Bagas Pramudya", peran: "Backend Engineer" },
  { id: "nirmala", nama: "Nirmala Kusumo", peran: "Desainer Produk" },
  { id: "taufik", nama: "Taufik Harahap", peran: "Data Engineer" },
  { id: "laksmi", nama: "Laksmi Anindita", peran: "QA Lead" },
]

export const actorNames: Record<ActorId, string> = {
  ari: "Ari",
  sekar: "Sekar Wulandari",
  bagas: "Bagas Pramudya",
  nirmala: "Nirmala Kusumo",
  taufik: "Taufik Harahap",
  laksmi: "Laksmi Anindita",
}
