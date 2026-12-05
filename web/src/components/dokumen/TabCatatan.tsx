import * as React from "react"
import { Plus, RefreshCw, Search } from "lucide-react"
import {
  DataState,
  Field,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  cariCatatan,
  namaPic,
  uraiCatatan,
  type CatatanUrai,
  type Cuplikan,
} from "@/lib/dokumen"
import { formatTanggal } from "@/lib/format"
import { tanggalDariKunci } from "@/lib/tanggal"
import { cn } from "@/lib/utils"
import type { CatatanTerindeks } from "@/fixtures/documents"

export interface CatatanTampil {
  id: string
  path: string
  status: "sama" | "konflik" | "hilang"
  urai: ReturnType<typeof uraiCatatan>
  isi: string
}

export function susunCatatan(
  indeks: readonly CatatanTerindeks[],
  konflik: readonly string[],
  hilang: readonly string[],
): CatatanTampil[] {
  return indeks
    .map((c) => ({
      id: c.id,
      path: c.path,
      isi: c.isi,
      urai: uraiCatatan(c.isi),
      status: konflik.includes(c.path)
        ? ("konflik" as const)
        : hilang.includes(c.path)
          ? ("hilang" as const)
          : ("sama" as const),
    }))
    .sort((a, b) => {
      const ta = a.urai.ok ? a.urai.catatan.tanggal : ""
      const tb = b.urai.ok ? b.urai.catatan.tanggal : ""
      return tb.localeCompare(ta) || a.path.localeCompare(b.path)
    })
}

interface Props {
  catatan: readonly CatatanTampil[]
  diindeksPada: string
  sudahDipindai: boolean
  memindai: boolean
  jumlahKonflik: number
  saatSegarkan: (pemicu: HTMLElement) => void
  saatBuat: (pemicu: HTMLElement) => void
  saatBuka: (id: string, pemicu: HTMLElement) => void
  saatTinjauKonflik: (pemicu: HTMLElement) => void
}

function Sorot({ cuplikan }: { cuplikan: Cuplikan }) {
  return (
    <>
      {cuplikan.sebelum}
      <mark className="rounded-sm bg-tone-warning-soft px-0.5 font-semibold text-tone-warning-fg">
        {cuplikan.cocok}
      </mark>
      {cuplikan.sesudah}
    </>
  )
}

function Butir({
  item,
  catatan,
  cuplikan,
  saatBuka,
}: {
  item: CatatanTampil
  catatan: CatatanUrai | null
  cuplikan: Cuplikan | null
  saatBuka: Props["saatBuka"]
}) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border bg-card px-card py-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-card-title wrap-break-word">
            {catatan?.judul ?? item.path.split("/").pop()}
          </h3>
          <p className="text-caption text-muted-foreground">
            {catatan ? (
              <>
                {formatTanggal(tanggalDariKunci(catatan.tanggal))}
                {catatan.pic ? ` · PIC ${namaPic(catatan.pic)}` : ""}
                {" · "}
              </>
            ) : null}
            <span className="font-mono break-all">{item.path}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {item.status === "konflik" ? (
            <ToneBadge tone="warning" dot>
              Diubah di luar aplikasi
            </ToneBadge>
          ) : null}
          {item.status === "hilang" ? (
            <ToneBadge tone="danger" dot>
              Tidak ada di folder
            </ToneBadge>
          ) : null}
          {catatan ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-catatan-id={item.id}
              onClick={(e) => saatBuka(item.id, e.currentTarget)}
            >
              Baca catatan
              <span className="sr-only">: {catatan.judul}</span>
            </Button>
          ) : null}
        </div>
      </div>

      {catatan ? (
        <>
          <p className="text-body wrap-break-word">
            <span className="font-medium">Keputusan:</span> {catatan.keputusan}
          </p>
          {catatan.alasan ? (
            <p className="text-small text-muted-foreground wrap-break-word">
              Alasan: {catatan.alasan}
            </p>
          ) : null}
          {cuplikan ? (
            <p className="rounded-md bg-muted px-3 py-2 text-small wrap-break-word">
              <span className="text-muted-foreground">Cocok di isi catatan: </span>
              <Sorot cuplikan={cuplikan} />
            </p>
          ) : null}
        </>
      ) : item.urai.ok ? null : (
        <Notice tone="warning" title="Catatan belum bisa dibaca">
          {item.urai.alasan} Karena itu catatan ini tidak bisa disunting lewat
          formulir. Perbaiki file di folder lalu Segarkan.
        </Notice>
      )}
      {item.status === "hilang" ? (
        <p className="text-small text-muted-foreground">
          File tidak ditemukan di folder pada pemindaian terakhir. Indeks masih
          menyimpan salinan terakhir; kembalikan file lalu Segarkan.
        </p>
      ) : null}
    </li>
  )
}

