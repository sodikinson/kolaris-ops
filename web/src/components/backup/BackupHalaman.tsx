import * as React from "react"
import {
  kandidatRestore,
  kandidatSesi,
  pengaturanBackupAwal,
  riwayatBackup,
  workspaceAktifAwal,
  type KandidatRestore,
} from "@/fixtures/backup"
import type { JalanBackup, PengaturanBackup } from "@/lib/backup"
import { BackupSekarangCard } from "./BackupSekarangCard"
import { PengaturanBackupCard } from "./PengaturanBackupCard"
import { RestoreCard } from "./RestoreCard"
import { RiwayatBackup } from "./RiwayatBackup"
import { WorkspaceCard } from "./WorkspaceCard"

export default function BackupHalaman() {
  const [workspace, setWorkspace] = React.useState(workspaceAktifAwal.path)
  const [riwayat, setRiwayat] = React.useState<readonly JalanBackup[]>(riwayatBackup)
  const [pengaturan, setPengaturan] = React.useState<PengaturanBackup>(pengaturanBackupAwal)

  const [kandidat, setKandidat] = React.useState<readonly KandidatRestore[]>(kandidatRestore)

  const catat = React.useCallback((jalan: JalanBackup) => {
    setRiwayat((sebelumnya) => [...sebelumnya, jalan])
    if (jalan.hasil === "terverifikasi") {
      setKandidat((sebelumnya) => [kandidatSesi(jalan), ...sebelumnya])
    }
  }, [])

  return (
    <div className="flex flex-col gap-grid">
      <div className="grid grid-cols-1 gap-grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <BackupSekarangCard riwayat={riwayat} pengaturan={pengaturan} onCatat={catat} />
        <WorkspaceCard path={workspace} />
      </div>
      <PengaturanBackupCard tersimpan={pengaturan} onSimpan={setPengaturan} />
      <RiwayatBackup riwayat={riwayat} />
      <RestoreCard kandidat={kandidat} workspaceAktif={workspace} onBeralih={setWorkspace} />
    </div>
  )
}
