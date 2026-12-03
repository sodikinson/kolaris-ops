import * as React from "react"
import { Notice, SectionCard } from "@/components/data"
import { Button } from "@/components/ui/button"
import { SEKARANG } from "@/fixtures"
import { formatTanggalJam } from "@/lib/format"

export default function NoticeShowcase() {
  const [tampil, setTampil] = React.useState(false)
  const pemicuRef = React.useRef<HTMLButtonElement>(null)

  return (
    <SectionCard
      headingLevel={3}
      title="Notice"
      description="Hasil sebuah aksi di dalam halaman: berhasil, informasi, peringatan, atau galat. Tanpa toast: tidak hilang sendiri dan tidak mengambil fokus."
      index={0}
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-3">
          <p className="text-caption text-muted-foreground">
            Empat tone. Ikon, teks, dan warna selalu bersama.
          </p>
          <Notice tone="success" title="Action disimpan">
            ATL-118 diperbarui, {formatTanggalJam(SEKARANG)}.
          </Notice>
          <Notice tone="info" title="Sinkronisasi dijadwalkan">
            Jira akan ditarik setelah Anda menekan Sinkronkan sekarang.
          </Notice>
          <Notice
            tone="warning"
            title="Backup tertunda"
            action={
              <Button size="sm" variant="outline">
                Coba lagi
              </Button>
            }
          >
            Drive eksternal Cadangan-Kolaris belum terpasang.
          </Notice>
          <Notice
            tone="danger"
            title="Backup gagal diverifikasi"
            action={
              <Button size="sm" variant="outline">
                Ulangi backup
              </Button>
            }
          >
            Checksum tidak cocok. Backup sebelumnya tetap berlaku.
          </Notice>
        </div>

        <div className="flex flex-col items-start gap-3">
          <p className="text-caption text-muted-foreground">
            Dengan tombol tutup. Setelah ditutup, fokus kembali ke tombol yang
            memicunya.
          </p>
          <Button
            ref={pemicuRef}
            variant="outline"
            onClick={() => setTampil(true)}
          >
            Simpan perubahan (simulasi)
          </Button>
          {tampil ? (
            <Notice
              tone="success"
              title="Perubahan disimpan"
              className="w-full"
              onDismiss={() => {
                setTampil(false)
                pemicuRef.current?.focus()
              }}
            >
              Hasilnya tampil di sini sampai ditutup atau halaman berganti.
            </Notice>
          ) : null}
        </div>
      </div>
    </SectionCard>
  )
}
