import * as React from "react"
import { Field } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { agendaTerdekat } from "@/fixtures/meetings"
import { people } from "@/fixtures/people"
import { projects, type ProjectId } from "@/fixtures/projects"
import type { PersonId } from "@/fixtures/people"
import {
  BATAS_JUDUL,
  BATAS_METADATA,
  KATEGORI,
  kategoriLabel,
  LABEL_LINTAS_PROYEK,
  type BidangMetadata,
  type MetadataMentah,
} from "@/lib/dokumen"
import { formatTanggal } from "@/lib/format"
import type { KategoriDokumen } from "@/fixtures/documents"
import { StatusAction, type AksiData } from "./bersama"

const TANPA = "tanpa"

export type GalatMetadata = Partial<Record<BidangMetadata, string>>

interface Props {
  nilai: MetadataMentah
  galat: GalatMetadata
  action: AksiData
  dipertahankan?: readonly string[]
  takDikenal?: readonly string[]
  saatLepas?: (id: string) => void
  saatUbah: (perubahan: Partial<MetadataMentah>) => void
  saatBlur: (bidang: BidangMetadata) => void
}

export function FormMetadata({
  nilai,
  galat,
  action,
  dipertahankan = [],
  takDikenal = [],
  saatLepas,
  saatUbah,
  saatBlur,
}: Props) {
  const { keadaan } = action
  const bagianRef = React.useRef<HTMLDivElement>(null)
  const pernahGagalRef = React.useRef(false)

  React.useEffect(() => {
    if (keadaan.jenis === "gagal") pernahGagalRef.current = true
    else if (keadaan.jenis === "siap" && pernahGagalRef.current) {
      pernahGagalRef.current = false
      bagianRef.current?.focus()
    }
  }, [keadaan.jenis])

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
      <Field
        label="Judul dokumen"
        error={galat.judul}
        hint={`Wajib. Maksimal ${BATAS_JUDUL} karakter.`}
        className="sm:col-span-2"
      >
        {(kontrol) => (
          <Input
            {...kontrol}
            value={nilai.judul}
            autoComplete="off"
            onChange={(e) => saatUbah({ judul: e.target.value })}
            onBlur={() => saatBlur("judul")}
          />
        )}
      </Field>

      <Field label="Kategori">
        {(kontrol) => (
          <Select
            value={nilai.kategori}
            onValueChange={(v) => saatUbah({ kategori: v as KategoriDokumen })}
          >
            <SelectTrigger {...kontrol} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KATEGORI.map((k) => (
                <SelectItem key={k} value={k}>
                  {kategoriLabel[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <Field
        label="Nomor dokumen"
        error={galat.nomor}
        hint={`Opsional, mis. QT/2026/12/001. Maksimal ${BATAS_METADATA.nomor} karakter.`}
      >
        {(kontrol) => (
          <Input
            {...kontrol}
            value={nilai.nomor}
            autoComplete="off"
            onChange={(e) => saatUbah({ nomor: e.target.value })}
            onBlur={() => saatBlur("nomor")}
          />
        )}
      </Field>

      <Field label="Tanggal dokumen" error={galat.tanggal}>
        {(kontrol) => (
          <Input
            {...kontrol}
            type="date"
            value={nilai.tanggal}
            onChange={(e) => saatUbah({ tanggal: e.target.value })}
            onBlur={() => saatBlur("tanggal")}
          />
        )}
      </Field>

      <Field
        label="Pihak terkait"
        error={galat.pihak}
        hint={`Pisahkan dengan koma. Opsional, maksimal ${BATAS_METADATA.jumlahPihak} butir dan ${BATAS_METADATA.pihak} karakter per butir.`}
      >
        {(kontrol) => (
          <Input
            {...kontrol}
            value={nilai.pihak}
            autoComplete="off"
            onChange={(e) => saatUbah({ pihak: e.target.value })}
            onBlur={() => saatBlur("pihak")}
          />
        )}
      </Field>

      <Field label="Proyek">
        {(kontrol) => (
          <Select
            value={nilai.projectId ?? TANPA}
            onValueChange={(v) =>
              saatUbah({ projectId: v === TANPA ? null : (v as ProjectId) })
            }
          >
            <SelectTrigger {...kontrol} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TANPA}>{LABEL_LINTAS_PROYEK}</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <Field label="PIC terkait" hint="Penanggung jawab dokumen, bukan action.">
        {(kontrol) => (
          <Select
            value={nilai.picId ?? TANPA}
            onValueChange={(v) =>
              saatUbah({ picId: v === TANPA ? null : (v as PersonId) })
            }
          >
            <SelectTrigger {...kontrol} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TANPA}>Tanpa PIC</SelectItem>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <Field label="Rapat terkait" hint="Opsional.">
        {(kontrol) => (
          <Select
            value={nilai.rapatId ?? TANPA}
            onValueChange={(v) => saatUbah({ rapatId: v === TANPA ? null : v })}
          >
            <SelectTrigger {...kontrol} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TANPA}>Tidak terkait rapat</SelectItem>
              {agendaTerdekat.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.judul} · {formatTanggal(a.mulai)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>

      <div
        ref={bagianRef}
        role="group"
        aria-label="Action terkait"
        tabIndex={-1}
        className="flex flex-col gap-2 rounded-lg sm:col-span-2"
      >
        {keadaan.jenis === "siap" ? (
          <Field
            label="Action terkait"
            error={galat.action}
            hint="Kunci tiket dipisahkan koma, mis. ATL-118, SNJ-305. Bila beberapa action berkunci sama, tulis id action. Opsional."
          >
            {(kontrol) => (
              <Input
                {...kontrol}
                value={nilai.actionKeys}
                autoComplete="off"
                className="font-mono"
                onChange={(e) => saatUbah({ actionKeys: e.target.value })}
                onBlur={() => saatBlur("action")}
              />
            )}
          </Field>
        ) : (
          <div className="flex flex-col gap-1.5">
            <p className="text-small font-medium">Action terkait</p>
            <StatusAction action={action} />
          </div>
        )}
        {dipertahankan.length > 0 ? (
          <div className="text-small text-muted-foreground">
            <p>Relasi yang sudah ada dan tetap tersimpan:</p>
            <ul className="flex flex-col gap-0.5">
              {dipertahankan.map((id) => (
                <li key={id} className="font-mono">
                  {id}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {takDikenal.length > 0 ? (
          <div className="text-small text-muted-foreground">
            <p>Relasi ke action yang tidak ada di Action Tracker, tetap tersimpan sampai dilepas:</p>
            <ul className="flex flex-col gap-1">
              {takDikenal.map((id) => (
                <li key={id} className="flex flex-wrap items-center gap-2">
                  <span>Action tidak ditemukan ({id})</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="shrink-0"
                    aria-label={`Lepas action ${id}`}
                    onClick={(event) => {
                      if (event.detail > 1) return
                      saatLepas?.(id)
                      bagianRef.current?.focus()
                    }}
                  >
                    Lepas
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  )
}
