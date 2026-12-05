import * as React from "react"
import { Field, Notice, StatusBadge } from "@/components/data"
import { GagalMuat } from "@/components/data/GagalMuat"
import { useDataAction } from "@/components/data/useDataAction"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { daftarDokumen } from "@/fixtures/documents"
import { laporanAwal } from "@/fixtures/reports"
import { namaAktor } from "@/lib/actions"
import { formatTanggal } from "@/lib/format"
import {
  aturMom,
  lepasAction,
  lepasBahan,
  pasangAction,
  pasangBahan,
  tautanAction,
  tautanBahan,
  tautanDokumen,
  type BahanRapat,
  type RujukanRapat,
} from "@/lib/kalender"
import { periodeLaporan, ringkasLaporan } from "@/lib/laporan"
import { tanggalDariKunci } from "@/lib/tanggal"
import { CATATAN_CONTOH, kelasTautan, telanKlikGanda } from "./tampilan"

const katalogDokumen: readonly BahanRapat[] = daftarDokumen.map((dokumen) => ({
  jenis: "dokumen",
  id: dokumen.id,
  label: dokumen.judul,
}))

const katalogLaporan: readonly BahanRapat[] = laporanAwal.map((laporan) => ({
  jenis: "laporan",
  id: laporan.id,
  label: `Laporan mingguan ${formatTanggal(tanggalDariKunci(periodeLaporan(laporan).selesai))}`,
  keterangan: ringkasLaporan(laporan).status === "final" ? "Final" : "Draf",
}))

const katalogMom = daftarDokumen.filter((dokumen) => dokumen.kategori === "mom")

type Kabar = (judul: string, rincian: string) => void

interface Opsi {
  nilai: string
  label: string
}

function Bagian({
  judul,
  judulRef,
  children,
}: {
  judul: string
  judulRef: React.Ref<HTMLHeadingElement>
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3
        ref={judulRef}
        tabIndex={-1}
        className="w-fit rounded-sm text-caption text-muted-foreground"
      >
        {judul}
      </h3>
      {children}
    </section>
  )
}

function Lepas({ label, onLepas }: { label: string; onLepas: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="shrink-0"
      aria-label={`Lepas ${label}`}
      onClick={() => {
        telanKlikGanda()
        onLepas()
      }}
    >
      Lepas
    </Button>
  )
}

