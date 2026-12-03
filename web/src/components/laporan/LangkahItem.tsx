import * as React from "react"
import { SectionCard, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { formatTanggal } from "@/lib/format"
import type {
  DrafLaporan,
  ItemDasar,
  PilihanPublikasi,
} from "@/lib/laporan"
import { actionStatusMeta } from "@/lib/status"

type KunciPilihan = "aksi" | "blocker" | "keputusan"

function Baris({
  id,
  item,
  tambahan,
  dipilih,
  onUbah,
}: {
  id: string
  item: ItemDasar
  tambahan: React.ReactNode
  dipilih: boolean
  onUbah: (dipilih: boolean) => void
}) {
  const uid = React.useId()
  const kontrol = `${uid}-${id}`
  return (
    <li className="flex items-start gap-3 px-card py-3">
      <Checkbox
        id={kontrol}
        checked={dipilih}
        onCheckedChange={(nilai) => onUbah(nilai === true)}
        className="mt-0.5"
      />
      <Label
        htmlFor={kontrol}
        className="min-w-0 flex-1 flex-col items-start gap-1 text-body font-normal leading-5"
      >
        <span className="flex w-full flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-caption text-muted-foreground">{item.key}</span>
          <span className="font-medium text-foreground">{item.judul}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground">
          <span>{item.proyek}</span>
          <span>PIC {item.pic}</span>
          <span>Tenggat {formatTanggal(item.tenggat)}</span>
          <ToneBadge tone={actionStatusMeta[item.status].tone} dot>
            {item.statusLabel}
          </ToneBadge>
        </span>
        {tambahan}
      </Label>
    </li>
  )
}

function Kelompok({
  judul,
  deskripsi,
  jumlah,
  terpilih,
  onSemua,
  onKosongkan,
  children,
  kosong,
}: {
  judul: string
  deskripsi: string
  jumlah: number
  terpilih: number
  onSemua: () => void
  onKosongkan: () => void
  children: React.ReactNode
  kosong: string
}) {
  const uid = React.useId()
  const idJudul = `${uid}-judul`
  const semuaRef = React.useRef<HTMLButtonElement>(null)
  const kosongRef = React.useRef<HTMLButtonElement>(null)
  const fokusKe = React.useRef<"semua" | "kosong" | null>(null)
  React.useEffect(() => {
    const target = fokusKe.current
    fokusKe.current = null
    if (target === "semua") semuaRef.current?.focus()
    if (target === "kosong") kosongRef.current?.focus()
  })

  return (
    <SectionCard
      headingLevel={3}
      title={<span id={idJudul}>{judul}</span>}
      description={deskripsi}
      divider
      contentClassName="px-0 pt-0 pb-0"
      action={
        <div className="flex items-center gap-2">
          <span className="text-small tabular-nums text-muted-foreground" role="status">
            {terpilih} dari {jumlah} dipilih
          </span>
          <Button
            ref={semuaRef}
            type="button"
            variant="outline"
            size="sm"
            disabled={jumlah === 0 || terpilih === jumlah}
            onClick={() => {
              fokusKe.current = "kosong"
              onSemua()
            }}
          >
            Pilih semua
          </Button>
          <Button
            ref={kosongRef}
            type="button"
            variant="outline"
            size="sm"
            disabled={terpilih === 0}
            onClick={() => {
              fokusKe.current = "semua"
              onKosongkan()
            }}
          >
            Kosongkan
          </Button>
        </div>
      }
    >
      <div role="group" aria-labelledby={idJudul}>
        {jumlah === 0 ? (
          <p className="px-card py-4 text-small text-muted-foreground">{kosong}</p>
        ) : (
          <ul className="divide-y">{children}</ul>
        )}
      </div>
    </SectionCard>
  )
}

function Sensitif({
  id,
  label,
  deskripsi,
  jumlah,
  nilai,
  onUbah,
}: {
  id: string
  label: string
  deskripsi: string
  jumlah: number
  nilai: boolean
  onUbah: (nilai: boolean) => void
}) {
  const uid = React.useId()
  const kontrol = `${uid}-${id}`
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={kontrol}
        checked={nilai}
        disabled={jumlah === 0}
        aria-describedby={`${kontrol}-ket`}
        onCheckedChange={(v) => onUbah(v === true)}
        className="mt-0.5"
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <Label htmlFor={kontrol} className="text-body font-medium leading-5">
            {label}
          </Label>
          <ToneBadge tone={nilai ? "warning" : "neutral"}>
            {nilai ? "Disertakan" : "Tidak disertakan"}
          </ToneBadge>
        </div>
        <p id={`${kontrol}-ket`} className="text-small text-muted-foreground">
          {deskripsi}
          {jumlah === 0 ? " Snapshot ini tidak memuat bahan untuk bagian ini." : ` ${jumlah} entri tersedia.`}
        </p>
      </div>
    </div>
  )
}

