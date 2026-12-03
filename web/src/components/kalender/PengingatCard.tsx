import { DataState, Notice, SectionCard, SourceStamp, ToneBadge } from "@/components/data"
import { formatHariTanggal, formatJam, formatRelatif } from "@/lib/format"
import { labelPengingat, labelRentangJam, type Pengingat } from "@/lib/kalender"

export default function PengingatCard({
  pengingat,
  sekarang,
  index,
}: {
  pengingat: readonly Pengingat[]
  sekarang: Date
  index?: number
}) {
  return (
    <SectionCard
      title="Pengingat"
      description="Pengingat tujuh hari ke depan, dihitung dari jadwal dan jam WIB."
      divider
      index={index}
      contentClassName="flex flex-col gap-3 px-0 pb-0"
      footer={
        <SourceStamp source="Jadwal rutin kolaris-ops" updatedAt={sekarang} />
      }
    >
      <div className="px-card">
        <Notice tone="info" title="Pengingat hanya berbunyi saat kolaris-ops terbuka">
          Rapat yang dimulai saat aplikasi tertutup tidak diingatkan. Ekspor
          ICS bila ingin pengingat di Apple Calendar.
        </Notice>
      </div>
      {pengingat.length === 0 ? (
        <div className="px-card pb-card">
          <DataState
            kind="kosong"
            variant="inline"
            title="Belum ada pengingat."
            description="Atur pengingat pada jadwal rutin untuk rapat yang perlu diingatkan."
          />
        </div>
      ) : (
        <ul className="divide-y border-t">
          {pengingat.map((item) => (
            <li
              key={item.kejadian.id}
              className="grid grid-cols-[8rem_5.5rem_minmax(0,1fr)_auto] items-center gap-x-4 px-card py-3 text-small"
            >
              <span className="text-muted-foreground">
                {formatHariTanggal(item.waktu)}
              </span>
              <span className="tabular-nums text-foreground">
                {formatJam(item.waktu)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">
                  {item.kejadian.judul}
                </span>
                <span className="block truncate text-caption font-normal text-muted-foreground">
                  {labelPengingat(item.menit)} · mulai{" "}
                  {labelRentangJam(item.kejadian)}
                </span>
              </span>
              <span className="justify-self-end">
                {item.fase === "waktu-lewat" ? (
                  <ToneBadge tone="warning" dot>
                    Waktu pengingat sudah lewat
                  </ToneBadge>
                ) : (
                  <span className="text-muted-foreground">
                    {formatRelatif(item.waktu, sekarang)}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
