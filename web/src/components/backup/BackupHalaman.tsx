import * as React from "react"
import { GagalMuat } from "@/components/data/GagalMuat"
import { useBackup } from "@/components/data/useBackup"
import { BackupSekarangCard } from "./BackupSekarangCard"
import { RestoreCard } from "./RestoreCard"
import { RiwayatBackup } from "./RiwayatBackup"
import { TujuanBackupCard } from "./TujuanBackupCard"
import { WorkspaceCard } from "./WorkspaceCard"

function Kerangka() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-grid">
      <span className="sr-only">Memuat data backup…</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      >
        <span className="h-[26rem] animate-pulse rounded-xl border bg-card shadow-card" />
        <span className="h-[26rem] animate-pulse rounded-xl border bg-card shadow-card" />
      </div>
      <span
        aria-hidden="true"
        className="h-48 animate-pulse rounded-xl border bg-card shadow-card"
      />
    </div>
  )
}

export default function BackupHalaman() {
  const { keadaan, muatUlang } = useBackup()
  const pulihRef = React.useRef(false)
  const wadahRef = React.useRef<HTMLDivElement>(null)
  if (keadaan.jenis === "gagal") pulihRef.current = true

  React.useEffect(() => {
    if (keadaan.jenis === "siap" && pulihRef.current) wadahRef.current?.focus()
  }, [keadaan.jenis])

  if (keadaan.jenis === "memuat") return <Kerangka />
  if (keadaan.jenis === "gagal") {
    return (
      <GagalMuat
        judul="Data backup belum dapat dimuat."
        galat={keadaan.galat}
        mencoba={keadaan.mencoba}
        onCobaLagi={muatUlang}
      />
    )
  }

  const { meta, info } = keadaan
  return (
    <div
      ref={wadahRef}
      tabIndex={-1}
      className="flex flex-col gap-grid focus-visible:outline-none!"
    >
      <div className="grid grid-cols-1 gap-grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <BackupSekarangCard info={info} sekarang={meta.sekarang} onSelesai={muatUlang} />
        <WorkspaceCard meta={meta} />
      </div>
      <TujuanBackupCard tujuan={info.tujuan} onTersimpan={muatUlang} />
      <RiwayatBackup runs={info.runs} />
      <RestoreCard runs={info.runs} meta={meta} onAktif={muatUlang} />
    </div>
  )
}
