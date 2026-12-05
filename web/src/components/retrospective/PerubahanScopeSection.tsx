import * as React from "react"
import { ArrowRight, Plus } from "lucide-react"
import {
  DataState,
  Field,
  Notice,
  RadioCard,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type {
  Baseline,
  JenisPerubahan,
  PerubahanScope,
  WeeklyReview,
} from "@/fixtures/retro"
import { formatAngka, formatTanggalJam } from "@/lib/format"
import {
  batasTenggat,
  catatPerubahan,
  kelompokPerubahan,
  komitmenBisaDiubah,
  maksTeks,
  tenggatEfektif,
  validasiPerubahan,
  type DraftPerubahan,
} from "@/lib/retro"
import BuktiBadge from "./BuktiBadge"
import DialogForm from "./DialogForm"
import {
  berubah,
  namaOrang,
  orangUrut,
  petunjukPanjang,
  tanggalKunci,
  TEKS_MODE_CONTOH,
  TiketDaftar,
  usePembuka,
} from "./bantu"

const draftAwal: DraftPerubahan = {
  jenis: "tambahan",
  judul: "",
  picId: "",
  tiket: "",
  komitmenId: "",
  tenggat: "",
  alasan: "",
}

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
  review: Pick<WeeklyReview, "mulai" | "selesai">
  baseline: Baseline | null
  perubahan: readonly PerubahanScope[]
  sekarang: Date
  onKonfirmasiAlasan: (perubahanId: string, alasan: string) => void
  onCatat: (daftar: PerubahanScope[]) => void
  index?: number
}

