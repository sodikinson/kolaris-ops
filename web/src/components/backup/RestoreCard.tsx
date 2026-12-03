import * as React from "react"
import { flushSync } from "react-dom"
import { ArchiveRestore, LoaderCircle, ShieldCheck } from "lucide-react"
import {
  DetailItem,
  DetailList,
  Field,
  Notice,
  SectionCard,
  Stepper,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { send, type GalatApi } from "@/lib/api"
import {
  langkahRestore,
  usulanDirektoriPulih,
  type BackupRun,
  type HasilAktifkan,
  type HasilRestore,
  type InfoMeta,
  type ValidasiRestore,
} from "@/lib/backup"
import { formatAngka, formatTanggalJam } from "@/lib/format"
import { cn } from "@/lib/utils"
import { WorkspaceBerikutnya } from "@/components/data/WorkspaceBerikutnya"

type Langkah = "validasi" | "pulihkan" | "aktifkan"

const judulGagal: Record<Langkah, string> = {
  validasi: "Paket belum dapat divalidasi",
  pulihkan: "Restore tidak berjalan",
  aktifkan: "Workspace belum diaktifkan",
}

const gabung = (galat: string, field: string) => (field === galat ? galat : `${galat} ${field}`)

const kutip = (teks: string) => `'${teks.replaceAll("'", "'\\''")}'`

function Tombol({
  memuat,
  terkunci,
  ikon,
  teks,
  teksSibuk,
  className,
  ...props
}: {
  memuat?: boolean
  terkunci: boolean
  ikon: React.ReactNode
  teks: string
  teksSibuk?: string
} & React.ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      aria-disabled={terkunci || undefined}
      className={cn(terkunci && "cursor-progress", className)}
    >
      {memuat ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : ikon}
      {memuat ? teksSibuk : teks}
    </Button>
  )
}