function PilihTambah({
  label,
  placeholder,
  tombol,
  kelompok,
  fokusRef,
  onTambah,
}: {
  label: string
  placeholder: string
  tombol: string
  kelompok: readonly { judul?: string; opsi: readonly Opsi[] }[]
  fokusRef: React.RefObject<HTMLElement | null>
  onTambah: (nilai: string) => void
}) {
  const [pilihan, setPilihan] = React.useState("")
  const kosong = kelompok.every((item) => item.opsi.length === 0)

  const tambah = () => {
    if (!pilihan) return
    onTambah(pilihan)
    setPilihan("")
    fokusRef.current?.focus()
  }

  return (
    <div className="flex items-end gap-2">
      <Field label={label} className="min-w-0 flex-1">
        {(control) => (
          <Select value={pilihan} onValueChange={setPilihan} disabled={kosong}>
            <SelectTrigger {...control} className="w-full bg-card">
              <SelectValue placeholder={kosong ? "Semua sudah ditautkan" : placeholder} />
            </SelectTrigger>
            <SelectContent>
              {kelompok.map((grup) =>
                grup.opsi.length > 0 ? (
                  <SelectGroup key={grup.judul ?? "semua"}>
                    {grup.judul ? <SelectLabel>{grup.judul}</SelectLabel> : null}
                    {grup.opsi.map((opsi) => (
                      <SelectItem key={opsi.nilai} value={opsi.nilai}>
                        {opsi.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ) : null,
              )}
            </SelectContent>
          </Select>
        )}
      </Field>
      <Button
        type="button"
        variant="outline"
        className="shrink-0"
        disabled={!pilihan}
        onClick={tambah}
      >
        {tombol}
      </Button>
    </div>
  )
}

type Ubah = (ubah: (rujukan: RujukanRapat) => RujukanRapat) => void

function BagianBahan({
  rujukan,
  bisaUbah,
  onUbah,
  onKabar,
}: {
  rujukan: RujukanRapat
  bisaUbah: boolean
  onUbah: Ubah
  onKabar: Kabar
}) {
  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const ada = (bahan: BahanRapat) =>
    rujukan.bahan.some((item) => item.jenis === bahan.jenis && item.id === bahan.id)
  const peta = (katalog: readonly BahanRapat[]): Opsi[] =>
    katalog
      .filter((bahan) => !ada(bahan))
      .map((bahan) => ({
        nilai: `${bahan.jenis}:${bahan.id}`,
        label: bahan.keterangan ? `${bahan.label} · ${bahan.keterangan}` : bahan.label,
      }))

  return (
    <Bagian judul="Bahan persiapan" judulRef={judulRef}>
      {rujukan.bahan.length > 0 ? (
        <ul className="flex flex-col gap-1 text-small">
          {rujukan.bahan.map((item) => (
            <li key={`${item.jenis}-${item.id}`} className="flex flex-wrap items-center gap-2">
              <a href={tautanBahan(item)} className={kelasTautan}>
                {item.label}
              </a>
              <span className="text-caption text-muted-foreground">
                {item.jenis === "laporan" ? "Laporan" : "Dokumen"}
                {item.keterangan ? ` · ${item.keterangan}` : ""}
              </span>
              {bisaUbah ? (
                <Lepas
                  label={`bahan ${item.label}`}
                  onLepas={() => {
                    onUbah((sebelumnya) => lepasBahan(sebelumnya, item))
                    onKabar("Bahan persiapan dilepas", item.label)
                    judulRef.current?.focus()
                  }}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small text-muted-foreground">
          Belum ada bahan persiapan yang dikaitkan dengan rapat ini.
        </p>
      )}
      {bisaUbah ? (
        <PilihTambah
          label="Tambah bahan persiapan"
          placeholder="Pilih dokumen atau laporan"
          tombol="Tambah bahan"
          fokusRef={judulRef}
          kelompok={[
            { judul: "Dokumen", opsi: peta(katalogDokumen) },
            { judul: "Laporan", opsi: peta(katalogLaporan) },
          ]}
          onTambah={(nilai) => {
            const bahan = [...katalogDokumen, ...katalogLaporan].find(
              (item) => `${item.jenis}:${item.id}` === nilai,
            )
            if (!bahan) return
            onUbah((sebelumnya) => pasangBahan(sebelumnya, bahan))
            onKabar("Bahan persiapan ditambahkan", bahan.label)
          }}
        />
      ) : null}
    </Bagian>
  )
}

function BagianMom({
  rujukan,
  bisaUbah,
  onUbah,
  onKabar,
}: {
  rujukan: RujukanRapat
  bisaUbah: boolean
  onUbah: Ubah
  onKabar: Kabar
}) {
  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const { mom } = rujukan

  return (
    <Bagian judul="MoM" judulRef={judulRef}>
      {mom ? (
        <p className="flex flex-wrap items-center gap-2 text-small">
          <a href={tautanDokumen(mom.id)} className={kelasTautan}>
            {mom.label}
          </a>
          {bisaUbah ? (
            <Lepas
              label={`MoM: ${mom.label}`}
              onLepas={() => {
                onUbah((sebelumnya) => aturMom(sebelumnya, null))
                onKabar("MoM dilepas", mom.label)
                judulRef.current?.focus()
              }}
            />
          ) : null}
        </p>
      ) : (
        <p className="text-small text-muted-foreground">Belum ada MoM untuk rapat ini.</p>
      )}
      {bisaUbah ? (
        <PilihTambah
          label={mom ? "Ganti MoM" : "Pilih MoM"}
          placeholder="Pilih dokumen MoM"
          tombol={mom ? "Ganti MoM" : "Pasang MoM"}
          fokusRef={judulRef}
          kelompok={[
            {
              opsi: katalogMom
                .filter((dokumen) => dokumen.id !== mom?.id)
                .map((dokumen) => ({ nilai: dokumen.id, label: dokumen.judul })),
            },
          ]}
          onTambah={(nilai) => {
            const dokumen = katalogMom.find((item) => item.id === nilai)
            if (!dokumen) return
            onUbah((sebelumnya) => aturMom(sebelumnya, dokumen))
            onKabar("MoM dipasang", dokumen.judul)
          }}
        />
      ) : null}
    </Bagian>
  )
}

function BagianAction({
  rujukan,
  bisaUbah,
  onUbah,
  onKabar,
}: {
  rujukan: RujukanRapat
  bisaUbah: boolean
  onUbah: Ubah
  onKabar: Kabar
}) {
  const { keadaan, muatUlang } = useDataAction()
  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const dicobaUlangRef = React.useRef(false)
  const data = keadaan.jenis === "siap" ? keadaan.data : null
  const peta = new Map((data?.items ?? []).map((item) => [item.id, item]))
  const { actionIds } = rujukan

  React.useEffect(() => {
    if (keadaan.jenis !== "siap" || !dicobaUlangRef.current) return
    dicobaUlangRef.current = false
    judulRef.current?.focus()
  }, [keadaan.jenis])

  // ponytail: Select tanpa pencarian; di atas sekitar 100 action daftar ini sulit dipindai. Upgrade: combobox dengan pencarian.
  const opsi: Opsi[] = (data?.items ?? [])
    .filter((item) => !actionIds.includes(item.id))
    .sort((a, b) => a.key.localeCompare(b.key, "id", { numeric: true }))
    .map((item) => ({ nilai: item.id, label: `${item.key} · ${item.judul}` }))

  return (
    <Bagian judul="Action hasil rapat" judulRef={judulRef}>
      {keadaan.jenis === "memuat" ? (
        <p className="text-small text-muted-foreground">Memuat daftar action…</p>
      ) : null}
      {keadaan.jenis === "gagal" ? (
        <GagalMuat
          variant="inline"
          judul="Daftar action belum dapat dimuat."
          galat={keadaan.galat}
          mencoba={keadaan.mencoba}
          onCobaLagi={() => {
            dicobaUlangRef.current = true
            muatUlang()
          }}
        />
      ) : null}
      {actionIds.length > 0 ? (
        <ul className="flex flex-col gap-2 text-small">
          {actionIds.map((id) => {
            const item = peta.get(id)
            if (!data) {
              return (
                <li key={id} className="font-mono text-caption">
                  {id}
                </li>
              )
            }
            if (!item) {
              return (
                <li key={id} className="flex flex-wrap items-center gap-2">
                  <span>Action tidak ditemukan ({id})</span>
                  {bisaUbah ? (
                    <Lepas
                      label={`action ${id}`}
                      onLepas={() => {
                        onUbah((sebelumnya) => lepasAction(sebelumnya, id))
                        onKabar("Action dilepas", id)
                        judulRef.current?.focus()
                      }}
                    />
                  ) : null}
                </li>
              )
            }
            return (
              <li key={id} className="flex flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <a href={tautanAction(id)} className={kelasTautan}>
                    <span className="font-mono text-caption">{item.key}</span>{" "}
                    {item.judul}
                  </a>
                  {bisaUbah ? (
                    <Lepas
                      label={`action ${item.key} ${item.judul}`}
                      onLepas={() => {
                        onUbah((sebelumnya) => lepasAction(sebelumnya, id))
                        onKabar("Action dilepas", `${item.key} ${item.judul}`)
                        judulRef.current?.focus()
                      }}
                    />
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-caption text-muted-foreground">
                    PIC {namaAktor(data.orang, item.picId)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      ) : keadaan.jenis === "siap" ? (
        <p className="text-small text-muted-foreground">
          Belum ada action yang tercatat dari rapat ini.
        </p>
      ) : null}
      {bisaUbah && data ? (
        <PilihTambah
          label="Tambah action"
          placeholder="Pilih action"
          tombol="Tambah action"
          fokusRef={judulRef}
          kelompok={[{ opsi }]}
          onTambah={(nilai) => {
            const item = peta.get(nilai)
            if (!item) return
            onUbah((sebelumnya) => pasangAction(sebelumnya, item.id))
            onKabar("Action ditambahkan", `${item.key} ${item.judul}`)
          }}
        />
      ) : null}
    </Bagian>
  )
}

export default function TautanRapat({
  rujukan,
  bisaUbah,
  onUbah,
}: {
  rujukan: RujukanRapat
  bisaUbah: boolean
  onUbah: Ubah
}) {
  const [kabar, setKabar] = React.useState<{ judul: string; rincian: string } | null>(null)
  const beriKabar: Kabar = (judul, rincian) =>
    setKabar({ judul, rincian: `${rincian}. ${CATATAN_CONTOH}` })

  return (
    <div className="flex flex-col gap-4 rounded-lg bg-muted p-4">
      {kabar ? (
        <Notice tone="success" title={kabar.judul}>
          {kabar.rincian}
        </Notice>
      ) : null}
      {bisaUbah ? null : (
        <p className="text-caption text-muted-foreground">
          Pertemuan ini dibatalkan. Tautannya hanya bisa dilihat; pulihkan
          pembatalan untuk mengubahnya.
        </p>
      )}
      <BagianBahan rujukan={rujukan} bisaUbah={bisaUbah} onUbah={onUbah} onKabar={beriKabar} />
      <BagianMom rujukan={rujukan} bisaUbah={bisaUbah} onUbah={onUbah} onKabar={beriKabar} />
      <BagianAction rujukan={rujukan} bisaUbah={bisaUbah} onUbah={onUbah} onKabar={beriKabar} />
    </div>
  )
}