export default function PerubahanScopeSection({
  review,
  baseline,
  perubahan,
  sekarang,
  onKonfirmasiAlasan,
  onCatat,
  index,
}: PerubahanScopeSectionProps) {
  const [sasaranId, setSasaranId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const [alasan, setAlasan] = React.useState("")
  const [pesan, setPesan] = React.useState<{ judul: string; isi: string } | null>(null)
  const [catatTerbuka, setCatatTerbuka] = React.useState(false)
  const [draft, setDraft] = React.useState(draftAwal)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const konfirmasi = usePembuka(kartuRef)
  const catat = usePembuka(kartuRef)

  const sasaran = perubahan.find((item) => item.id === sasaranId) ?? null
  const galat = alasan.trim() === "" ? "Tulis alasan perubahan sebelum menyimpan." : undefined
  const kelompok = kelompokPerubahan(perubahan)
  const waktu = perubahan
    .flatMap((item) => (item.dikonfirmasiPada ? [item.dikonfirmasiPada] : []))
    .sort()
    .at(-1)

  const buka = (item: PerubahanScope) => {
    konfirmasi.ingat()
    setAlasan("")
    setSasaranId(item.id)
    setTerbuka(true)
  }

  const simpan = () => {
    if (!sasaran) return
    onKonfirmasiAlasan(sasaran.id, alasan.trim())
    setTerbuka(false)
    setPesan({
      judul: "Alasan dikonfirmasi",
      isi: `Alasan untuk ${sasaran.tiket.join(", ")} dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual. ${TEKS_MODE_CONTOH}`,
    })
  }

  const pilihan = baseline
    ? komitmenBisaDiubah(baseline, perubahan).sort(
        (a, b) =>
          namaOrang(a.picId).localeCompare(namaOrang(b.picId), "id") ||
          tenggatEfektif(a, perubahan).localeCompare(tenggatEfektif(b, perubahan)) ||
          a.id.localeCompare(b.id),
      )
    : []
  const tersisih = baseline ? baseline.komitmen.length - pilihan.length : 0
  const komitmenDraft = baseline?.komitmen.find((item) => item.id === draft.komitmenId)
  const galatCatat = baseline ? validasiPerubahan(draft, baseline, perubahan, review) : {}
  const rentang = batasTenggat(review, review.mulai)
  const tambahan = draft.jenis === "tambahan"

  const bukaCatat = () => {
    catat.ingat()
    setDraft(draftAwal)
    setCatatTerbuka(true)
  }

  const simpanCatat = () => {
    const daftar = catatPerubahan(perubahan, draft, baseline, review, sekarang)
    if (!daftar || !baseline) return
    onCatat(daftar)
    setCatatTerbuka(false)
    const baru = daftar.at(-1)!
    const judul = grup.find((item) => item.jenis === baru.jenis)!.judul
    const efek =
      baru.jenis === "tambahan"
        ? "Tidak masuk penyebut"
        : baru.jenis === "jadwal-ulang"
          ? `Tenggat ${tanggalKunci(baru.tenggatLama!)} menjadi ${tanggalKunci(baru.tenggat!)}, tetap dihitung di penyebut`
          : "Tetap dihitung di penyebut"
    setPesan({
      judul: `${judul} dicatat`,
      isi: `${baru.tiket.length > 0 ? `${baru.tiket.join(", ")} · ` : ""}${baru.judul} (${namaOrang(baru.picId)}) dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual. ${efek}: penyebut pemenuhan komitmen tetap ${formatAngka(baseline.komitmen.length)}. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      title="Perubahan scope"
      description="Perubahan setelah baseline Senin, dipisah menurut jenisnya, dengan alasan dan waktu konfirmasi."
      divider
      action={
        baseline ? (
          <Button type="button" variant="outline" size="sm" onClick={bukaCatat}>
            <Plus />
            Catat perubahan
          </Button>
        ) : undefined
      }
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
          description="Tanpa baseline Senin tidak ada patokan untuk memisahkan tambahan, pembatalan, dan penjadwalan ulang. Rekam baseline di bagian Baseline Senin untuk mulai mencatat."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {pesan ? (
            <Notice
              tone="success"
              title={pesan.judul}
              className="wrap-anywhere"
              onDismiss={() => {
                setPesan(null)
                kartuRef.current?.focus()
              }}
            >
              {pesan.isi}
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
                          <p className="text-body font-medium text-foreground wrap-anywhere">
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

      {sasaran ? (
        <DialogForm
          open={terbuka}
          onOpenChange={setTerbuka}
          judul="Konfirmasi alasan perubahan"
          deskripsi={`${sasaran.tiket.join(", ")} · ${sasaran.judul} (${namaOrang(sasaran.picId)}). Alasan dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
          kotor={alasan !== ""}
          galat={galat ? { alasan: galat } : {}}
          simpan="Simpan alasan"
          onSimpan={simpan}
          onCloseAutoFocus={konfirmasi.kembalikan}
        >
          {(tampil) => (
            <Field label="Alasan perubahan" error={tampil("alasan")}>
              {(control) => (
                <Textarea
                  {...control}
                  aria-required="true"
                  value={alasan}
                  onChange={(event) => setAlasan(event.target.value)}
                  placeholder="Mengapa perubahan ini terjadi?"
                  rows={3}
                />
              )}
            </Field>
          )}
        </DialogForm>
      ) : null}

      <DialogForm
        open={catatTerbuka}
        onOpenChange={setCatatTerbuka}
        judul="Catat perubahan scope"
        deskripsi={`Perubahan setelah baseline Senin. Waktu konfirmasi ${formatTanggalJam(sekarang)}, dicatat sebagai catatan manual.`}
        kotor={berubah(draft, draftAwal)}
        galat={galatCatat}
        simpan="Simpan perubahan"
        onSimpan={simpanCatat}
        onCloseAutoFocus={catat.kembalikan}
      >
        {(tampil) => (
          <>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-1.5 text-small font-medium">Jenis perubahan</legend>
              {grup.map(({ jenis, judul, keterangan }) => (
                <RadioCard
                  key={jenis}
                  name="jenis-perubahan"
                  value={jenis}
                  checked={draft.jenis === jenis}
                  onChange={() => setDraft({ ...draft, jenis })}
                >
                  <span className="text-body font-medium text-foreground">{judul}</span>
                  <span className="text-small text-muted-foreground">{keterangan}</span>
                </RadioCard>
              ))}
            </fieldset>
            {tambahan ? (
              <>
                <Field
                  label="Judul tambahan"
                  hint={petunjukPanjang(maksTeks.judul)}
                  error={tampil("judul")}
                >
                  {(control) => (
                    <Input
                      {...control}
                      aria-required="true"
                      value={draft.judul}
                      onChange={(event) => setDraft({ ...draft, judul: event.target.value })}
                      placeholder="Hasil atau tiket baru setelah baseline"
                    />
                  )}
                </Field>
                <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                  <Field label="PIC" error={tampil("picId")}>
                    {(control) => (
                      <Select
                        required
                        value={draft.picId}
                        onValueChange={(picId) => setDraft({ ...draft, picId })}
                      >
                        <SelectTrigger {...control} className="w-full">
                          <SelectValue placeholder="Pilih PIC" />
                        </SelectTrigger>
                        <SelectContent>
                          {orangUrut.map((orang) => (
                            <SelectItem key={orang.id} value={orang.id}>
                              {orang.nama}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </Field>
                  <Field label="Tenggat" error={tampil("tenggat")}>
                    {(control) => (
                      <Input
                        {...control}
                        type="date"
                        aria-required="true"
                        min={rentang.min}
                        max={rentang.maks}
                        value={draft.tenggat}
                        onChange={(event) => setDraft({ ...draft, tenggat: event.target.value })}
                      />
                    )}
                  </Field>
                </div>
                <Field
                  label="Tiket terkait (opsional)"
                  hint="Contoh: ATL-118, dipisah koma."
                  error={tampil("tiket")}
                >
                  {(control) => (
                    <Input
                      {...control}
                      value={draft.tiket}
                      onChange={(event) => setDraft({ ...draft, tiket: event.target.value })}
                    />
                  )}
                </Field>
              </>
            ) : (
              <>
                <Field
                  label="Komitmen awal"
                  hint={
                    tersisih > 0
                      ? `${formatAngka(tersisih)} komitmen tidak ditampilkan karena sudah dikonfirmasi selesai atau dibatalkan.`
                      : undefined
                  }
                  error={tampil("komitmenId")}
                >
                  {(control) => (
                    <Select
                      required
                      value={draft.komitmenId}
                      onValueChange={(komitmenId) => setDraft({ ...draft, komitmenId })}
                    >
                      <SelectTrigger {...control} className="w-full">
                        <SelectValue placeholder="Pilih komitmen dari baseline" />
                      </SelectTrigger>
                      <SelectContent>
                        {pilihan.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {namaOrang(item.picId)} · {item.hasil}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
                {draft.jenis === "jadwal-ulang" ? (
                  <Field
                    label="Tenggat baru"
                    hint={
                      komitmenDraft
                        ? `Tenggat sekarang ${tanggalKunci(tenggatEfektif(komitmenDraft, perubahan))}; tenggat lama tetap tersimpan.`
                        : undefined
                    }
                    error={tampil("tenggat")}
                  >
                    {(control) => (
                      <Input
                        {...control}
                        type="date"
                        aria-required="true"
                        min={rentang.min}
                        max={rentang.maks}
                        value={draft.tenggat}
                        onChange={(event) => setDraft({ ...draft, tenggat: event.target.value })}
                      />
                    )}
                  </Field>
                ) : null}
              </>
            )}
            <Field
              label="Alasan perubahan"
              hint={petunjukPanjang(maksTeks.alasan)}
              error={tampil("alasan")}
            >
              {(control) => (
                <Textarea
                  {...control}
                  aria-required="true"
                  value={draft.alasan}
                  onChange={(event) => setDraft({ ...draft, alasan: event.target.value })}
                  placeholder="Mengapa perubahan ini terjadi?"
                  rows={3}
                />
              )}
            </Field>
          </>
        )}
      </DialogForm>
    </SectionCard>
  )
}