export function TabCatatan({
  catatan,
  diindeksPada,
  sudahDipindai,
  memindai,
  jumlahKonflik,
  saatSegarkan,
  saatBuat,
  saatBuka,
  saatTinjauKonflik,
}: Props) {
  const [kueri, setKueri] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement>(null)
  const dalamIndeks = catatan.flatMap((c) =>
    c.urai.ok ? [{ id: c.id, catatan: c.urai.catatan }] : [],
  )
  const hasilCari = cariCatatan(dalamIndeks, kueri)
  const cuplikanDi = new Map(hasilCari.map((h) => [h.id, h.cuplikan]))
  const cocok = new Set(hasilCari.map((h) => h.id))
  const tampil = catatan.filter((c) => (kueri.trim() === "" ? true : cocok.has(c.id)))
  const mencari = kueri.trim() !== ""

  return (
    <div className="flex flex-col gap-grid">
      <SectionCard
        title="Folder catatan Markdown"
        description="MoM dan keputusan terkurasi disimpan sebagai file Markdown di folder knowledge/."
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-busy={memindai}
            disabled={memindai}
            onClick={(e) => saatSegarkan(e.currentTarget)}
          >
            <RefreshCw aria-hidden="true" className={cn(memindai && "animate-spin")} />
            {memindai ? "Memindai folder…" : "Segarkan"}
          </Button>
        }
        footer={
          <SourceStamp
            source={
              sudahDipindai
                ? "indeks lokal, dipindai dari folder knowledge/"
                : "indeks lokal folder knowledge/, belum dipindai ulang"
            }
            updatedAt={diindeksPada}
          />
        }
      >
        <div className="flex flex-col gap-2 text-body">
          <p>
            Folder ini bisa dibuka sebagai vault Obsidian. Obsidian bersifat
            opsional: aplikasi membaca file Markdown yang sama, jadi catatan
            tetap bisa diedit di editor lain.
          </p>
          <p className="text-small text-muted-foreground">
            Segarkan membandingkan checksum setiap file dengan indeks. Jika ada
            file yang berubah di luar aplikasi, kedua versi ditampilkan lebih
            dulu dan tidak ada yang ditimpa sebelum Anda memilih.
          </p>
        </div>
      </SectionCard>

      {jumlahKonflik > 0 ? (
        <Notice
          tone="warning"
          title={`${jumlahKonflik} catatan diubah di luar aplikasi`}
          action={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={(e) => saatTinjauKonflik(e.currentTarget)}
            >
              Tinjau perubahan
            </Button>
          }
        >
          Belum ada yang ditimpa. Indeks masih memakai versi lama sampai Anda
          memilih.
        </Notice>
      ) : null}

      <SectionCard
        title="Catatan"
        description="Cari di judul, keputusan, alasan, PIC, sumber, dan isi catatan."
        action={
          <Button type="button" size="sm" onClick={(e) => saatBuat(e.currentTarget)}>
            <Plus aria-hidden="true" />
            Catatan baru
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Cari catatan">
            {(kontrol) => (
              <div className="relative max-w-md">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  {...kontrol}
                  ref={inputRef}
                  type="search"
                  value={kueri}
                  onChange={(e) => setKueri(e.target.value)}
                  placeholder="Mis. vendor, garansi, atau ATL-118"
                  autoComplete="off"
                  className="pl-9 [&::-webkit-search-cancel-button]:appearance-none"
                />
              </div>
            )}
          </Field>

          <p role="status" className="text-small text-muted-foreground">
            {mencari
              ? `${tampil.length} dari ${catatan.length} catatan cocok dengan “${kueri.trim()}”.`
              : `${catatan.length} catatan.`}
          </p>

          {catatan.length === 0 ? (
            <DataState
              kind="kosong"
              variant="inline"
              title="Belum ada catatan"
              description="Buat catatan baru, atau tambahkan file Markdown ke folder knowledge/ lalu tekan Segarkan."
            />
          ) : tampil.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed px-card py-6">
              <p className="text-body">
                Tidak ada catatan yang memuat “{kueri.trim()}”.
              </p>
              <p className="text-small text-muted-foreground">
                Coba kata yang lebih umum, nama PIC, atau kunci sumber seperti
                d02 atau ATL-118.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setKueri("")
                  inputRef.current?.focus()
                }}
              >
                Hapus pencarian
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {tampil.map((item) => (
                <Butir
                  key={item.id}
                  item={item}
                  catatan={item.urai.ok ? item.urai.catatan : null}
                  cuplikan={cuplikanDi.get(item.id) ?? null}
                  saatBuka={saatBuka}
                />
              ))}
            </ul>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