export function RestoreCard({
  runs,
  meta,
  onAktif,
}: {
  runs: BackupRun[]
  meta: InfoMeta
  onAktif: () => void
}) {
  const paketTersedia = runs.flatMap((run) =>
    run.status === "terverifikasi" && run.paket ? [run.paket] : [],
  )
  const [paket, setPaket] = React.useState(paketTersedia[0] ?? "")
  const [direktori, setDirektori] = React.useState(() =>
    usulanDirektoriPulih(meta.workspace, meta.hariIni),
  )
  const [validasi, setValidasi] = React.useState<ValidasiRestore | null>(null)
  const [paketDitolak, setPaketDitolak] = React.useState(false)
  const [hasil, setHasil] = React.useState<HasilRestore | null>(null)
  const [aktif, setAktif] = React.useState<HasilAktifkan | null>(null)
  const [sibuk, setSibuk] = React.useState<Langkah | null>(null)
  const [galat, setGalat] = React.useState<{ langkah: Langkah; isi: string } | null>(null)
  const [galatPaket, setGalatPaket] = React.useState<string | null>(null)
  const [galatDirektori, setGalatDirektori] = React.useState<string | null>(null)
  const [konfirmasi, setKonfirmasi] = React.useState(false)
  const sibukRef = React.useRef(false)
  const paketRef = React.useRef<HTMLInputElement>(null)
  const direktoriRef = React.useRef<HTMLInputElement>(null)
  const validRef = React.useRef<HTMLDivElement>(null)
  const hasilRef = React.useRef<HTMLDivElement>(null)
  const restartRef = React.useRef<HTMLDivElement>(null)
  const aktifkanRef = React.useRef<HTMLButtonElement>(null)
  const fokusRestartRef = React.useRef(false)
  const daftarId = React.useId()

  const { status, boleh } = langkahRestore({ validasi, paketDitolak, hasil, aktif })
  const menunggu = aktif?.workspace ?? meta.workspaceBerikutnya
  const terkunci = sibuk !== null

  React.useEffect(() => {
    if (validasi?.valid) validRef.current?.focus()
  }, [validasi])
  React.useEffect(() => {
    if (hasil) hasilRef.current?.focus()
  }, [hasil])

  const tandai = (field: "paket" | "direktori", pesan: string) => {
    const input = field === "paket" ? paketRef : direktoriRef
    flushSync(() => (field === "paket" ? setGalatPaket(pesan) : setGalatDirektori(pesan)))
    input.current?.focus()
  }

  const jalankan = async (langkah: Langkah, kerja: () => Promise<void>) => {
    sibukRef.current = true
    setSibuk(langkah)
    setGalat(null)
    try {
      await kerja()
    } catch (e) {
      const { galat: pesan, fields } = e as GalatApi
      if (langkah === "pulihkan" && fields.paket) {
        setValidasi(null)
        setPaketDitolak(true)
        setGalat({ langkah, isi: pesan })
        tandai("paket", fields.paket)
      } else if (fields.direktoriBaru) {
        tandai("direktori", gabung(pesan, fields.direktoriBaru))
      } else {
        setGalat({ langkah, isi: pesan })
      }
    } finally {
      sibukRef.current = false
      setSibuk(null)
    }
  }

  const cekPaket = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (sibukRef.current) return
    if (paket.trim() === "") {
      tandai("paket", "Isi path folder paket backup.")
      return
    }
    setValidasi(null)
    setPaketDitolak(false)
    setHasil(null)
    setAktif(null)
    setGalatPaket(null)
    setGalatDirektori(null)
    void jalankan("validasi", async () => {
      setValidasi(await send<ValidasiRestore>("POST", "/api/restore/validasi", { paket: paket.trim() }))
    })
  }

  const pulihkan = () => {
    if (sibukRef.current || !boleh.pulihkan) return
    setGalatDirektori(null)
    if (direktori.trim() === "") {
      tandai("direktori", "Isi path direktori baru.")
      return
    }
    void jalankan("pulihkan", async () => {
      setHasil(
        await send<HasilRestore>("POST", "/api/restore", {
          paket: paket.trim(),
          direktoriBaru: direktori.trim(),
        }),
      )
    })
  }

  const aktifkan = async () => {
    if (sibukRef.current || !hasil || !boleh.aktifkan) return
    await jalankan("aktifkan", async () => {
      setAktif(
        await send<HasilAktifkan>("POST", "/api/restore/aktifkan", { direktori: hasil.direktori }),
      )
      fokusRestartRef.current = true
      onAktif()
    })
    setKonfirmasi(false)
  }

  const gagal = (langkah: Langkah) =>
    galat?.langkah === langkah ? (
      <Notice tone="danger" title={judulGagal[langkah]}>
        {galat.isi}
      </Notice>
    ) : null

  return (
    <SectionCard
      index={3}
      title="Restore ke direktori baru"
      description="Paket divalidasi dulu, lalu ditulis ke direktori baru. Workspace aktif tidak disentuh."
      divider
    >
      <div
        className="flex flex-col gap-5"
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault()
        }}
      >
        {menunggu ? (
          <WorkspaceBerikutnya ref={restartRef} tabIndex={-1} workspace={menunggu} />
        ) : null}

        <Stepper
          ariaLabel="Langkah restore"
          items={[
            { id: "validasi", label: "Validasi paket", status: status[0] },
            { id: "pulihkan", label: "Pulihkan ke direktori baru", status: status[1] },
            {
              id: "aktifkan",
              label: "Aktifkan workspace",
              status: status[2],
              caption: aktif ? "Berlaku saat start berikutnya" : undefined,
            },
          ]}
        />

        <form noValidate onSubmit={cekPaket} className="flex flex-col gap-3">
          <Field
            label="Folder paket backup"
            hint="Folder paket (kolaris-ops-…) di drive eksternal, bukan folder tujuan di atasnya."
            error={galatPaket ?? undefined}
          >
            {(control) => (
              <Input
                {...control}
                ref={paketRef}
                value={paket}
                readOnly={terkunci}
                onChange={(event) => {
                  setPaket(event.target.value)
                  setValidasi(null)
                  setPaketDitolak(false)
                  setGalatPaket(null)
                  setGalat((lama) => (lama?.langkah === "aktifkan" ? lama : null))
                }}
                list={daftarId}
                autoComplete="off"
                spellCheck={false}
                placeholder="/Volumes/Cadangan/kolaris-ops/kolaris-ops-20261203T020100Z"
                className="font-mono"
              />
            )}
          </Field>
          <datalist id={daftarId}>
            {paketTersedia.map((path) => (
              <option key={path} value={path} />
            ))}
          </datalist>
          <div>
            <Tombol
              type="submit"
              variant={validasi?.valid ? "outline" : "default"}
              memuat={sibuk === "validasi"}
              terkunci={terkunci}
              ikon={<ShieldCheck aria-hidden="true" />}
              teks="Validasi paket"
              teksSibuk="Memvalidasi…"
            />
          </div>
        </form>

        {validasi?.valid ? (
          <Notice ref={validRef} tabIndex={-1} tone="success" title="Paket valid">
            Versi, kelengkapan, dan checksum setiap berkas cocok dengan manifest. Skema{" "}
            {validasi.skemaVersi}
            {validasi.dibuatPada ? `, dibuat ${formatTanggalJam(validasi.dibuatPada)}` : ""}.
          </Notice>
        ) : null}
        {validasi && !validasi.valid ? (
          <Notice tone="danger" title="Paket ditolak, belum ada yang disalin">
            <ul className="list-disc pl-5">
              {validasi.masalah.map((masalah) => (
                <li key={masalah}>{masalah}</li>
              ))}
            </ul>
          </Notice>
        ) : null}
        {gagal("validasi")}

        {boleh.pulihkan ? (
          <div className="flex flex-col gap-3 border-t pt-5">
            <Field
              label="Direktori baru"
              hint="Harus belum ada atau kosong, di luar workspace aktif, dan folder induknya sudah ada."
              error={galatDirektori ?? undefined}
            >
              {(control) => (
                <Input
                  {...control}
                  ref={direktoriRef}
                  value={direktori}
                  readOnly={terkunci}
                  onChange={(event) => {
                    setDirektori(event.target.value)
                    setGalatDirektori(null)
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono"
                />
              )}
            </Field>
            <div>
              <Tombol
                type="button"
                onClick={pulihkan}
                memuat={sibuk === "pulihkan"}
                terkunci={terkunci}
                ikon={<ArchiveRestore aria-hidden="true" />}
                teks="Pulihkan ke direktori baru"
                teksSibuk="Memulihkan…"
              />
            </div>
          </div>
        ) : null}
        {gagal("pulihkan")}

        {hasil ? (
          <div className="flex flex-col gap-4 border-t pt-5">
            <Notice
              ref={hasilRef}
              tabIndex={-1}
              tone="success"
              title="Restore selesai dan diverifikasi"
            >
              Database hasil restore lulus pemeriksaan integritas.
              {aktif ? null : (
                <>
                  {" "}
                  Direktori ini juga bisa dibuka langsung dengan{" "}
                  <code className="font-mono break-all">
                    ./mulai.sh --workspace {kutip(hasil.direktori)}
                  </code>
                  .
                </>
              )}
            </Notice>
            <DetailList columns={2}>
              <DetailItem label="Direktori hasil restore" className="col-span-2">
                <span className="font-mono text-small break-all">{hasil.direktori}</span>
              </DetailItem>
              <DetailItem label="Action dipulihkan">
                <span className="tabular-nums">{formatAngka(hasil.verifikasi.actions)}</span>
              </DetailItem>
              <DetailItem label="Integritas database">{hasil.verifikasi.integritas}</DetailItem>
            </DetailList>
            {aktif ? null : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Tombol
                  ref={aktifkanRef}
                  type="button"
                  onClick={() => {
                    if (!sibukRef.current) setKonfirmasi(true)
                  }}
                  terkunci={terkunci}
                  ikon={<ArchiveRestore aria-hidden="true" />}
                  teks="Aktifkan workspace ini"
                />
                <p className="max-w-prose text-small text-muted-foreground">
                  Memilih direktori ini sebagai workspace pada start berikutnya. Workspace
                  yang sedang berjalan tidak diubah dan tidak dihapus.
                </p>
              </div>
            )}
            {gagal("aktifkan")}
            <Dialog
              open={konfirmasi}
              onOpenChange={(buka) => {
                if (!sibukRef.current) setKonfirmasi(buka)
              }}
            >
              <DialogContent
                onCloseAutoFocus={(event) => {
                  event.preventDefault()
                  ;(fokusRestartRef.current ? restartRef : aktifkanRef).current?.focus()
                  fokusRestartRef.current = false
                }}
              >
                <DialogHeader className="pr-6">
                  <DialogTitle>Aktifkan workspace hasil restore?</DialogTitle>
                  <DialogDescription className="wrap-break-word">
                    <span className="font-mono text-foreground">{hasil.direktori}</span> dipakai
                    sebagai workspace pada start berikutnya, yaitu setelah server dihentikan lalu
                    dijalankan lagi tanpa <code className="font-mono">--workspace</code> atau{" "}
                    <code className="font-mono">KOLARIS_WORKSPACE</code>. Workspace yang sedang
                    berjalan tidak diubah dan tidak dihapus.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    autoFocus
                    aria-disabled={terkunci || undefined}
                    onClick={() => {
                      if (!sibukRef.current) setKonfirmasi(false)
                    }}
                  >
                    Batal
                  </Button>
                  <Tombol
                    type="button"
                    onClick={() => void aktifkan()}
                    memuat={sibuk === "aktifkan"}
                    terkunci={terkunci}
                    ikon={<ArchiveRestore aria-hidden="true" />}
                    teks="Aktifkan workspace"
                    teksSibuk="Mengaktifkan…"
                  />
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {sibuk ? "Permintaan restore berjalan." : ""}
        </p>
      </div>
    </SectionCard>
  )
}
