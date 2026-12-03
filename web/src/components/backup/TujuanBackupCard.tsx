import * as React from "react"
import { flushSync } from "react-dom"
import { LoaderCircle, Save } from "lucide-react"
import { Field, Notice, SectionCard, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { send, type GalatApi } from "@/lib/api"

export function TujuanBackupCard({
  tujuan,
  onTersimpan,
}: {
  tujuan: string | null
  onTersimpan: () => void
}) {
  const [nilai, setNilai] = React.useState(tujuan ?? "")
  const [galatField, setGalatField] = React.useState<string | null>(null)
  const [catatan, setCatatan] = React.useState<{ tone: "success" | "danger"; judul: string; isi: string } | null>(null)
  const [sibuk, setSibuk] = React.useState(false)
  const sibukRef = React.useRef(false)
  const formId = React.useId()
  const simpanRef = React.useRef<HTMLButtonElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const berubah = nilai.trim() !== (tujuan ?? "")

  const tandai = (pesan: string) => {
    flushSync(() => setGalatField(pesan))
    inputRef.current?.focus()
  }

  const simpan = async (event: React.SubmitEvent) => {
    event.preventDefault()
    if (sibukRef.current) return
    const path = nilai.trim()
    setCatatan(null)
    if (path === "") {
      tandai("Isi path folder tujuan, mis. /Volumes/Cadangan/kolaris-ops.")
      return
    }
    setGalatField(null)
    sibukRef.current = true
    setSibuk(true)
    try {
      const hasil = await send<{ tujuan: string }>("PUT", "/api/backup/tujuan", { path })
      setNilai(hasil.tujuan)
      setCatatan({
        tone: "success",
        judul: "Folder tujuan disimpan",
        isi: `Backup berikutnya ditulis ke ${hasil.tujuan}.`,
      })
      onTersimpan()
    } catch (e) {
      const galat = e as GalatApi
      if (galat.fields.path) {
        tandai(galat.fields.path)
      } else {
        setCatatan({
          tone: "danger",
          judul: "Folder tujuan tidak dapat disimpan",
          isi: galat.galat,
        })
      }
    } finally {
      sibukRef.current = false
      setSibuk(false)
    }
  }

  return (
    <SectionCard
      index={2}
      title="Folder tujuan backup"
      description="Dipakai oleh Backup sekarang."
      divider
      footer={
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            ref={simpanRef}
            type="submit"
            form={formId}
            aria-disabled={sibuk || undefined}
          >
            {sibuk ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {sibuk ? "Menyimpan…" : "Simpan folder tujuan"}
          </Button>
          {berubah ? (
            <ToneBadge tone="warning" dot>
              Perubahan belum disimpan
            </ToneBadge>
          ) : null}
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={simpan} className="flex flex-col gap-4">
        <Field
          label="Path folder tujuan"
          hint="Path absolut ke folder yang sudah ada di drive eksternal. Tidak boleh berada di dalam workspace aktif. Drive terlepas membuat backup berstatus tertunda."
          error={galatField ?? undefined}
        >
          {(control) => (
            <Input
              {...control}
              ref={inputRef}
              value={nilai}
              onChange={(event) => {
                setNilai(event.target.value)
                setGalatField(null)
                setCatatan(null)
              }}
              autoComplete="off"
              spellCheck={false}
              placeholder="/Volumes/Cadangan/kolaris-ops"
              className="font-mono"
            />
          )}
        </Field>
        {catatan ? (
          <Notice
            tone={catatan.tone}
            title={catatan.judul}
            onDismiss={() => {
              setCatatan(null)
              simpanRef.current?.focus()
            }}
          >
            {catatan.isi}
          </Notice>
        ) : null}
      </form>
    </SectionCard>
  )
}
