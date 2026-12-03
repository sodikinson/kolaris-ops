import * as React from "react"
import { KeyRound, LoaderCircle, PlugZap, Trash2 } from "lucide-react"
import { Field, Notice, ToneBadge } from "@/components/data"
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
import { SEKARANG } from "@/fixtures/clock"
import { emailJira, situsJira } from "@/fixtures/integrations"
import { formatTanggalJam } from "@/lib/format"
import {
  hapusToken,
  kredensialSetelahKontak,
  namaSumber,
  simpanToken,
  ujiKoneksi,
  validasiEmail,
  validasiFormKredensial,
  validasiSitusJira,
  validasiToken,
  type GalatFormKredensial,
  type Kredensial,
  type StatusKredensial,
  type SumberId,
} from "@/lib/integrasi"
import type { Tone } from "@/lib/status"
import { Kepala, jagaFokusField } from "./bersama"
import type { Catatan } from "./state"

const DURASI_UJI_MS = 800

const ariaNonaktif =
  "aria-disabled:pointer-events-none aria-disabled:opacity-50"

const statusMeta: Record<StatusKredensial, { label: string; tone: Tone }> = {
  "belum-disimpan": { label: "Belum disimpan", tone: "neutral" },
  tersimpan: { label: "Tersimpan di Keychain", tone: "success" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "danger" },
}

const labelToken: Record<SumberId, string> = {
  jira: "API token Jira",
  pumble: "Token API Pumble",
}

