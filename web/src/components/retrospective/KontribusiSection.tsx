import * as React from "react"
import { Plus } from "lucide-react"
import {
  DataState,
  DataStateIcon,
  DetailItem,
  DetailList,
  Field,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { people, type Person } from "@/fixtures/people"
import type { Kontribusi, KpiPeran, WeeklyReview } from "@/fixtures/retro"
import { formatAngka, formatTanggalJam } from "@/lib/format"
import {
  adaDariStandup,
  gabungKontribusi,
  hasilSelesaiUnik,
  jenisKontribusiLabel,
  kontribusiPerPic,
  maksTeks,
  simpanKpi,
  statusKpi,
  statusKpiMeta,
  tambahKontribusi,
  teksDariAngka,
  totalKontribusiTim,
  urutanJenisKontribusi,
  validasiKontribusi,
  validasiKpi,
  type DraftKontribusi,
  type DraftKpi,
  type KelengkapanStandup,
  type KontribusiPic,
} from "@/lib/retro"
import { dataStateMeta, toneClasses, type DataStateKind } from "@/lib/status"
import { labelRentang } from "@/lib/tanggal"
import { cn } from "@/lib/utils"
import BuktiBadge from "./BuktiBadge"
import DialogForm from "./DialogForm"
import {
  berubah,
  inisial,
  namaOrang,
  petunjukPanjang,
  TEKS_MODE_CONTOH,
  TiketDaftar,
  usePembuka,
} from "./bantu"

const TANPA_HASIL = "tanpa-hasil"

const draftKontribusiAwal: DraftKontribusi = { deskripsi: "", hasilId: "" }

const draftKpiAwal = (periode: string): DraftKpi => ({
  nama: "",
  target: "",
  aktual: "",
  satuan: "",
  arah: "naik",
  periode,
  buktiTeks: "",
})

const draftKpiDari = (kpi: KpiPeran): DraftKpi => ({
  nama: kpi.nama,
  target: teksDariAngka(kpi.target),
  aktual: teksDariAngka(kpi.aktual),
  satuan: kpi.satuan,
  arah: kpi.arah,
  periode: kpi.periode,
  buktiTeks: kpi.buktiTeks,
})

const judulState: Record<DataStateKind, string> = {
  kosong: "Minggu belum dimulai.",
  "belum-sinkron": "Standup belum ditarik.",
  parsial: "Data standup belum lengkap.",
  offline: "Standup dari penyimpanan terakhir.",
  gagal: "Penarikan standup gagal.",
}

const nilaiKpi = (angka: number, satuan: string) =>
  `${formatAngka(angka, 2)}${satuan === "%" ? "%" : ` ${satuan}`}`

function KpiPanel({
  kpi,
  nama,
  onUbah,
}: {
  kpi: KpiPeran
  nama: string
  onUbah: () => void
}) {
  const status = statusKpiMeta[statusKpi(kpi)]
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted p-3 wrap-anywhere">
      <p className="text-small font-medium text-foreground">{kpi.nama}</p>
      <dl className="grid grid-cols-2 gap-x-3 text-small">
        <div>
          <dt className="text-caption text-muted-foreground">Target</dt>
          <dd className="tabular-nums text-foreground">
            {kpi.arah === "naik" ? "min." : "maks."} {nilaiKpi(kpi.target, kpi.satuan)}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">Aktual</dt>
          <dd className="tabular-nums text-foreground">
            {kpi.aktual === null ? "Belum tersedia" : nilaiKpi(kpi.aktual, kpi.satuan)}
          </dd>
        </div>
      </dl>
      <div>
        <ToneBadge tone={status.tone} dot>
          {status.label}
        </ToneBadge>
      </div>
      <p className="text-caption text-muted-foreground">Periode: {kpi.periode}</p>
      <p className="text-caption text-muted-foreground">Bukti: {kpi.buktiTeks}</p>
      <div>
        <BuktiBadge bukti={kpi.bukti} />
      </div>
      <Button type="button" variant="outline" size="sm" className="self-start" onClick={onUbah}>
        Ubah KPI
        <span className="sr-only">
          {" "}
          {kpi.nama} untuk {nama}
        </span>
      </Button>
    </div>
  )
}

