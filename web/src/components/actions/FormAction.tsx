import * as React from "react"
import { Plus, Trash2 } from "lucide-react"
import { Field, Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  URUTAN_FIELD,
  adaGalat,
  sumberJenisLabel,
  validasiDraft,
  type ActionItem,
  type DraftAction,
  type FieldDraft,
  type GagalAksi,
  type Orang,
  type Proyek,
  type SumberJenis,
} from "@/lib/actions"
import { actionStatusMeta, type ActionStatus } from "@/lib/status"

const statusForm: ActionStatus[] = [
  "terbuka",
  "berjalan",
  "menunggu",
  "blocked",
]
const jenisSumber = Object.keys(sumberJenisLabel) as SumberJenis[]

const contohSumber: Record<SumberJenis, string> = {
  tiket: "ATL-118",
  standup: "Standup Pumble 2 Des",
  meeting: "Weekly Holding 4 Des",
  dokumen: "MoM Briefing Senin 30 Nov",
}

const ubahDraft = (
  draft: DraftAction,
  perubahan: Partial<DraftAction>,
): DraftAction => ({ ...draft, ...perubahan })

export function FormAction({
  awal,
  item,
  orang,
  proyek,
  hariIni,
  konfirmasiBuang,
  onDirtyChange,
  onSimpan,
  onBatal,
  onLanjutEdit,
  onBuang,
}: {
  awal: DraftAction
  item: ActionItem | null
  orang: readonly Orang[]
  proyek: readonly Proyek[]
  hariIni: string
  konfirmasiBuang: boolean
  onDirtyChange: (kotor: boolean) => void
  onSimpan: (draft: DraftAction) => Promise<GagalAksi | null>
  onBatal: () => void
  onLanjutEdit: () => void
  onBuang: () => void
}) {
  const uid = React.useId()
  const [draft, setDraft] = React.useState(awal)
  const [dicoba, setDicoba] = React.useState(false)
  const [gagal, setGagal] = React.useState<{
    hasil: GagalAksi
    draft: DraftAction
  } | null>(null)
  const [mengirim, setMengirim] = React.useState(false)
  const mengirimRef = React.useRef(false)
  const nextManual = React.useRef(item !== null)
  const idField = React.useRef<Partial<Record<FieldDraft, string>>>({})
  const idSumber = React.useRef<Record<number, string>>({})
  const fokusTerakhir = React.useRef<HTMLElement | null>(null)
  const tambahRef = React.useRef<HTMLButtonElement>(null)
  const sumberBaru = React.useRef(false)

  const selesai = item?.status === "selesai"
  const validasi = validasiDraft(draft, {
    today: hariIni,
    statusAwal: item?.status,
    pilihan: { orang, proyek },
  })
  const jumlahGalat =
    Object.keys(validasi.galat).length +
    Object.keys(validasi.galatSumber).length
  const galatServer = (field: FieldDraft) =>
    gagal && gagal.draft[field] === draft[field]
      ? gagal.hasil.galat?.[field]
      : undefined
  const galatServerSumber = (indeks: number) => {
    const lama = gagal?.draft.daftarSumber[indeks]
    const baru = draft.daftarSumber[indeks]
    return lama &&
      baru &&
      lama.jenis === baru.jenis &&
      lama.label === baru.label
      ? gagal?.hasil.galatSumber?.[indeks]
      : undefined
  }
  const kotor = JSON.stringify(draft) !== JSON.stringify(awal)

  React.useEffect(() => onDirtyChange(kotor), [kotor, onDirtyChange])

  React.useEffect(() => {
    if (!sumberBaru.current) return
    sumberBaru.current = false
    document
      .getElementById(idSumber.current[draft.daftarSumber.length - 1] ?? "")
      ?.focus()
  }, [draft.daftarSumber.length])

  const galat = (field: FieldDraft) =>
    dicoba ? (validasi.galat[field] ?? galatServer(field)) : undefined
  const galatSumber = (indeks: number) =>
    dicoba
      ? (validasi.galatSumber[indeks] ?? galatServerSumber(indeks))
      : undefined
  const catatId = (field: FieldDraft, id: string) => {
    idField.current[field] = id
  }

  const kirim = async (event: React.SubmitEvent) => {
    event.preventDefault()
    if (mengirimRef.current) return
    setDicoba(true)
    if (adaGalat(validasi)) {
      const field = URUTAN_FIELD.find((nama) => validasi.galat[nama])
      const baris = Number(Object.keys(validasi.galatSumber)[0])
      const id = field ? idField.current[field] : idSumber.current[baris]
      document.getElementById(id ?? "")?.focus()
      return
    }
    mengirimRef.current = true
    setMengirim(true)
    const hasil = await onSimpan(draft)
    mengirimRef.current = false
    setMengirim(false)
    setGagal(hasil ? { hasil, draft } : null)
    const field = URUTAN_FIELD.find((nama) => hasil?.galat?.[nama])
    if (field) document.getElementById(idField.current[field] ?? "")?.focus()
  }

  const lanjut = () => {
    onLanjutEdit()
    const target = fokusTerakhir.current
    if (target?.isConnected) target.focus()
  }

  const ubahSumber = (
    indeks: number,
    perubahan: Partial<DraftAction["daftarSumber"][number]>,
  ) =>
    setDraft((sebelumnya) =>
      ubahDraft(sebelumnya, {
        daftarSumber: sebelumnya.daftarSumber.map((sumber, i) =>
          i === indeks ? { ...sumber, ...perubahan } : sumber,
        ),
      }),
    )

  return (
    <form
      noValidate
      onSubmit={kirim}
      onFocusCapture={(event) => {
        if (!(event.target as HTMLElement).closest("[data-buang]")) {
          fokusTerakhir.current = event.target as HTMLElement
        }
      }}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <DialogHeader className="shrink-0 pr-6">
        <DialogTitle>{item ? "Edit action" : "Action baru"}</DialogTitle>
        <DialogDescription>
          {item ? (
            <>
              <span className="font-mono">{item.key}</span>. Satu action punya
              satu PIC; pihak yang bertindak berikutnya boleh orang lain. Semua
              isian wajib kecuali yang bertanda opsional.
            </>
          ) : (
            "Satu action punya satu PIC; pihak yang bertindak berikutnya boleh orang lain. Semua isian wajib kecuali yang bertanda opsional."
          )}
        </DialogDescription>
      </DialogHeader>

      <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-4 scroll-py-6 overflow-y-auto px-2 py-1">
        {dicoba && jumlahGalat > 0 ? (
          <Notice tone="danger" title="Action belum disimpan">
            Perbaiki {jumlahGalat} isian yang ditandai.
          </Notice>
        ) : null}
        {gagal ? (
          <Notice tone="danger" title="Action belum disimpan">
            {gagal.hasil.pesan}
          </Notice>
        ) : null}

        <Field label="Judul" error={galat("judul")}>
          {(control) => {
            catatId("judul", control.id)
            return (
              <Input
                {...control}
                aria-required="true"
                autoFocus
                value={draft.judul}
                placeholder="Hasil yang diharapkan, bukan aktivitasnya"
                onChange={(event) =>
                  setDraft(ubahDraft(draft, { judul: event.target.value }))
                }
              />
            )
          }}
        </Field>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Field label="Proyek" error={galat("projectId")}>
            {(control) => {
              catatId("projectId", control.id)
              return (
                <Select
                  required
                  value={draft.projectId}
                  onValueChange={(nilai) =>
                    setDraft(ubahDraft(draft, { projectId: nilai }))
                  }
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue placeholder="Pilih proyek" />
                  </SelectTrigger>
                  <SelectContent>
                    {proyek.map((entri) => (
                      <SelectItem key={entri.id} value={entri.id}>
                        {entri.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )
            }}
          </Field>

          <Field label="PIC (penanggung jawab hasil)" error={galat("picId")}>
            {(control) => {
              catatId("picId", control.id)
              return (
                <Select
                  required
                  value={draft.picId}
                  onValueChange={(nilai) =>
                    setDraft(
                      ubahDraft(
                        draft,
                        nextManual.current
                          ? { picId: nilai }
                          : { picId: nilai, nextActorId: nilai },
                      ),
                    )
                  }
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue placeholder="Pilih satu PIC" />
                  </SelectTrigger>
                  <SelectContent>
                    {orang.map((entri) => (
                      <SelectItem key={entri.id} value={entri.id}>
                        {entri.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )
            }}
          </Field>

          <Field
            label="Pihak yang bertindak berikutnya"
            error={galat("nextActorId")}
          >
            {(control) => {
              catatId("nextActorId", control.id)
              return (
                <Select
                  required
                  value={draft.nextActorId}
                  onValueChange={(nilai) => {
                    nextManual.current = true
                    setDraft(ubahDraft(draft, { nextActorId: nilai }))
                  }}
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue placeholder="Pilih pihak berikutnya" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ari">Ari</SelectItem>
                    {orang.map((entri) => (
                      <SelectItem key={entri.id} value={entri.id}>
                        {entri.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )
            }}
          </Field>

          <Field
            label="Status"
            error={galat("status")}
            hint={
              selesai
                ? "Gunakan Buka kembali di detail untuk mengubah status."
                : undefined
            }
          >
            {(control) => {
              catatId("status", control.id)
              return (
                <Select
                  required
                  value={draft.status}
                  disabled={selesai}
                  onValueChange={(nilai) =>
                    setDraft(
                      ubahDraft(draft, { status: nilai as ActionStatus }),
                    )
                  }
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(selesai
                      ? (["selesai"] as ActionStatus[])
                      : statusForm
                    ).map((status) => (
                      <SelectItem key={status} value={status}>
                        {actionStatusMeta[status].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )
            }}
          </Field>

          <Field label="Tanggal follow-up" error={galat("followUp")}>
            {(control) => {
              catatId("followUp", control.id)
              return (
                <Input
                  {...control}
                  type="date"
                  aria-required="true"
                  value={draft.followUp}
                  onChange={(event) =>
                    setDraft(ubahDraft(draft, { followUp: event.target.value }))
                  }
                />
              )
            }}
          </Field>

          <Field label="Deadline hasil" error={galat("deadline")}>
            {(control) => {
              catatId("deadline", control.id)
              return (
                <Input
                  {...control}
                  type="date"
                  aria-required="true"
                  value={draft.deadline}
                  onChange={(event) =>
                    setDraft(ubahDraft(draft, { deadline: event.target.value }))
                  }
                />
              )
            }}
          </Field>
        </div>

        {validasi.peringatan.map((teks) => (
          <Notice key={teks} tone="warning" title="Periksa tanggalnya">
            {teks}
          </Notice>
        ))}

        <Field label="Pertanyaan atau keputusan (opsional)">
          {(control) => (
            <Textarea
              {...control}
              value={draft.pertanyaan}
              placeholder="Apa yang perlu diputuskan atau dijawab?"
              rows={2}
              onChange={(event) =>
                setDraft(ubahDraft(draft, { pertanyaan: event.target.value }))
              }
            />
          )}
        </Field>

        <div className="flex items-start gap-2">
          <Checkbox
            id={`${uid}-holding`}
            aria-describedby={`${uid}-holding-hint`}
            checked={draft.holding}
            className="mt-0.5"
            onCheckedChange={(nilai) =>
              setDraft(ubahDraft(draft, { holding: nilai === true }))
            }
          />
          <div className="flex flex-col gap-0.5">
            <Label
              htmlFor={`${uid}-holding`}
              className="text-small font-medium"
            >
              Untuk Holding
            </Label>
            <p
              id={`${uid}-holding-hint`}
              className="text-small text-muted-foreground"
            >
              Masukkan ke bahan rapat weekly dan monthly Holding.
            </p>
          </div>
        </div>

        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="text-small font-medium">Sumber (opsional)</legend>
          <p className="text-small text-muted-foreground">
            Tiket, standup, meeting, atau dokumen yang menjadi dasar action.
            Rujukan hanya disimpan di kolaris-ops; Jira dan Pumble tidak diubah.
          </p>
          {draft.daftarSumber.length > 0 ? (
            <div className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.25rem] gap-x-2 text-caption text-muted-foreground">
              <span>Jenis</span>
              <span>Rujukan</span>
            </div>
          ) : null}
          {draft.daftarSumber.map((sumber, indeks) => (
            <div
              key={indeks}
              className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.25rem] items-start gap-x-2"
            >
              <Field
                label={`Jenis sumber ${indeks + 1}`}
                className="[&>label]:sr-only"
              >
                {(control) => (
                  <Select
                    value={sumber.jenis}
                    onValueChange={(nilai) =>
                      ubahSumber(indeks, {
                        jenis: nilai as SumberJenis,
                        ref: undefined,
                      })
                    }
                  >
                    <SelectTrigger {...control} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {jenisSumber.map((jenis) => (
                        <SelectItem key={jenis} value={jenis}>
                          {sumberJenisLabel[jenis]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
              <Field
                label={`Rujukan sumber ${indeks + 1}`}
                className="min-w-0 [&>label]:sr-only"
                error={galatSumber(indeks)}
              >
                {(control) => {
                  idSumber.current[indeks] = control.id
                  return (
                    <Input
                      {...control}
                      value={sumber.label}
                      placeholder={contohSumber[sumber.jenis]}
                      onChange={(event) =>
                        ubahSumber(indeks, { label: event.target.value })
                      }
                    />
                  )
                }}
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Hapus sumber ${indeks + 1}`}
                className="size-9"
                onClick={() => {
                  setDraft(
                    ubahDraft(draft, {
                      daftarSumber: draft.daftarSumber.filter(
                        (_, i) => i !== indeks,
                      ),
                    }),
                  )
                  tambahRef.current?.focus()
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            ref={tambahRef}
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => {
              sumberBaru.current = true
              setDraft(
                ubahDraft(draft, {
                  daftarSumber: [
                    ...draft.daftarSumber,
                    { jenis: "tiket", label: "" },
                  ],
                }),
              )
            }}
          >
            <Plus />
            Tambah sumber
          </Button>
        </fieldset>
      </div>

      {konfirmasiBuang ? (
        <div data-buang="" className="grid shrink-0 gap-3">
          <Notice tone="warning" title="Buang perubahan yang belum disimpan?">
            Isian yang sudah diubah akan hilang.
          </Notice>
          <DialogFooter>
            <Button type="button" variant="outline" autoFocus onClick={lanjut}>
              Lanjut mengedit
            </Button>
            <Button type="button" variant="destructive" onClick={onBuang}>
              Buang perubahan
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <DialogFooter className="shrink-0">
          <Button type="button" variant="outline" onClick={onBatal}>
            Batal
          </Button>
          <Button type="submit" aria-busy={mengirim}>
            {mengirim
              ? "Menyimpan…"
              : item
                ? "Simpan perubahan"
                : "Simpan action"}
          </Button>
        </DialogFooter>
      )}
    </form>
  )
}
