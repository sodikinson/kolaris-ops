import { DataState, ProgressRow, ToneBadge } from "@/components/data"
import { formatTanggal } from "@/lib/format"
import type { Slide } from "@/lib/laporan"
import { teksProgresKosong } from "@/lib/retro"
import { actionStatusMeta } from "@/lib/status"

function Isi({ isi }: { isi: Slide["isi"] }) {
  switch (isi.jenis) {
    case "teks":
      return (
        <p className="text-body whitespace-pre-line wrap-anywhere text-foreground">
          {isi.teks.trim()}
        </p>
      )
    case "progres":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((b) => (
            <li key={`${b.proyek}-${b.lanjutan}`} className="flex flex-col gap-1">
              {b.lanjutan ? (
                <p className="text-small font-medium text-foreground">
                  {b.proyek} <span className="text-muted-foreground">(lanjutan)</span>
                </p>
              ) : (
                <ProgressRow
                  label={b.proyek}
                  pembilang={b.pembilang}
                  penyebut={b.penyebut}
                  unavailableText={teksProgresKosong(
                    isi.baris.reduce((jumlah, baris) => (baris.lanjutan ? jumlah : jumlah + baris.penyebut), 0),
                  )}
                />
              )}
              {b.narasi ? (
                <p className="text-small whitespace-pre-line wrap-anywhere text-muted-foreground">
                  {b.narasi.trim()}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )
    case "blocker":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((b) => (
            <li key={`${b.id}-${b.lanjutan}`} className="flex flex-col gap-0.5">
              <p className="text-small text-foreground">
                <span className="font-mono text-caption text-muted-foreground">{b.key}</span>{" "}
                <span className="font-medium">{b.judul}</span>
                {b.lanjutan ? (
                  <span className="text-muted-foreground"> (lanjutan)</span>
                ) : null}
              </p>
              <p className="text-caption text-muted-foreground">
                {b.proyek} · PIC {b.pic} · menunggu {b.pihakBerikutnya} · tenggat{" "}
                {formatTanggal(b.tenggat)}
              </p>
              <p className="text-small whitespace-pre-line wrap-anywhere text-foreground">
                Dampak: {b.dampak.trim()}
              </p>
            </li>
          ))}
        </ul>
      )
    case "keputusan":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((k) => (
            <li key={k.id} className="flex flex-col gap-0.5">
              <p className="text-small text-foreground">
                <span className="font-mono text-caption text-muted-foreground">{k.key}</span>{" "}
                <span className="font-medium">{k.pertanyaan}</span>
              </p>
              <p className="text-caption text-muted-foreground">
                {k.proyek} · PIC {k.pic} · diputuskan oleh {k.pemutus} · tenggat{" "}
                {formatTanggal(k.tenggat)}
              </p>
            </li>
          ))}
        </ul>
      )
    case "komitmen":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((k) => (
            <li key={k.id} className="flex flex-col gap-0.5">
              <p className="text-small font-medium text-foreground">{k.judul}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-caption text-muted-foreground">
                <span className="font-mono">{k.key}</span>
                <span>PIC {k.pic}</span>
                <span>Tenggat {formatTanggal(k.tenggat)}</span>
                <ToneBadge tone={actionStatusMeta[k.status].tone} dot className="py-0">
                  {k.statusLabel}
                </ToneBadge>
              </p>
            </li>
          ))}
        </ul>
      )
    case "coaching":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((c) => (
            <li key={c.pic} className="flex flex-col gap-0.5">
              <p className="text-small font-medium text-foreground">{c.pic}</p>
              <p className="text-small text-muted-foreground">{c.catatan}</p>
            </li>
          ))}
        </ul>
      )
    case "hr":
      return (
        <ul className="flex flex-col gap-3">
          {isi.baris.map((d) => (
            <li key={d.judul} className="flex flex-col gap-0.5">
              <p className="text-small font-medium text-foreground">{d.judul}</p>
              <p className="text-small text-muted-foreground">{d.keterangan}</p>
            </li>
          ))}
        </ul>
      )
    case "kosong":
      return (
        <DataState
          kind="kosong"
          variant="inline"
          title="Tidak ada isi."
          description={isi.pesan}
        />
      )
  }
}

export default function PratinjauSlide({ slide }: { slide: readonly Slide[] }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-small text-muted-foreground">
        {slide.length} slide. Teks dan daftar panjang dibagi ke beberapa slide
        tanpa dipotong.
      </p>
      <ol className="grid grid-cols-1 gap-grid wide:grid-cols-2">
        {slide.map((s) => (
          <li key={s.nomor} className="flex">
            <article
              aria-label={`Slide ${s.nomor}: ${s.judul}`}
              className="flex w-full flex-col gap-3 rounded-lg border bg-card p-4 shadow-card"
            >
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-caption text-muted-foreground">Slide {s.nomor}</p>
                  <h5 className="text-card-title text-foreground">{s.judul}</h5>
                </div>
                {s.dariHalaman > 1 ? (
                  <ToneBadge tone="neutral">
                    Bagian {s.halaman} dari {s.dariHalaman}
                  </ToneBadge>
                ) : null}
              </header>
              <div className="flex-1">
                <Isi isi={s.isi} />
              </div>
              {s.sumber ? (
                <p className="text-caption text-muted-foreground">Sumber: {s.sumber}</p>
              ) : null}
              <footer className="border-t pt-2 text-caption text-muted-foreground">
                {s.footer}
              </footer>
            </article>
          </li>
        ))}
      </ol>
    </div>
  )
}