function KartuPic({
  data,
  kelengkapan,
  pesan,
  onTutupPesan,
  onTambahKontribusi,
  onTambahKpi,
  onUbahKpi,
}: {
  data: KontribusiPic
  kelengkapan: KelengkapanStandup
  pesan: PesanKontribusi | null
  onTutupPesan: () => void
  onTambahKontribusi: (person: Person) => void
  onTambahKpi: (person: Person) => void
  onUbahKpi: (person: Person, kpi: KpiPeran) => void
}) {
  const artikelRef = React.useRef<HTMLElement>(null)
  const pesanRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (pesan) pesanRef.current?.scrollIntoView({ block: "nearest" })
  }, [pesan])
  const { person, perJenis, kpi } = data
  const adaKontribusi = urutanJenisKontribusi.some((jenis) => perJenis[jenis].length > 0)
  const state = kelengkapan.state
  const namaDepan = person.nama.split(" ")[0]

  return (
    <article
      ref={artikelRef}
      tabIndex={-1}
      aria-labelledby={`kontribusi-${person.id}`}
      className="flex flex-col gap-4 rounded-lg border p-4 focus-visible:outline-none!"
    >
      <header className="flex items-center gap-3">
        <Avatar className="size-9">
          <AvatarFallback className="bg-brand-soft text-small font-semibold text-brand-strong">
            {inisial(person.nama)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 id={`kontribusi-${person.id}`} className="text-body font-semibold text-foreground">
            {person.nama}
          </h3>
          <p className="text-caption text-muted-foreground">{person.peran}</p>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-x-8 gap-y-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <div className="flex min-w-0 flex-col gap-3">
          {adaKontribusi ? (
            urutanJenisKontribusi
              .filter((jenis) => perJenis[jenis].length > 0)
              .map((jenis) => (
                <section key={jenis}>
                  <h4 className="text-caption text-muted-foreground">
                    {jenisKontribusiLabel[jenis]}
                  </h4>
                  <ul className="divide-y">
                    {perJenis[jenis].map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 py-2 text-small"
                      >
                        <span className="min-w-0 text-foreground wrap-anywhere">
                          {item.deskripsi}
                          {item.tiket.length > 0 ? (
                            <>
                              {" "}
                              <TiketDaftar tiket={item.tiket} tautan />
                            </>
                          ) : null}
                        </span>
                        <BuktiBadge bukti={item.bukti} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))
          ) : (
            <DataState
              kind={kelengkapan.lengkap ? "kosong" : (state ?? "kosong")}
              variant="inline"
              title={
                kelengkapan.lengkap
                  ? "Belum ada kontribusi tercatat."
                  : judulState[state ?? "kosong"]
              }
              description={
                kelengkapan.lengkap
                  ? "Belum ada hasil, review, atau bantuan yang tertaut minggu ini."
                  : `Belum ada kontribusi tertaut untuk ${namaDepan}. Ini bukan berarti tidak ada kontribusi: standup belum seluruhnya tertarik.`
              }
            />
          )}
          {adaKontribusi && !adaDariStandup(perJenis) && !kelengkapan.lengkap && state ? (
            <p
              className={cn(
                "flex items-start gap-1.5 text-caption",
                toneClasses[dataStateMeta[state].tone].fg,
              )}
            >
              <DataStateIcon kind={state} className="mt-px size-3.5 shrink-0" />
              Review, bantuan lintas tim, dan pekerjaan di luar Jira dari standup
              belum tampil: standup belum lengkap, bukan berarti tidak ada.
            </p>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => onTambahKontribusi(person)}
          >
            <Plus />
            Tambah kerja di luar Jira
            <span className="sr-only"> untuk {person.nama}</span>
          </Button>
        </div>
        <section className="flex min-w-0 flex-col gap-2">
          <h4 className="text-caption text-muted-foreground">KPI peran</h4>
          {kpi.length === 0 ? (
            <p className="text-small text-muted-foreground">
              Belum ada target KPI untuk peran ini.
            </p>
          ) : (
            kpi.map((item) => (
              <KpiPanel
                key={item.id}
                kpi={item}
                nama={person.nama}
                onUbah={() => onUbahKpi(person, item)}
              />
            ))
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => onTambahKpi(person)}
          >
            <Plus />
            Tambah KPI
            <span className="sr-only"> untuk {person.nama}</span>
          </Button>
        </section>
      </div>
      {pesan ? (
        <Notice
          ref={pesanRef}
          tone="success"
          title={pesan.judul}
          className="wrap-anywhere"
          onDismiss={() => {
            onTutupPesan()
            artikelRef.current?.focus()
          }}
        >
          {pesan.isi}
        </Notice>
      ) : null}
    </article>
  )
}

interface PesanKontribusi {
  picId: string
  judul: string
  isi: string
}

export interface KontribusiSectionProps {
  review: WeeklyReview
  kelengkapan: KelengkapanStandup
  cakupan: string | null
  catatan: string | null
  waktuSumber: string | null
  sekarang: Date
  onUbahKontribusi: (daftar: Kontribusi[]) => void
  onUbahKpi: (daftar: KpiPeran[]) => void
  index?: number
}

export default function KontribusiSection({
  review,
  kelengkapan,
  cakupan,
  catatan,
  waktuSumber,
  sekarang,
  onUbahKontribusi,
  onUbahKpi,
  index,
}: KontribusiSectionProps) {
  const [sasaran, setSasaran] = React.useState<Person | null>(null)
  const [kontribusiTerbuka, setKontribusiTerbuka] = React.useState(false)
  const [draftKontribusi, setDraftKontribusi] = React.useState(draftKontribusiAwal)
  const [kpiTerbuka, setKpiTerbuka] = React.useState(false)
  const [kpiId, setKpiId] = React.useState<string | null>(null)
  const [draftKpi, setDraftKpi] = React.useState(() => draftKpiAwal(""))
  const [pesan, setPesan] = React.useState<PesanKontribusi | null>(null)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const pembuka = usePembuka(kartuRef)
  const belumMulai = kelengkapan.state === "kosong"
  const kontribusi = gabungKontribusi(review.kontribusi, review.baseline, review.selesai)
  const total = totalKontribusiTim(kontribusi)
  const selesai = hasilSelesaiUnik(kontribusi, review.baseline, review.selesai)
  const kelompok = kontribusiPerPic(kontribusi, review.kpi, people)
  const periodeAwal = labelRentang(review.mulai, review.selesai)
  const hasilPilihan = [...(review.baseline?.komitmen ?? [])].sort(
    (a, b) =>
      namaOrang(a.picId).localeCompare(namaOrang(b.picId), "id") || a.hasil.localeCompare(b.hasil, "id"),
  )
  const kpiDiubah = review.kpi.find((item) => item.id === kpiId)
  const awalKpi = kpiDiubah ? draftKpiDari(kpiDiubah) : draftKpiAwal(periodeAwal)

  const bukaKontribusi = (person: Person) => {
    pembuka.ingat()
    setSasaran(person)
    setDraftKontribusi(draftKontribusiAwal)
    setKontribusiTerbuka(true)
  }

  const bukaKpi = (person: Person, kpi: KpiPeran | null) => {
    pembuka.ingat()
    setSasaran(person)
    setKpiId(kpi?.id ?? null)
    setDraftKpi(kpi ? draftKpiDari(kpi) : draftKpiAwal(periodeAwal))
    setKpiTerbuka(true)
  }

  const simpanKontribusi = () => {
    if (!sasaran) return
    const daftar = tambahKontribusi(review.kontribusi, sasaran.id, draftKontribusi, review.baseline, review)
    if (!daftar) return
    const baru = daftar.at(-1)!
    const hasil = review.baseline?.komitmen.find((item) => item.id === baru.hasilId)
    onUbahKontribusi(daftar)
    setKontribusiTerbuka(false)
    setPesan({
      picId: sasaran.id,
      judul: "Kerja di luar Jira ditambahkan",
      isi: `${baru.deskripsi} (${sasaran.nama}) dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual.${hasil ? ` Terkait hasil "${hasil.hasil}"; hasil yang sama tetap dihitung sekali di total tim.` : ""} ${TEKS_MODE_CONTOH}`,
    })
  }

  const simpanKpiForm = () => {
    if (!sasaran) return
    const daftar = simpanKpi(review.kpi, sasaran.id, kpiId, draftKpi, review)
    if (!daftar) return
    setKpiTerbuka(false)
    if (!berubah(daftar, review.kpi)) return
    const baru = kpiId ? daftar.find((item) => item.id === kpiId)! : daftar.at(-1)!
    onUbahKpi(daftar)
    setPesan({
      picId: sasaran.id,
      judul: kpiId ? "KPI diperbarui" : "KPI ditambahkan",
      isi: `${baru.nama} (${sasaran.nama}), target ${baru.arah === "naik" ? "min." : "maks."} ${nilaiKpi(baru.target, baru.satuan)}, aktual ${baru.aktual === null ? "belum tersedia" : nilaiKpi(baru.aktual, baru.satuan)}. Status: ${statusKpiMeta[statusKpi(baru)].label}. Dicatat ${formatTanggalJam(sekarang)} sebagai catatan manual. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      className="focus-visible:outline-none!"
      title="Kontribusi per PIC"
      description="Bahan coaching, berurutan abjad. Tanpa peringkat dan tanpa perbandingan jumlah chat atau tiket antar orang."
      divider
      footer={
        <SourceStamp
          source="Jira, Pumble, dan konfirmasi Ari"
          updatedAt={waktuSumber}
          state={kelengkapan.state ?? undefined}
        />
      }
      index={index}
    >
      {belumMulai ? (
        <DataState
          kind="kosong"
          variant="inline"
          title="Minggu ini belum dimulai."
          description="Kontribusi tercatat dari Jira dan standup setelah minggu berjalan."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {!kelengkapan.lengkap && kelengkapan.state ? (
            <DataState
              kind={kelengkapan.state}
              variant="inline"
              title={judulState[kelengkapan.state]}
              description={`${kelengkapan.alasan} Kontribusi di bawah bisa belum lengkap; ini bukan berarti tidak ada kontribusi.`}
              detail={[cakupan, catatan].filter(Boolean).join(". ")}
            />
          ) : null}
          {kontribusi.length > 0 ? (
            <DetailList columns={2} className="rounded-lg bg-muted p-4">
              <DetailItem
                label={
                  kelengkapan.lengkap
                    ? "Hasil yang dikerjakan tim"
                    : "Hasil yang dikerjakan tim (sementara)"
                }
              >
                <span className="tabular-nums">{formatAngka(total.hasilUnik)} hasil</span>
                <span className="block text-small text-muted-foreground">
                  Tiap hasil dihitung sekali, walau dikerjakan beberapa orang.{" "}
                  {formatAngka(selesai)} di antaranya dikonfirmasi selesai.
                </span>
              </DetailItem>
              <DetailItem label="Kontribusi di luar daftar hasil">
                <span className="tabular-nums">{formatAngka(total.kontribusiLain)}</span>
                <span className="block text-small text-muted-foreground">
                  Bantuan lintas tim dan pekerjaan di luar Jira tanpa hasil awal.
                </span>
              </DetailItem>
            </DetailList>
          ) : null}
          <div className="flex flex-col gap-3">
            {kelompok.map((data) => (
              <KartuPic
                key={data.person.id}
                data={data}
                kelengkapan={kelengkapan}
                pesan={pesan?.picId === data.person.id ? pesan : null}
                onTutupPesan={() => setPesan(null)}
                onTambahKontribusi={bukaKontribusi}
                onTambahKpi={(person) => bukaKpi(person, null)}
                onUbahKpi={bukaKpi}
              />
            ))}
          </div>
        </div>
      )}

      <DialogForm
        open={kontribusiTerbuka}
        onOpenChange={setKontribusiTerbuka}
        judul="Kerja di luar Jira"
        deskripsi={`${sasaran?.nama ?? ""}. Pekerjaan yang dikonfirmasi Ari dan tidak tercatat di Jira. Dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
        kotor={berubah(draftKontribusi, draftKontribusiAwal)}
        galat={validasiKontribusi(draftKontribusi, review.baseline)}
        simpan="Simpan kerja"
        onSimpan={simpanKontribusi}
        onCloseAutoFocus={pembuka.kembalikan}
      >
        {(tampil) => (
          <>
            <Field
              label="Pekerjaan di luar Jira"
              hint={petunjukPanjang(maksTeks.deskripsi)}
              error={tampil("deskripsi")}
            >
              {(control) => (
                <Textarea
                  {...control}
                  aria-required="true"
                  value={draftKontribusi.deskripsi}
                  onChange={(event) =>
                    setDraftKontribusi({ ...draftKontribusi, deskripsi: event.target.value })
                  }
                  placeholder="Mis. sesi desain bersama tim komersial"
                  rows={3}
                />
              )}
            </Field>
            <Field
              label="Hasil terkait (opsional)"
              hint={
                hasilPilihan.length === 0
                  ? "Belum ada baseline, jadi belum ada hasil untuk ditautkan."
                  : "Hasil yang sama dihitung sekali di total tim, berapa pun kontribusinya."
              }
              error={tampil("hasilId")}
            >
              {(control) => (
                <Select
                  value={draftKontribusi.hasilId === "" ? TANPA_HASIL : draftKontribusi.hasilId}
                  onValueChange={(nilai) =>
                    setDraftKontribusi({
                      ...draftKontribusi,
                      hasilId: nilai === TANPA_HASIL ? "" : nilai,
                    })
                  }
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TANPA_HASIL}>Tidak terkait hasil awal</SelectItem>
                    {hasilPilihan.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {namaOrang(item.picId)} · {item.hasil}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <p className="flex items-center gap-2 text-small text-muted-foreground">
              Label bukti:
              <BuktiBadge bukti="manual" />
            </p>
          </>
        )}
      </DialogForm>

      <DialogForm
        open={kpiTerbuka}
        onOpenChange={setKpiTerbuka}
        judul={kpiId ? "Ubah KPI" : "Tambah KPI"}
        deskripsi={`${sasaran?.nama ?? ""}${sasaran ? ` · ${sasaran.peran}` : ""}. Dicatat sebagai catatan manual dengan waktu ${formatTanggalJam(sekarang)}.`}
        kotor={berubah(draftKpi, awalKpi)}
        galat={validasiKpi(draftKpi)}
        simpan="Simpan KPI"
        onSimpan={simpanKpiForm}
        onCloseAutoFocus={pembuka.kembalikan}
      >
        {(tampil) => (
          <>
            <Field
              label="Nama KPI"
              hint={petunjukPanjang(maksTeks.namaKpi)}
              error={tampil("nama")}
            >
              {(control) => (
                <Input
                  {...control}
                  aria-required="true"
                  value={draftKpi.nama}
                  onChange={(event) => setDraftKpi({ ...draftKpi, nama: event.target.value })}
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
              <Field label="Target" error={tampil("target")}>
                {(control) => (
                  <Input
                    {...control}
                    inputMode="decimal"
                    aria-required="true"
                    value={draftKpi.target}
                    onChange={(event) => setDraftKpi({ ...draftKpi, target: event.target.value })}
                  />
                )}
              </Field>
              <Field
                label="Aktual (opsional)"
                hint="Kosongkan bila belum tersedia."
                error={tampil("aktual")}
              >
                {(control) => (
                  <Input
                    {...control}
                    inputMode="decimal"
                    value={draftKpi.aktual}
                    onChange={(event) => setDraftKpi({ ...draftKpi, aktual: event.target.value })}
                  />
                )}
              </Field>
              <Field label="Satuan" error={tampil("satuan")}>
                {(control) => (
                  <Input
                    {...control}
                    aria-required="true"
                    value={draftKpi.satuan}
                    onChange={(event) => setDraftKpi({ ...draftKpi, satuan: event.target.value })}
                    placeholder="%, jam, temuan"
                  />
                )}
              </Field>
              <Field label="Arah target" error={tampil("arah")}>
                {(control) => (
                  <Select
                    required
                    value={draftKpi.arah}
                    onValueChange={(arah) => setDraftKpi({ ...draftKpi, arah })}
                  >
                    <SelectTrigger {...control} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="naik">Naik, target minimum</SelectItem>
                      <SelectItem value="turun">Turun, target maksimum</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </Field>
            </div>
            <Field label="Periode" error={tampil("periode")}>
              {(control) => (
                <Input
                  {...control}
                  aria-required="true"
                  value={draftKpi.periode}
                  onChange={(event) => setDraftKpi({ ...draftKpi, periode: event.target.value })}
                />
              )}
            </Field>
            <Field
              label="Bukti"
              hint={petunjukPanjang(maksTeks.buktiTeks)}
              error={tampil("buktiTeks")}
            >
              {(control) => (
                <Textarea
                  {...control}
                  aria-required="true"
                  value={draftKpi.buktiTeks}
                  onChange={(event) =>
                    setDraftKpi({ ...draftKpi, buktiTeks: event.target.value })
                  }
                  placeholder="Dari mana angka ini berasal?"
                  rows={2}
                />
              )}
            </Field>
            <p className="flex items-center gap-2 text-small text-muted-foreground">
              Label bukti:
              <BuktiBadge bukti="manual" />
            </p>
          </>
        )}
      </DialogForm>
    </SectionCard>
  )
}
