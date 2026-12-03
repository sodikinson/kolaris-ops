import { DetailItem, DetailList, ToneBadge } from "@/components/data"
import { SEKARANG } from "@/fixtures/clock"
import { formatJam, formatRelatif, formatTanggalJam } from "@/lib/format"
import {
  cakupanLengkap,
  catatanCakupan,
  labelStatusSync,
  teksCakupan,
  toneStatusSync,
  type StateSync,
  type SumberId,
} from "@/lib/integrasi"
import { StempelSumber } from "./bersama"

const lengkapTeks: Record<SumberId, string> = {
  jira: "Semua proyek terpilih terambil.",
  pumble: "Reply thread tersedia di semua channel terpilih.",
}

export default function StatusSumber({
  id,
  sync,
  online,
}: {
  id: SumberId
  sync: StateSync
  online: boolean
}) {
  const { cakupan, galat, berhasilPada } = sync
  const parsial = cakupan !== null && !cakupanLengkap(cakupan)
  const tone = online ? toneStatusSync[sync.status] : "neutral"
  const label = online ? labelStatusSync[sync.status] : "Offline"

  return (
    <div className="rounded-lg bg-muted p-4">
      <DetailList columns={3}>
        <DetailItem label="Status">
          <ToneBadge tone={tone} dot>
            {label}
          </ToneBadge>
        </DetailItem>
        <DetailItem label="Sukses terakhir">
          {berhasilPada ? (
            <>
              <time dateTime={berhasilPada} className="tabular-nums">
                {formatTanggalJam(berhasilPada)}
              </time>
              <span className="block text-small text-muted-foreground">
                {formatRelatif(berhasilPada, SEKARANG)}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Belum pernah</span>
          )}
        </DetailItem>
        <DetailItem label="Cakupan">
          {cakupan ? (
            teksCakupan(cakupan)
          ) : (
            <span className="text-muted-foreground">Belum ada data</span>
          )}
        </DetailItem>
        <DetailItem label="Data parsial" className="col-span-2">
          {cakupan === null ? (
            <span className="text-muted-foreground">Belum ada data</span>
          ) : parsial ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <ToneBadge tone="warning" dot>
                Ya
              </ToneBadge>
              <span className="text-small">{catatanCakupan(cakupan)}</span>
            </span>
          ) : (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <ToneBadge tone="success" dot>
                Tidak
              </ToneBadge>
              <span className="text-small">{lengkapTeks[id]}</span>
            </span>
          )}
        </DetailItem>
        <DetailItem label="Kesalahan terakhir">
          {galat ? (
            <>
              <span className="font-medium text-tone-danger-fg">{galat.ringkas}</span>
              {sync.percobaanPada ? (
                <span className="block text-small text-muted-foreground">
                  Percobaan {formatJam(sync.percobaanPada)}
                </span>
              ) : null}
            </>
          ) : (
            <span className="text-muted-foreground">Tidak ada</span>
          )}
        </DetailItem>
      </DetailList>
      <StempelSumber
        id={id}
        sync={sync}
        online={online}
        className="mt-4 border-t pt-3"
      />
    </div>
  )
}