export default function KredensialPanel({
  sumber,
  kredensial,
  versiMinimal,
  tokenRef,
  terkunci,
  online,
  onKredensial,
}: {
  sumber: SumberId
  kredensial: Kredensial
  versiMinimal: number
  tokenRef: React.RefObject<HTMLInputElement | null>
  terkunci: boolean
  online: boolean
  onKredensial: (kredensial: Kredensial) => void
}) {
  const nama = namaSumber[sumber]
  const [situs, setSitus] = React.useState(situsJira)
  const [email, setEmail] = React.useState(emailJira)
  const [token, setToken] = React.useState("")
  const [galat, setGalat] = React.useState<GalatFormKredensial>({})
  const [menguji, setMenguji] = React.useState(false)
  const [catatan, setCatatan] = React.useState<Catatan | null>(null)
  const [konfirmasiHapus, setKonfirmasiHapus] = React.useState(false)
  const hapusRef = React.useRef<HTMLButtonElement>(null)
  const situsRef = React.useRef<HTMLInputElement>(null)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const simpanRef = React.useRef<HTMLButtonElement>(null)
  const ujiRef = React.useRef<HTMLButtonElement>(null)
  const pemicuRef = React.useRef<HTMLElement | null>(null)
  const timerRef = React.useRef<number | undefined>(undefined)

  React.useEffect(() => () => window.clearTimeout(timerRef.current), [])
  React.useEffect(() => {
    if (terkunci) setCatatan(null)
  }, [terkunci])

  const meta = statusMeta[kredensial.status]
  const dikunci = terkunci || menguji
  const alasan = terkunci
    ? `Sync ${nama} sedang berjalan; pengaturan kredensial dikunci sampai selesai.`
    : menguji
      ? "Uji koneksi sedang berjalan; pengaturan kredensial dikunci sampai selesai."
      : !online
        ? "Offline: uji koneksi butuh internet. Menyimpan token ke Keychain tetap bisa."
        : null

  const setGalatField = (kunci: keyof GalatFormKredensial, pesan: string | null) =>
    setGalat((sebelumnya) => {
      const { [kunci]: _lama, ...sisa } = sebelumnya
      return pesan ? { ...sisa, [kunci]: pesan } : sisa
    })

  const galatToken = (nilai: string) => {
    const g = validasiToken(sumber, nilai)
    return g ? `${g.ringkas} ${g.langkah}` : null
  }

  const simpan = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (dikunci) return
    const hasil = validasiFormKredensial(sumber, { situs, email, token })
    setGalat(hasil)
    if (hasil.situs) return void situsRef.current?.focus()
    if (hasil.email) return void emailRef.current?.focus()
    if (hasil.token) return void tokenRef.current?.focus()

    const disimpan = simpanToken(sumber, kredensial, token, SEKARANG)
    if ("galat" in disimpan) return
    pemicuRef.current = simpanRef.current
    onKredensial(disimpan.kredensial)
    setToken("")
    setCatatan({
      tone: "success",
      judul: `Token ${nama} disimpan ke Keychain`,
      rincian:
        "Token tidak ditampilkan kembali. Pilih Uji koneksi atau Sync sekarang untuk memakainya.",
    })
  }

  const hapus = () => {
    pemicuRef.current = tokenRef.current
    setKonfirmasiHapus(false)
    onKredensial(hapusToken(kredensial))
    setToken("")
    setGalat({})
    setCatatan({
      tone: "info",
      judul: `Token ${nama} dihapus dari Keychain`,
      rincian: `Sync ${nama} tidak bisa berjalan sampai token baru disimpan. Data yang sudah ditarik tetap ada. Token di akun ${nama} tidak dicabut; cabut dari sana bila perlu.`,
    })
  }

  const uji = () => {
    if (dikunci || !online) return
    pemicuRef.current = ujiRef.current
    setCatatan(null)
    setMenguji(true)
    timerRef.current = window.setTimeout(() => {
      const hasil = ujiKoneksi(sumber, {
        tokenInput: token,
        kredensial,
        versiMinimal,
        situs,
        email,
      })
      setMenguji(false)
      if (hasil.ok) {
        setCatatan({ tone: "success", judul: hasil.ringkas, rincian: hasil.detail })
        return
      }
      const baru = kredensialSetelahKontak(kredensial, hasil.galat)
      if (baru !== kredensial) onKredensial(baru)
      setCatatan({
        tone: "danger",
        judul: `Uji koneksi gagal: ${hasil.galat.ringkas}`,
        rincian: hasil.galat.langkah,
      })
    }, DURASI_UJI_MS)
  }

  return (
    <div
      role="group"
      aria-labelledby={`kredensial-${sumber}`}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <Kepala
        id={`kredensial-${sumber}`}
        aksi={
          <ToneBadge tone={meta.tone} dot>
            {meta.label}
          </ToneBadge>
        }
      >
        Kredensial
      </Kepala>
      <p className="text-small text-muted-foreground">
        {kredensial.tersimpanPada
          ? `Disimpan ${formatTanggalJam(kredensial.tersimpanPada)}. `
          : "Belum ada token tersimpan. "}
        Gunakan token akses baca saja. Token tidak pernah ditampilkan kembali;
        penyimpanan ke macOS Keychain aktif setelah server lokal tersedia, saat
        ini disimulasikan di memori.
      </p>

      <form noValidate onSubmit={simpan} className="flex flex-col gap-3">
        {sumber === "jira" ? (
          <>
            <Field
              label="Alamat situs Jira Cloud"
              hint="Asumsi awal Jira Cloud. Verifikasi platform dilakukan saat setup lewat Uji koneksi."
              error={galat.situs}
            >
              {(control) => (
                <Input
                  {...control}
                  ref={situsRef}
                  value={situs}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => {
                    setSitus(e.target.value)
                    if (galat.situs) setGalatField("situs", validasiSitusJira(e.target.value))
                  }}
                  onBlur={() => {
                    const g = validasiSitusJira(situs)
                    if (g) setGalatField("situs", g)
                  }}
                />
              )}
            </Field>
            <Field label="Email akun Jira" error={galat.email}>
              {(control) => (
                <Input
                  {...control}
                  ref={emailRef}
                  type="email"
                  value={email}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (galat.email) setGalatField("email", validasiEmail(e.target.value))
                  }}
                  onBlur={() => {
                    const g = validasiEmail(email)
                    if (g) setGalatField("email", g)
                  }}
                />
              )}
            </Field>
          </>
        ) : null}
        <Field
          label={labelToken[sumber]}
          hint={
            kredensial.status === "belum-disimpan"
              ? "Tempel token akses baca. Setelah disimpan, kolom ini dikosongkan."
              : kredensial.status === "kedaluwarsa"
                ? "Token tersimpan kedaluwarsa. Tempel token baru di sini, lalu pilih Simpan ke Keychain."
                : "Kolom ini tidak menampilkan token yang tersimpan. Isi hanya untuk menggantinya."
          }
          error={galat.token}
        >
          {(control) => (
            <Input
              {...control}
              ref={tokenRef}
              type="password"
              value={token}
              autoComplete="new-password"
              spellCheck={false}
              onChange={(e) => {
                setToken(e.target.value)
                if (galat.token) setGalatField("token", galatToken(e.target.value))
              }}
              onBlur={() => {
                const g = token.trim() === "" ? null : galatToken(token)
                if (g) setGalatField("token", g)
              }}
            />
          )}
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            ref={simpanRef}
            type="submit"
            size="sm"
            onMouseDown={jagaFokusField}
            aria-disabled={dikunci || undefined}
            aria-describedby={`keterangan-${sumber}`}
            className={ariaNonaktif}
          >
            <KeyRound aria-hidden="true" />
            Simpan ke Keychain
          </Button>
          <Button
            ref={ujiRef}
            type="button"
            variant="outline"
            size="sm"
            onMouseDown={jagaFokusField}
            aria-disabled={dikunci || !online || undefined}
            aria-describedby={`keterangan-${sumber}`}
            aria-busy={menguji || undefined}
            className={ariaNonaktif}
            onClick={uji}
          >
            {menguji ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <PlugZap aria-hidden="true" />
            )}
            {menguji ? "Menguji…" : "Uji koneksi"}
          </Button>
          {kredensial.status === "belum-disimpan" ? null : (
            <Button
              ref={hapusRef}
              type="button"
              variant="outline"
              size="sm"
              aria-disabled={dikunci || undefined}
              aria-describedby={`keterangan-${sumber}`}
              className={`ml-auto text-destructive ${ariaNonaktif}`}
              onClick={() => {
                if (!dikunci) setKonfirmasiHapus(true)
              }}
            >
              <Trash2 aria-hidden="true" />
              Hapus token
            </Button>
          )}
        </div>
        <p
          id={`keterangan-${sumber}`}
          className="text-caption text-muted-foreground"
        >
          Kolom token kosong menguji token yang tersimpan.
          {alasan ? ` ${alasan}` : ""}
        </p>
      </form>

      {catatan ? (
        <Notice
          tone={catatan.tone}
          title={catatan.judul}
          onDismiss={() => {
            setCatatan(null)
            pemicuRef.current?.focus()
          }}
        >
          {catatan.rincian}
        </Notice>
      ) : null}
      <Dialog open={konfirmasiHapus} onOpenChange={setKonfirmasiHapus}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            ;(hapusRef.current ?? tokenRef.current)?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Hapus token {nama} dari Keychain?</DialogTitle>
            <DialogDescription>
              Sync {nama} tidak bisa berjalan sampai token baru disimpan. Data yang
              sudah ditarik tetap ada. Token di akun {nama} tidak dicabut dan
              aplikasi tetap hanya membaca.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Batal</Button>
            </DialogClose>
            <Button variant="destructive" onClick={hapus}>
              Hapus token
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
