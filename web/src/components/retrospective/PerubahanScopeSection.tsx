import * as React from "react"
import { ArrowRight } from "lucide-react"
import {
  DataState,
  Field,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import type { Baseline, JenisPerubahan, PerubahanScope } from "@/fixtures/retro"
import { formatAngka, formatTanggalJam } from "@/lib/format"
import { kelompokPerubahan } from "@/lib/retro"
import BuktiBadge from "./BuktiBadge"
import { namaOrang, tanggalKunci, TiketDaftar } from "./bantu"

const grup: {
  jenis: JenisPerubahan
  judul: string
  keterangan: string
  kosong: string
}[] = [
  {
    jenis: "tambahan",
    judul: "Tambahan",
    keterangan: "Tiket atau hasil baru setelah baseline. Tidak masuk penyebut.",
    kosong: "Tidak ada tambahan setelah baseline.",
  },
  {
    jenis: "pembatalan",
    judul: "Pembatalan",
    keterangan: "Komitmen awal yang dibatalkan. Tetap dihitung di penyebut.",
    kosong: "Tidak ada pembatalan setelah baseline.",
  },
  {
    jenis: "jadwal-ulang",
    judul: "Penjadwalan ulang",
    keterangan: "Komitmen awal yang tenggatnya digeser. Tetap dihitung di penyebut.",
    kosong: "Tidak ada penjadwalan ulang setelah baseline.",
  },
]

function teksJadwal(item: PerubahanScope) {
  if (item.jenis === "jadwal-ulang" && item.tenggatLama && item.tenggat) {
    return (
      <>
        Tenggat {tanggalKunci(item.tenggatLama)}
        <ArrowRight aria-hidden="true" className="mx-1 inline size-3.5 align-text-bottom" />
        <span className="sr-only">menjadi </span>
        {tanggalKunci(item.tenggat)}
      </>
    )
  }
  if (item.jenis === "pembatalan" && item.tenggatLama) {
    return <>Tenggat semula {tanggalKunci(item.tenggatLama)}</>
  }
  return item.tenggat ? <>Tenggat {tanggalKunci(item.tenggat)}</> : null
}

export interface PerubahanScopeSectionProps {
  baseline: Baseline | null
  perubahan: readonly PerubahanScope[]
  sekarang: Date
  onKonfirmasiAlasan: (perubahanId: string, alasan: string) => void
  index?: number
}

export default function PerubahanScopeSection({
  baseline,
  perubahan,
  sekarang,
  onKonfirmasiAlasan,
  index,
}: PerubahanScopeSectionProps) {
  const [sasaranId, setSasaranId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const [alasan, setAlasan] = React.useState("")
  const [disentuh, setDisentuh] = React.useState(false)
  const [gagal, setGagal] = React.useState(0)
  const [pesan, setPesan] = React.useState<string | null>(null)
  const pembukaRef = React.useRef<HTMLElement | null>(null)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const alasanRef = React.useRef<HTMLTextAreaElement>(null)

  React.useEffect(() => {
    if (gagal > 0) alasanRef.current?.focus()
  }, [gagal])

  const sasaran = perubahan.find((item) => item.id === sasaranId) ?? null
  const galat = alasan.trim() === "" ? "Tulis alasan perubahan sebelum menyimpan." : undefined
  const kelompok = kelompokPerubahan(perubahan)
  const waktu = perubahan
    .flatMap((item) => (item.dikonfirmasiPada ? [item.dikonfirmasiPada] : []))
    .sort()
    .at(-1)

  const buka = (item: PerubahanScope) => {
    pembukaRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setAlasan("")
    setDisentuh(false)
    setGagal(0)
    setSasaranId(item.id)
    setTerbuka(true)
  }

  const simpan = () => {
    setDisentuh(true)
    if (!sasaran) return
    if (galat) {
      setGagal((nilai) => nilai + 1)
      return
    }
    onKonfirmasiAlasan(sasaran.id, alasan.trim())
    setTerbuka(false)
    setPesan(`Alasan untuk ${sasaran.tiket.join(", ")} dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual.`)
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      title="Perubahan scope"
      description="Perubahan setelah baseline Senin, dipisah menurut jenisnya, dengan alasan dan waktu konfirmasi."
      divider
      footer={
        <SourceStamp
          source="Jira dan konfirmasi Ari"
          updatedAt={waktu ?? null}
          state={waktu ? undefined : "kosong"}
        />
      }
      index={index}
      className="focus-visible:outline-none!"
    >
      {!baseline ? (
        <DataState
          kind="kosong"
          variant="inline"
          title="Perubahan scope belum bisa dibedakan."
          description="Tanpa baseline Senin tidak ada patokan untuk memisahkan tambahan, pembatalan, dan penjadwalan ulang."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {pesan ? (
            <Notice
              tone="success"
              title="Alasan dikonfirmasi"
              onDismiss={() => {
                setPesan(null)
                kartuRef.current?.focus()
              }}
            >
              {pesan}
            </Notice>
          ) : null}
          {grup.map(({ jenis, judul, keterangan, kosong }) => {
            const daftar = kelompok[jenis]
            return (
              <section key={jenis} aria-label={judul} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-body font-semibold text-foreground">{judul}</h3>
                  <ToneBadge tone="neutral">{formatAngka(daftar.length)}</ToneBadge>
                  <p className="text-small text-muted-foreground">{keterangan}</p>
                </div>
                {daftar.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-4 py-3 text-small text-muted-foreground">
                    {kosong}
                  </p>
                ) : (
                  <ul className="divide-y rounded-lg border">
                    {daftar.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-4 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-body font-medium text-foreground">
                            <TiketDaftar tiket={item.tiket} tautan className="mr-1.5 text-small" />
                            {item.judul}
                          </p>
                          <p className="text-caption text-muted-foreground">
                            {namaOrang(item.picId)} · {teksJadwal(item)}
                          </p>
                          <p className="mt-1 text-small text-foreground wrap-anywhere">
                            {item.alasan ?? (
                              <span className="text-muted-foreground">
                                Alasan belum dikonfirmasi.
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <BuktiBadge bukti={item.bukti} />
                          <p className="text-caption text-muted-foreground">
                            {item.dikonfirmasiPada
                              ? `Dikonfirmasi ${formatTanggalJam(item.dikonfirmasiPada)}`
                              : "Belum dikonfirmasi"}
                          </p>
                          {item.dikonfirmasiPada === null ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => buka(item)}
                            >
                              Konfirmasi alasan
                              <span className="sr-only"> untuk {item.tiket.join(", ")}</span>
                            </Button>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="grid-cols-[minmax(0,1fr)] sm:max-w-lg"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const pembuka = pembukaRef.current
            if (pembuka?.isConnected) pembuka.focus()
            else kartuRef.current?.focus()
          }}
        >
          {sasaran ? (
            <>
              <DialogHeader>
                <DialogTitle>Konfirmasi alasan perubahan</DialogTitle>
                <DialogDescription>
                  {sasaran.tiket.join(", ")} · {sasaran.judul} (
                  {namaOrang(sasaran.picId)}). Alasan dicatat sebagai catatan
                  manual dengan waktu {formatTanggalJam(sekarang)}.
                </DialogDescription>
              </DialogHeader>
              {gagal > 0 && galat ? (
                <Notice tone="danger" title="Alasan belum bisa disimpan" />
              ) : null}
              <Field label="Alasan perubahan" error={disentuh ? galat : undefined}>
                {(control) => (
                  <Textarea
                    {...control}
                    ref={alasanRef}
                    value={alasan}
                    onChange={(event) => setAlasan(event.target.value)}
                    onBlur={() => setDisentuh(true)}
                    placeholder="Mengapa perubahan ini terjadi?"
                    rows={3}
                  />
                )}
              </Field>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Batal
                  </Button>
                </DialogClose>
                <Button type="button" onClick={simpan}>
                  Simpan alasan
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}
