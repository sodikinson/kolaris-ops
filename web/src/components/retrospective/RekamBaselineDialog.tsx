import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import { Field, Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { actions } from "@/fixtures/actions"
import { people, type PersonId } from "@/fixtures/people"
import { projects } from "@/fixtures/projects"
import type { Baseline, WeeklyReview } from "@/fixtures/retro"
import { formatAngka } from "@/lib/format"
import {
  rekamBaseline,
  usulanBaseline,
  validasiBaris,
  type BarisBaseline,
  type GalatBaris,
} from "@/lib/retro"
import { labelRentang } from "@/lib/tanggal"

type BarisForm = BarisBaseline & { manual: boolean }
type Bidang = keyof GalatBaris

const urutNama = new Intl.Collator("id")
const orangUrut = [...people].sort((a, b) => urutNama.compare(a.nama, b.nama))
const GRID = "grid grid-cols-[1.5rem_minmax(0,1fr)_9.5rem_10.5rem_2rem] gap-x-3"
const sembunyikanLabel = "[&>label]:sr-only"

function barisAwal(review: WeeklyReview): BarisForm[] {
  return usulanBaseline(actions, review)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map((item) => ({
      uid: `usulan-${item.id}`,
      sertakan: true,
      manual: false,
      picId: item.picId,
      hasil: item.judul,
      tenggat: item.deadline,
      tiket: item.key,
    }))
}

interface FormRekamProps {
  review: WeeklyReview
  sekarang: Date
  baris: BarisForm[]
  setBaris: React.Dispatch<React.SetStateAction<BarisForm[]>>
  nomor: React.RefObject<number>
  onRekam: (baseline: Baseline) => void
}

function FormRekam({ review, sekarang, baris, setBaris, nomor, onRekam }: FormRekamProps) {
  const [tersentuh, setTersentuh] = React.useState<Record<string, true>>({})
  const [dikirim, setDikirim] = React.useState(false)
  const [fokusGalat, setFokusGalat] = React.useState(0)
  const [fokusSasaran, setFokusSasaran] = React.useState<string | null>(null)
  const isiRef = React.useRef<HTMLDivElement>(null)

  const galat = Object.fromEntries(
    baris.map((item) => [item.uid, item.sertakan ? validasiBaris(item, review) : {}]),
  ) as Record<string, GalatBaris>
  const tampil = (item: BarisForm, bidang: Bidang) =>
    tersentuh[`${item.uid}:${bidang}`] || dikirim ? galat[item.uid]![bidang] : undefined

  React.useEffect(() => {
    if (fokusGalat === 0) return
    isiRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fokusGalat])

  React.useEffect(() => {
    if (!fokusSasaran) return
    isiRef.current?.querySelector<HTMLElement>(fokusSasaran)?.focus()
    setFokusSasaran(null)
  }, [fokusSasaran])

  const ubah = (uid: string, ubahan: Partial<BarisForm>) =>
    setBaris((daftar) =>
      daftar.map((item) => (item.uid === uid ? { ...item, ...ubahan } : item)),
    )
  const sentuh = (uid: string, bidang: Bidang) =>
    setTersentuh((nilai) => ({ ...nilai, [`${uid}:${bidang}`]: true }))

  const tambah = (picId: PersonId) => {
    nomor.current += 1
    const uid = `manual-${nomor.current}`
    setBaris((daftar) => [
      ...daftar,
      { uid, sertakan: true, manual: true, picId, hasil: "", tenggat: "", tiket: "" },
    ])
    setFokusSasaran(`[data-baris="${uid}"] input[type="text"]`)
  }

  const dipilih = baris.filter((item) => item.sertakan)
  const jumlahGalat = dipilih.reduce(
    (total, item) => total + Object.keys(galat[item.uid]!).length,
    0,
  )
  const ringkasan = !dikirim
    ? null
    : dipilih.length === 0
      ? "Pilih atau tambahkan minimal satu hasil yang dijanjikan."
      : jumlahGalat > 0
        ? `${formatAngka(jumlahGalat)} isian perlu diperbaiki sebelum baseline direkam.`
        : null

  const kirim = () => {
    setDikirim(true)
    if (dipilih.length === 0) return
    if (jumlahGalat > 0) {
      setFokusGalat((nilai) => nilai + 1)
      return
    }
    const baseline = rekamBaseline(baris, review, sekarang, projects)
    if (baseline) onRekam(baseline)
  }

  return (
    <>
      <div ref={isiRef} className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto px-1">
        {ringkasan ? (
          <Notice tone="danger" title="Baseline belum bisa direkam">
            {ringkasan}
          </Notice>
        ) : null}
        <div
          aria-hidden="true"
          className={`${GRID} sticky top-0 z-10 bg-card pb-1 text-caption text-muted-foreground`}
        >
          <span />
          <span>Hasil yang dijanjikan</span>
          <span>Tenggat</span>
          <span>Tiket terkait</span>
          <span />
        </div>
        {orangUrut.map((orang) => {
          const milik = baris.filter((item) => item.picId === orang.id)
          const judulId = `rekam-${orang.id}`
          return (
            <div
              key={orang.id}
              role="group"
              aria-labelledby={judulId}
              className="flex flex-col gap-3 border-t pt-4 first:border-t-0 first:pt-0"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 id={judulId} className="text-body font-semibold">
                  {orang.nama}{" "}
                  <span className="text-small font-normal text-muted-foreground">
                    · {orang.peran}
                  </span>
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-tambah={orang.id}
                  onClick={() => tambah(orang.id)}
                >
                  <Plus />
                  Tambah hasil
                  <span className="sr-only"> untuk {orang.nama}</span>
                </Button>
              </div>
              {milik.length === 0 ? (
                <p className="text-small text-muted-foreground">
                  Belum ada usulan dari Action Tracker untuk {orang.nama}.
                  Tambahkan hasil yang dijanjikan bila ada.
                </p>
              ) : null}
              {milik.map((item, indeks) => {
                const nama = `${orang.nama}, hasil ${indeks + 1}`
                return (
                  <div
                    key={item.uid}
                    data-baris={item.uid}
                    className={`${GRID} items-start`}
                  >
                    <Checkbox
                      checked={item.sertakan}
                      onCheckedChange={(nilai) =>
                        ubah(item.uid, { sertakan: nilai === true })
                      }
                      aria-label={`Sertakan ${nama}`}
                      className="mt-2.5"
                    />
                    <Field
                      label={`Hasil yang dijanjikan, ${nama}`}
                      error={tampil(item, "hasil")}
                      className={sembunyikanLabel}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          type="text"
                          value={item.hasil}
                          disabled={!item.sertakan}
                          onChange={(event) => ubah(item.uid, { hasil: event.target.value })}
                          onBlur={() => sentuh(item.uid, "hasil")}
                        />
                      )}
                    </Field>
                    <Field
                      label={`Tenggat, ${nama}`}
                      error={tampil(item, "tenggat")}
                      className={sembunyikanLabel}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          type="date"
                          value={item.tenggat}
                          min={review.mulai}
                          max={review.selesai}
                          disabled={!item.sertakan}
                          onChange={(event) => ubah(item.uid, { tenggat: event.target.value })}
                          onBlur={() => sentuh(item.uid, "tenggat")}
                        />
                      )}
                    </Field>
                    <Field
                      label={`Tiket terkait, ${nama}`}
                      error={tampil(item, "tiket")}
                      className={sembunyikanLabel}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          type="text"
                          value={item.tiket}
                          placeholder="ATL-118, ATL-121"
                          disabled={!item.sertakan}
                          onChange={(event) => ubah(item.uid, { tiket: event.target.value })}
                          onBlur={() => sentuh(item.uid, "tiket")}
                        />
                      )}
                    </Field>
                    {item.manual ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Hapus baris ${nama}`}
                        className="mt-0.5"
                        onClick={() => {
                          setBaris((daftar) => daftar.filter((b) => b.uid !== item.uid))
                          setFokusSasaran(`[data-tambah="${orang.id}"]`)
                        }}
                      >
                        <Trash2 />
                      </Button>
                    ) : (
                      <span />
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      <DialogFooter className="items-center sm:justify-between">
        <p role="status" className="text-small text-muted-foreground">
          {formatAngka(dipilih.length)} hasil dari{" "}
          {formatAngka(new Set(dipilih.map((item) => item.picId)).size)} PIC akan direkam.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Batal
            </Button>
          </DialogClose>
          <Button type="button" onClick={kirim}>
            Rekam baseline
          </Button>
        </div>
      </DialogFooter>
    </>
  )
}

export interface RekamBaselineDialogProps {
  review: WeeklyReview
  open: boolean
  onOpenChange: (open: boolean) => void
  sekarang: Date
  onRekam: (baseline: Baseline) => void
  onCloseAutoFocus: (event: Event) => void
}

export default function RekamBaselineDialog({
  review,
  open,
  onOpenChange,
  sekarang,
  onRekam,
  onCloseAutoFocus,
}: RekamBaselineDialogProps) {
  const [baris, setBaris] = React.useState<BarisForm[]>(() => barisAwal(review))
  const [konfirmasiBuang, setKonfirmasiBuang] = React.useState(false)
  const nomor = React.useRef(0)
  const terakhirRef = React.useRef<HTMLElement | null>(null)
  const awal = React.useMemo(() => JSON.stringify(barisAwal(review)), [review])
  const berubah = JSON.stringify(baris) !== awal

  const ubahTerbuka = (terbuka: boolean) => {
    if (!terbuka && berubah) {
      terakhirRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setKonfirmasiBuang(true)
      return
    }
    onOpenChange(terbuka)
  }

  const buang = () => {
    setKonfirmasiBuang(false)
    setBaris(barisAwal(review))
    nomor.current = 0
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={ubahTerbuka}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-4xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>
            Rekam baseline {labelRentang(review.mulai, review.selesai)}
          </DialogTitle>
          <DialogDescription>
            Konfirmasi hasil yang dijanjikan tiap PIC, tenggat, dan tiket
            terkait. Setelah direkam, daftar ini tetap sebagai komitmen awal;
            perubahan berikutnya dicatat sebagai perubahan scope.
          </DialogDescription>
        </DialogHeader>
        <FormRekam
          review={review}
          sekarang={sekarang}
          baris={baris}
          setBaris={setBaris}
          nomor={nomor}
          onRekam={onRekam}
        />
      </DialogContent>
      <Dialog open={konfirmasiBuang} onOpenChange={setKonfirmasiBuang}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (terakhirRef.current?.isConnected) terakhirRef.current.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Buang perubahan baseline?</DialogTitle>
            <DialogDescription>
              Isian yang sudah diubah, ditambah, atau dihapus akan kembali ke
              usulan dari Action Tracker.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              autoFocus
              onClick={() => setKonfirmasiBuang(false)}
            >
              Lanjut mengisi
            </Button>
            <Button type="button" variant="destructive" onClick={buang}>
              Buang perubahan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
