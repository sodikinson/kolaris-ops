import * as React from "react"
import { Pencil } from "lucide-react"
import { DetailItem, DetailList, Notice, SourceStamp } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Dokumen } from "@/fixtures/documents"
import { agendaTerdekat } from "@/fixtures/meetings"
import { namaPic, tautanSumber, type CatatanUrai } from "@/lib/dokumen"
import { formatHariTanggal } from "@/lib/format"
import { tanggalDariKunci } from "@/lib/tanggal"
import { MarkdownAman } from "./MarkdownAman"
import { daftarAction, idDokumenDariTautan, StatusAction, Tautan, type AksiData } from "./bersama"

interface Props {
  catatan: CatatanUrai
  path: string
  konflik: boolean
  diindeksPada: string
  dokumen: readonly Dokumen[]
  action: AksiData
  ditulisPada?: string
  tidakBisaDisunting: string | null
  saatBukaDokumen: (id: string, pemicu: HTMLElement | null) => void
  saatSunting: (pemicu: HTMLElement) => void
  saatTinjauKonflik: () => void
}

function labelSumber(
  ref: string,
  dokumen: readonly Dokumen[],
  daftar: ReturnType<typeof daftarAction>,
): { jenis: "dokumen" | "tautan" | "teks"; label: React.ReactNode; href?: string; id?: string } {
  const tautan = tautanSumber(ref)
  if (!tautan) return { jenis: "teks", label: ref }
  if (tautan.jenis === "dokumen") {
    const d = dokumen.find((x) => x.id === tautan.id)
    return { jenis: "dokumen", label: d?.judul ?? ref, href: tautan.href, id: tautan.id }
  }
  if (tautan.jenis === "action") {
    const a = daftar?.find((x) => x.id === tautan.id)
    if (daftar && !a) return { jenis: "teks", label: `Action tidak ditemukan (${tautan.id})` }
    return {
      jenis: "tautan",
      href: tautan.href,
      label: a ? (
        <>
          <span className="font-mono text-small">{a.key}</span> {a.judul}
        </>
      ) : (
        ref
      ),
    }
  }
  if (tautan.jenis === "rapat") {
    const r = agendaTerdekat.find((x) => x.id === tautan.id)
    return { jenis: "tautan", href: tautan.href, label: r?.judul ?? ref }
  }
  return {
    jenis: "tautan",
    href: tautan.href,
    label: <span className="font-mono text-small">{ref}</span>,
  }
}

export function DetailCatatan({
  catatan,
  path,
  konflik,
  diindeksPada,
  dokumen,
  action,
  ditulisPada,
  tidakBisaDisunting,
  saatBukaDokumen,
  saatSunting,
  saatTinjauKonflik,
}: Props) {
  const daftar = daftarAction(action)
  const adaAction = catatan.sumber.some((ref) => tautanSumber(ref)?.jenis === "action")

  const saatTautan = (href: string, pemicu: HTMLElement) => {
    const id = idDokumenDariTautan(href)
    if (!id) return false
    saatBukaDokumen(id, pemicu)
    return true
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{catatan.judul}</DialogTitle>
        <DialogDescription>
          File Markdown <span className="font-mono">{path}</span>
        </DialogDescription>
      </DialogHeader>

      {tidakBisaDisunting ? (
        <Notice tone="warning" title="Catatan tidak bisa disunting lewat formulir">
          {tidakBisaDisunting} Perbaiki file di folder lewat editor lain, lalu
          tekan Segarkan.
        </Notice>
      ) : (
        <div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => saatSunting(e.currentTarget)}
          >
            <Pencil aria-hidden="true" />
            Sunting catatan
          </Button>
        </div>
      )}

      {konflik ? (
        <Notice
          tone="warning"
          title="File di folder berbeda dari indeks"
          action={
            <Button type="button" size="sm" variant="outline" onClick={saatTinjauKonflik}>
              Tinjau perubahan
            </Button>
          }
        >
          Yang tampil di bawah adalah versi di indeks aplikasi.
        </Notice>
      ) : null}

      <DetailList columns={2}>
        <DetailItem label="Tanggal">
          {formatHariTanggal(tanggalDariKunci(catatan.tanggal))}
        </DetailItem>
        <DetailItem label="PIC">
          {catatan.pic ? (
            namaPic(catatan.pic)
          ) : (
            <span className="text-muted-foreground">Tanpa PIC</span>
          )}
        </DetailItem>
        <DetailItem label="Keputusan" className="col-span-2">
          {catatan.keputusan}
        </DetailItem>
        <DetailItem label="Alasan" className="col-span-2">
          {catatan.alasan || <span className="text-muted-foreground">Belum dicatat</span>}
        </DetailItem>
        <DetailItem label="Sumber" className="col-span-2">
          {catatan.sumber.length > 0 ? (
            <ul className="flex flex-col gap-0.5">
              {catatan.sumber.map((ref) => {
                const s = labelSumber(ref, dokumen, daftar)
                return (
                  <li key={ref}>
                    {s.jenis === "teks" ? (
                      s.label
                    ) : (
                      <Tautan
                        href={s.href}
                        onClick={(event) => {
                          if (s.jenis === "dokumen" && s.id) {
                            event.preventDefault()
                            saatBukaDokumen(s.id, event.currentTarget)
                          }
                        }}
                      >
                        {s.label}
                      </Tautan>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <span className="text-muted-foreground">Tidak ada</span>
          )}
          {adaAction ? (
            <div className="mt-2">
              <StatusAction action={action} />
            </div>
          ) : null}
        </DetailItem>
      </DetailList>

      {ditulisPada ? (
        <SourceStamp source="catatan manual, ditulis di aplikasi (simulasi sesi ini)" updatedAt={ditulisPada} />
      ) : (
        <SourceStamp source="indeks lokal folder knowledge/" updatedAt={diindeksPada} />
      )}

      <div className="rounded-lg border p-card">
        <MarkdownAman isi={catatan.isi} saatTautan={saatTautan} />
      </div>
    </>
  )
}