export default function LangkahItem({
  draf,
  onUbah,
}: {
  draf: DrafLaporan
  onUbah: (draf: DrafLaporan) => void
}) {
  const ubahPilihan = (kunci: KunciPilihan, ids: string[]) =>
    onUbah({ ...draf, publikasi: { ...draf.publikasi, [kunci]: ids } })

  const toggle = (kunci: KunciPilihan, id: string, dipilih: boolean) => {
    const sekarang = draf.publikasi[kunci]
    ubahPilihan(
      kunci,
      dipilih ? [...sekarang.filter((x) => x !== id), id] : sekarang.filter((x) => x !== id),
    )
  }

  const kontrol = (kunci: KunciPilihan, semua: readonly { id: string }[]) => ({
    jumlah: semua.length,
    terpilih: draf.publikasi[kunci].length,
    onSemua: () => ubahPilihan(kunci, semua.map((x) => x.id)),
    onKosongkan: () => ubahPilihan(kunci, []),
  })

  const ubahFlag = (kunci: keyof Pick<PilihanPublikasi, "detailCoaching" | "dokumenHr">, nilai: boolean) =>
    onUbah({ ...draf, publikasi: { ...draf.publikasi, [kunci]: nilai } })

  return (
    <SectionCard
      title="4. Item untuk Holding"
      headingLevel={3}
      description="Pilih item yang masuk materi Holding. Item yang tidak dipilih tetap tersimpan di snapshot dan hanya ikut ekspor internal rinci."
      divider
    >
      <div className="flex flex-col gap-grid">
        <Kelompok
          judul="Action item untuk Holding"
          deskripsi="Action aktif yang ditandai untuk Holding."
          {...kontrol("aksi", draf.aksi)}
          kosong="Tidak ada action yang ditandai untuk Holding."
        >
          {draf.aksi.map((a) => (
            <Baris
              key={a.id}
              id={a.id}
              item={a}
              tambahan={null}
              dipilih={draf.publikasi.aksi.includes(a.id)}
              onUbah={(v) => toggle("aksi", a.id, v)}
            />
          ))}
        </Kelompok>

        <Kelompok
          judul="Blocker"
          deskripsi="Action berstatus Blocked. Dampak ditulis di langkah 3."
          {...kontrol("blocker", draf.blocker)}
          kosong="Tidak ada blocker aktif."
        >
          {draf.blocker.map((b) => (
            <Baris
              key={b.id}
              id={b.id}
              item={b}
              tambahan={
                <span className="text-small text-muted-foreground">
                  Menunggu {b.pihakBerikutnya}
                </span>
              }
              dipilih={draf.publikasi.blocker.includes(b.id)}
              onUbah={(v) => toggle("blocker", b.id, v)}
            />
          ))}
        </Kelompok>

        <Kelompok
          judul="Keputusan yang diminta"
          deskripsi="Pertanyaan yang masih menunggu keputusan."
          {...kontrol("keputusan", draf.keputusan)}
          kosong="Tidak ada keputusan yang menunggu."
        >
          {draf.keputusan.map((k) => (
            <Baris
              key={k.id}
              id={k.id}
              item={k}
              tambahan={
                <span className="text-small text-foreground">
                  {k.pertanyaan}{" "}
                  <span className="text-muted-foreground">Diputuskan oleh {k.pemutus}.</span>
                </span>
              }
              dipilih={draf.publikasi.keputusan.includes(k.id)}
              onUbah={(v) => toggle("keputusan", k.id, v)}
            />
          ))}
        </Kelompok>

        <SectionCard
          headingLevel={3}
          title="Lampiran sensitif"
          description="Mati secara bawaan. Hanya masuk materi bila Anda menyalakannya di sini."
          divider
        >
          <div className="flex flex-col gap-4">
            <Sensitif
              id="coaching"
              label="Sertakan detail coaching"
              deskripsi="Catatan pendampingan per PIC. Dipakai untuk mendukung pengembangan, bukan untuk membandingkan orang."
              jumlah={draf.coaching.length}
              nilai={draf.publikasi.detailCoaching}
              onUbah={(v) => ubahFlag("detailCoaching", v)}
            />
            <Sensitif
              id="hr"
              label="Sertakan dokumen HR"
              deskripsi="Daftar dokumen HR internal yang dirujuk laporan."
              jumlah={draf.dokumenHr.length}
              nilai={draf.publikasi.dokumenHr}
              onUbah={(v) => ubahFlag("dokumenHr", v)}
            />
          </div>
        </SectionCard>
      </div>
    </SectionCard>
  )
}
