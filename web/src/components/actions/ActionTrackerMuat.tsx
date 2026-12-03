import * as React from "react"
import { DataState, SourceStamp } from "@/components/data"
import { GagalMuat } from "@/components/data/GagalMuat"
import { StempelMemuat } from "@/components/data/Memuat"
import { useDataAction } from "@/components/data/useDataAction"
import ActionTrackerPage from "./ActionTrackerPage"

const lebarTab = [
  "w-20",
  "w-44",
  "w-28",
  "w-52",
  "w-44",
  "w-32",
  "w-24",
  "w-20",
]

function Kerangka() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Memuat action…</span>
      <div aria-hidden="true" className="flex flex-wrap gap-2">
        {lebarTab.map((lebar, indeks) => (
          <span
            key={indeks}
            className={`h-8 animate-pulse rounded-md border border-input bg-card ${lebar}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-0.5">
        <StempelMemuat source="Workspace lokal" />
        <SourceStamp
          source="Jira dan Pumble (belum terhubung)"
          updatedAt={null}
          state="belum-sinkron"
        />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-4 pt-1">
        <span className="h-14 w-72 animate-pulse rounded-md bg-secondary" />
        <span className="h-[37.5rem] animate-pulse rounded-xl border bg-card shadow-card" />
      </div>
    </div>
  )
}

export default function ActionTrackerMuat() {
  const { keadaan, muatUlang } = useDataAction()
  const pulihRef = React.useRef(false)
  const kosongRef = React.useRef<HTMLDivElement>(null)
  if (keadaan.jenis === "gagal") pulihRef.current = true

  React.useEffect(() => {
    if (keadaan.jenis === "siap" && pulihRef.current) kosongRef.current?.focus()
  }, [keadaan.jenis])

  if (keadaan.jenis === "memuat") return <Kerangka />
  if (keadaan.jenis === "gagal") {
    return (
      <GagalMuat
        galat={keadaan.galat}
        mencoba={keadaan.mencoba}
        onCobaLagi={muatUlang}
      />
    )
  }

  const { sekarang, hariIni, items, orang, proyek } = keadaan.data
  if (items.length === 0 && (orang.length === 0 || proyek.length === 0)) {
    return (
      <DataState
        ref={kosongRef}
        tabIndex={-1}
        kind="kosong"
        title="Belum ada proyek atau PIC."
        description={
          <>
            Sebuah action memerlukan proyek dan PIC. Tambahkan dengan{" "}
            <code className="font-mono">./mulai.sh tambah-orang</code> dan{" "}
            <code className="font-mono">./mulai.sh tambah-proyek</code>{" "}
            (argumen ada di README), atau muat data contoh ke workspace kosong
            dengan <code className="font-mono">./mulai.sh seed-demo</code>.
            Lalu muat ulang halaman ini.
          </>
        }
      />
    )
  }

  return (
    <ActionTrackerPage
      awal={items}
      orang={orang}
      proyek={proyek}
      hariIni={hariIni}
      sekarang={sekarang}
      fokusTabAwal={pulihRef.current}
    />
  )
}
