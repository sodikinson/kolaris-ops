import * as React from "react"
import { ArchiveRestore, ArrowLeft, ArrowRight, CircleAlert } from "lucide-react"
import {
  DetailItem,
  DetailList,
  Field,
  Notice,
  RadioCard,
  SectionCard,
  Stepper,
  ToneBadge,
  type NoticeTone,
  type StepStatus,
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
import { Input } from "@/components/ui/input"
import { tujuanBackup, type KandidatRestore } from "@/fixtures/backup"
import { formatAngka, formatJam } from "@/lib/format"
import {
  VERSI_SKEMA_APLIKASI,
  alasanPaketTakTerbaca,
  awalRestore,
  beralih,
  formatUkuranMb,
  lanjutKeBeralih,
  lanjutKeDirektori,
  mulaiRestoreBaru,
  pilihPaket,
  pulihkan,
  terpakaiDariTujuan,
  ulangiRestore,
  urutanRestore,
  usulanDirektori,
  validasiDirektori,
  validasiRestore,
  verifikasiLulus,
  type KeadaanRestore,
  type KodeMasalah,
} from "@/lib/backup"
import { BarisPemeriksaan, DaftarPemeriksaan } from "./bagian"
import { ringkasChecksum } from "./meta"

const langkahUi = [
  { id: "pilih", label: "Pilih paket" },
  { id: "validasi", label: "Validasi" },
  { id: "direktori", label: "Direktori baru" },
  { id: "verifikasi", label: "Verifikasi" },
  { id: "beralih", label: "Beralih workspace" },
] as const

function statusLangkah(i: number, keadaan: KeadaanRestore): StepStatus {
  const sekarang = urutanRestore.indexOf(keadaan.langkah)
  if (i < sekarang) return "selesai"
  if (i > sekarang) return "berikutnya"
  return keadaan.langkah === "validasi" && keadaan.masalah.length > 0
    ? "ditolak"
    : "sekarang"
}

function Langkah({ keadaan }: { keadaan: KeadaanRestore }) {
  return (
    <Stepper
      ariaLabel="Langkah restore"
      items={langkahUi.map((langkah, i) => ({
        id: langkah.id,
        label: langkah.label,
        status: statusLangkah(i, keadaan),
      }))}
    />
  )
}

const kelompokValidasi: readonly {
  label: string
  kode: readonly KodeMasalah[]
}[] = [
  { label: "Versi paket", kode: ["versi-paket"] },
  { label: "Versi skema", kode: ["versi-skema"] },
  { label: "Checksum berkas", kode: ["checksum"] },
  { label: "Kelengkapan berkas dan manifest", kode: ["berkas-hilang", "manifest", "path"] },
]

function rincianLulus(label: string, kandidat: KandidatRestore): string {
  const { manifest } = kandidat.paket
  const jumlah = formatAngka(manifest.berkas.length)
  switch (label) {
    case "Versi paket":
      return `Paket versi ${manifest.versiPaket} dapat dibaca aplikasi ini.`
    case "Versi skema":
      return `Skema ${manifest.versiSkema} didukung (aplikasi memakai skema ${VERSI_SKEMA_APLIKASI}).`
    case "Checksum berkas":
      return `${jumlah} berkas cocok dengan checksum di manifest.`
    default:
      return `Semua ${jumlah} berkas yang dirujuk manifest ada di paket.`
  }
}

interface Catatan {
  tone: NoticeTone
  title: string
  isi: string
}

const sumberKandidat = (kandidat: KandidatRestore) =>
  tujuanBackup.find((item) => item.id === kandidat.tujuanId)!

function OpsiKandidat({
  item,
  terpilih,
  galat,
  onPilih,
}: {
  item: KandidatRestore
  terpilih: boolean
  galat: boolean
  onPilih: () => void
}) {
  const takTerbaca = alasanPaketTakTerbaca(sumberKandidat(item))

  return (
    <RadioCard
      name="paket-restore"
      value={item.id}
      checked={terpilih}
      disabled={takTerbaca !== null}
      aria-invalid={galat ? true : undefined}
      onChange={onPilih}
    >
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="w-fit rounded-sm text-body font-semibold text-foreground">
          {item.judul}
        </span>
        <span className="text-small text-muted-foreground">{formatJam(item.dibuatPada)}</span>
      </span>
      <span className="text-small text-muted-foreground">
        {item.sumber} · {formatUkuranMb(item.ukuranMb)} · skema {item.paket.manifest.versiSkema}
      </span>
      <span className="font-mono text-caption text-muted-foreground">
        {ringkasChecksum(item.checksum)}
      </span>
      {item.jalanId === null ? (
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
          <ToneBadge tone="info" dot>
            Tidak ada di riwayat backup
          </ToneBadge>
          Paket dari instalasi atau versi lain; divalidasi dulu sebelum bisa dipulihkan.
        </span>
      ) : null}
      {takTerbaca ? (
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
          <ToneBadge tone="warning" dot>
            Drive tidak tersambung
          </ToneBadge>
          {takTerbaca}
        </span>
      ) : null}
    </RadioCard>
  )
}

export interface RestoreCardProps {
  kandidat: readonly KandidatRestore[]
  workspaceAktif: string
  onBeralih: (path: string) => void
}

export function RestoreCard({ kandidat: daftarKandidat, workspaceAktif, onBeralih }: RestoreCardProps) {
  const [k, setK] = React.useState(() =>
    awalRestore(workspaceAktif, terpakaiDariTujuan(tujuanBackup)),
  )
  const [galatPilih, setGalatPilih] = React.useState<string | null>(null)
  const [direktori, setDirektori] = React.useState("")
  const [galatDirektori, setGalatDirektori] = React.useState<string | null>(null)
  const [catatan, setCatatan] = React.useState<Catatan | null>(null)
  const [dialogTerbuka, setDialogTerbuka] = React.useState(false)
  const [peralihan, setPeralihan] = React.useState<{ dari: string; ke: string } | null>(null)

  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const daftarPaketRef = React.useRef<HTMLFieldSetElement>(null)
  const direktoriRef = React.useRef<HTMLInputElement>(null)
  const pembukaRef = React.useRef<HTMLElement | null>(null)
  const langkahSebelumnya = React.useRef(k.langkah)
  const galatPilihId = React.useId()

  const kandidat = daftarKandidat.find((item) => item.id === k.paketId)
  const ditolak = k.langkah === "validasi" && k.masalah.length > 0

  React.useEffect(() => {
    if (langkahSebelumnya.current === k.langkah) return
    langkahSebelumnya.current = k.langkah
    judulRef.current?.focus()
  }, [k.langkah])

  const validasi = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (!kandidat) {
      setGalatPilih("Pilih satu paket backup untuk divalidasi.")
      daftarPaketRef.current?.querySelector("input")?.focus()
      return
    }
    setGalatPilih(null)
    setCatatan(null)
    setK(validasiRestore(k, kandidat.paket))
  }

  const keDirektori = () => {
    if (!kandidat) return
    setDirektori(usulanDirektori(k.workspaceAktif, kandidat.dibuatPada, k.terpakai))
    setGalatDirektori(null)
    setK(lanjutKeDirektori(k))
  }

  const pulihkanKeDirektori = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (!kandidat?.ringkasan) return
    const galat = validasiDirektori(direktori, k.workspaceAktif, k.terpakai)
    setGalatDirektori(galat)
    if (galat) {
      direktoriRef.current?.focus()
      return
    }
    setK(pulihkan(k, direktori, kandidat.ringkasan))
  }

  const mulaiLagi = (catatanBaru: Catatan | null) => {
    setCatatan(catatanBaru)
    setGalatPilih(null)
    setK(ulangiRestore(k))
  }

  const konfirmasiBeralih = () => {
    const berikutnya = beralih(k)
    setK(berikutnya)
    setDialogTerbuka(false)
    onBeralih(berikutnya.workspaceAktif)
  }

  const verifikasiOk = verifikasiLulus(k)

  return (
    <SectionCard
      index={4}
      title="Restore ke workspace baru"
      description="Paket divalidasi, dipulihkan ke direktori baru, lalu diperiksa. Workspace aktif tidak disentuh sampai Anda sendiri memilih beralih."
      divider
    >
      <div className="flex flex-col gap-5">
        <Langkah keadaan={k} />

        <div className="flex flex-col gap-4">
          {k.langkah === "pilih" ? (
            <>
              <div className="flex flex-col gap-0.5">
                <h3
                  ref={judulRef}
                  tabIndex={-1}
                  className="w-fit rounded-sm text-body font-semibold text-foreground"
                >
                  Pilih paket backup
                </h3>
                <p className="text-small text-muted-foreground">
                  Paket yang ditemukan di folder tujuan backup. Paket di drive yang
                  tidak tersambung belum bisa dibaca. Validasi berjalan sebelum apa
                  pun dipulihkan.
                </p>
              </div>
              {catatan ? (
                <Notice
                  tone={catatan.tone}
                  title={catatan.title}
                  onDismiss={() => {
                    setCatatan(null)
                    judulRef.current?.focus()
                  }}
                >
                  {catatan.isi}
                </Notice>
              ) : null}
              <form noValidate onSubmit={validasi} className="flex flex-col gap-4">
                <fieldset
                  ref={daftarPaketRef}
                  aria-describedby={galatPilih ? galatPilihId : undefined}
                  className="flex min-w-0 flex-col gap-2"
                >
                  <legend className="sr-only">Paket backup yang ditemukan</legend>
                  {daftarKandidat.map((item) => (
                    <OpsiKandidat
                      key={item.id}
                      item={item}
                      terpilih={k.paketId === item.id}
                      galat={galatPilih !== null}
                      onPilih={() => {
                        setGalatPilih(null)
                        setK(pilihPaket(k, item.id, sumberKandidat(item)))
                      }}
                    />
                  ))}
                  {galatPilih ? (
                    <p
                      id={galatPilihId}
                      className="flex items-center gap-1.5 text-small text-destructive"
                    >
                      <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
                      {galatPilih}
                    </p>
                  ) : null}
                </fieldset>
                <div>
                  <Button type="submit">
                    <ArchiveRestore aria-hidden="true" />
                    Validasi paket
                  </Button>
                </div>
              </form>
            </>
          ) : null}

          {k.langkah === "validasi" && kandidat ? (
            <>
              <div className="flex flex-col gap-0.5">
                <h3
                  ref={judulRef}
                  tabIndex={-1}
                  className="w-fit rounded-sm text-body font-semibold text-foreground"
                >
                  Hasil validasi paket
                </h3>
                <p className="text-small text-muted-foreground">
                  {kandidat.judul} · {kandidat.sumber}
                </p>
              </div>
              <DaftarPemeriksaan label="Hasil validasi">
                {kelompokValidasi.map((kelompok) => {
                  const masalah = k.masalah.filter((item) =>
                    kelompok.kode.includes(item.kode),
                  )
                  const dilewati =
                    kelompok.label !== "Versi paket" &&
                    k.masalah.some((item) => item.kode === "versi-paket")
                  return (
                    <BarisPemeriksaan
                      key={kelompok.label}
                      label={kelompok.label}
                      hasil={dilewati ? "dilewati" : masalah.length > 0 ? "gagal" : "lulus"}
                    >
                      {dilewati ? (
                        "Manifest tidak bisa dibaca, jadi pemeriksaan ini dilewati."
                      ) : masalah.length > 0 ? (
                        <ul className="flex flex-col gap-1 text-foreground">
                          {masalah.map((item, index) => (
                            <li key={`${item.kode}-${item.path ?? index}`}>{item.pesan}</li>
                          ))}
                        </ul>
                      ) : (
                        rincianLulus(kelompok.label, kandidat)
                      )}
                    </BarisPemeriksaan>
                  )
                })}
              </DaftarPemeriksaan>
              {ditolak ? (
                <Notice tone="danger" title="Paket ditolak: tidak lolos validasi">
                  Tidak ada yang dipulihkan. Workspace aktif tetap dipakai dan tidak
                  diubah. Pilih paket lain untuk melanjutkan.
                </Notice>
              ) : (
                <Notice tone="success" title="Paket lolos validasi">
                  Versi, checksum, dan kelengkapan berkas sudah diperiksa. Belum ada
                  yang dipulihkan.
                </Notice>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {ditolak ? (
                  <Button type="button" onClick={() => mulaiLagi(null)}>
                    <ArrowLeft aria-hidden="true" />
                    Pilih paket lain
                  </Button>
                ) : (
                  <>
                    <Button type="button" variant="outline" onClick={() => mulaiLagi(null)}>
                      <ArrowLeft aria-hidden="true" />
                      Pilih paket lain
                    </Button>
                    <Button type="button" onClick={keDirektori}>
                      Lanjut: pilih direktori baru
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
            </>
          ) : null}

          {k.langkah === "direktori" && kandidat ? (
            <>
              <div className="flex flex-col gap-0.5">
                <h3
                  ref={judulRef}
                  tabIndex={-1}
                  className="w-fit rounded-sm text-body font-semibold text-foreground"
                >
                  Pulihkan ke direktori baru
                </h3>
                <p className="text-small text-muted-foreground">
                  {kandidat.judul} akan dipulihkan sebagai workspace terpisah.
                </p>
              </div>
              <form
                noValidate
                onSubmit={pulihkanKeDirektori}
                className="flex flex-col gap-4"
              >
                <Field
                  label="Direktori tujuan"
                  hint={`Path absolut yang belum dipakai dan di luar workspace aktif (${k.workspaceAktif}), folder tujuan backup, dan hasil pemulihan sebelumnya. Pemulihan hanya menulis ke direktori ini.`}
                  error={galatDirektori ?? undefined}
                >
                  {(control) => (
                    <Input
                      {...control}
                      ref={direktoriRef}
                      value={direktori}
                      autoComplete="off"
                      spellCheck={false}
                      className="font-mono"
                      onChange={(event) => {
                        setDirektori(event.target.value)
                        setGalatDirektori(null)
                      }}
                      onBlur={() =>
                        setGalatDirektori(
                          validasiDirektori(direktori, k.workspaceAktif, k.terpakai),
                        )
                      }
                    />
                  )}
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" onClick={() => mulaiLagi(null)}>
                    <ArrowLeft aria-hidden="true" />
                    Pilih paket lain
                  </Button>
                  <Button type="submit">
                    <ArchiveRestore aria-hidden="true" />
                    Pulihkan ke direktori ini
                  </Button>
                </div>
              </form>
            </>
          ) : null}

          {k.langkah === "verifikasi" && k.direktoriBaru ? (
            <>
              <div className="flex flex-col gap-0.5">
                <h3
                  ref={judulRef}
                  tabIndex={-1}
                  className="w-fit rounded-sm text-body font-semibold text-foreground"
                >
                  Verifikasi hasil pemulihan
                </h3>
                <p className="text-small text-muted-foreground">
                  Dipulihkan ke{" "}
                  <span className="font-mono break-all text-foreground">
                    {k.direktoriBaru}
                  </span>
                  . Workspace aktif belum berubah.
                </p>
              </div>
              <DaftarPemeriksaan label="Hasil verifikasi pemulihan">
                {k.cek.map((cek) => (
                  <BarisPemeriksaan
                    key={cek.id}
                    label={cek.label}
                    hasil={cek.lulus ? "lulus" : "gagal"}
                  >
                    {cek.rincian}
                  </BarisPemeriksaan>
                ))}
              </DaftarPemeriksaan>
              {verifikasiOk ? (
                <Notice tone="success" title="Pemulihan terverifikasi">
                  Keempat pemeriksaan lulus. Anda boleh beralih ke workspace ini, atau
                  tetap di workspace aktif.
                </Notice>
              ) : (
                <Notice tone="danger" title="Verifikasi gagal: jangan beralih">
                  Ada pemeriksaan yang tidak lulus. Workspace aktif tetap dipakai.
                </Notice>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    mulaiLagi({
                      tone: "info",
                      title: "Workspace aktif tidak diubah",
                      isi: `Hasil pemulihan tetap ada di ${k.direktoriBaru}. ${k.workspaceAktif} masih dipakai.`,
                    })
                  }
                >
                  Tetap di workspace aktif
                </Button>
                {verifikasiOk ? (
                  <Button type="button" onClick={() => setK(lanjutKeBeralih(k))}>
                    Lanjut: pilih peralihan
                    <ArrowRight aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}

          {k.langkah === "beralih" && k.direktoriBaru ? (
            <>
              <div className="flex flex-col gap-0.5">
                <h3
                  ref={judulRef}
                  tabIndex={-1}
                  className="w-fit rounded-sm text-body font-semibold text-foreground"
                >
                  Beralih workspace
                </h3>
                <p className="text-small text-muted-foreground">
                  Pemulihan lulus verifikasi. Beralih atau tidak adalah pilihan Anda.
                </p>
              </div>
              <DetailList columns={1}>
                <DetailItem label="Workspace aktif sekarang">
                  <span className="font-mono text-small break-all">{k.workspaceAktif}</span>
                </DetailItem>
                <DetailItem label="Workspace hasil pemulihan">
                  <span className="font-mono text-small break-all">{k.direktoriBaru}</span>
                </DetailItem>
              </DetailList>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    mulaiLagi({
                      tone: "info",
                      title: "Workspace aktif tidak diubah",
                      isi: `Hasil pemulihan tetap ada di ${k.direktoriBaru}. ${k.workspaceAktif} masih dipakai.`,
                    })
                  }
                >
                  Tetap di workspace aktif
                </Button>
                <Button
                  type="button"
                  onClick={(event) => {
                    pembukaRef.current = event.currentTarget
                    setPeralihan({ dari: k.workspaceAktif, ke: k.direktoriBaru! })
                    setDialogTerbuka(true)
                  }}
                >
                  Beralih ke workspace ini…
                </Button>
              </div>
            </>
          ) : null}

          {k.langkah === "selesai" ? (
            <>
              <h3
                ref={judulRef}
                tabIndex={-1}
                className="w-fit rounded-sm text-body font-semibold text-foreground"
              >
                Workspace aktif sudah beralih
              </h3>
              <Notice
                tone="success"
                title="Sekarang memakai workspace hasil pemulihan"
                action={
                  <Button asChild variant="outline" size="sm">
                    <a href="/pengaturan/integrasi">Buka Integrasi</a>
                  </Button>
                }
              >
                Workspace aktif: <span className="font-mono break-all">{k.workspaceAktif}</span>.
                Workspace sebelumnya tidak dihapus. Jika ini laptop baru, hubungkan
                kembali Jira dan Pumble karena kredensial ada di Keychain tiap perangkat.
              </Notice>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCatatan(null)
                    setK(mulaiRestoreBaru(k))
                  }}
                >
                  <ArchiveRestore aria-hidden="true" />
                  Pulihkan paket lain
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <Dialog open={dialogTerbuka} onOpenChange={setDialogTerbuka}>
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const pembuka = pembukaRef.current
            if (pembuka?.isConnected) pembuka.focus()
            else judulRef.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Beralih ke workspace hasil pemulihan?</DialogTitle>
            <DialogDescription>
              kolaris-ops akan memakai direktori hasil pemulihan sebagai workspace
              aktif. Workspace sebelumnya tidak dihapus dan bisa dipakai lagi.
            </DialogDescription>
          </DialogHeader>
          <DetailList columns={1}>
            <DetailItem label="Dari">
              <span className="font-mono text-small break-all">{peralihan?.dari}</span>
            </DetailItem>
            <DetailItem label="Ke">
              <span className="font-mono text-small break-all">{peralihan?.ke}</span>
            </DetailItem>
          </DetailList>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Batal</Button>
            </DialogClose>
            <Button onClick={konfirmasiBeralih}>Beralih workspace</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}
