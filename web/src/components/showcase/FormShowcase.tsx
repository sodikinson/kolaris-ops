import * as React from "react"
import {
  Archive,
  CircleAlert,
  Download,
  EllipsisVertical,
  ExternalLink,
  Info,
  LoaderCircle,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { Field, SectionCard } from "@/components/data"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { actionStatusMeta, type ActionStatus } from "@/lib/status"

const statusOptions = Object.entries(actionStatusMeta) as [
  ActionStatus,
  { label: string },
][]

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-caption text-muted-foreground">{title}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

export default function FormShowcase() {
  const uid = React.useId()
  const id = (name: string) => `${uid}-${name}`

  return (
    <div className="flex flex-col gap-grid">
      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <div className="flex flex-col gap-grid">
          <SectionCard
            headingLevel={3}
            title="Tombol"
            description="Aksi utama selalu bisa dijangkau dengan Tab dan dijalankan dengan Enter atau Spasi."
            index={0}
          >
            <div className="flex flex-col gap-5">
              <Group title="Varian">
                <Button>Simpan perubahan</Button>
                <Button variant="secondary">Sekunder</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Hapus</Button>
                <Button variant="link">Tautan</Button>
              </Group>
              <Group title="Ukuran">
                <Button size="xs">xs</Button>
                <Button size="sm">sm</Button>
                <Button>default</Button>
                <Button size="lg">lg</Button>
                <Button size="icon" variant="outline" aria-label="Tambah action">
                  <Plus />
                </Button>
                <Button size="icon-sm" variant="outline" aria-label="Sinkronkan">
                  <RefreshCw />
                </Button>
              </Group>
              <Group title="Keadaan">
                <Button disabled>Nonaktif</Button>
                <Button variant="outline" disabled>
                  Outline nonaktif
                </Button>
                <Button disabled aria-busy="true">
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  Menyinkronkan…
                </Button>
                <Button variant="outline">
                  <Download />
                  Ekspor XLSX
                </Button>
              </Group>
            </div>
          </SectionCard>

          <SectionCard
            headingLevel={3}
            title="Alert"
            description="Pesan satu baris yang menetap di halaman."
            index={1}
          >
            <div className="flex flex-col gap-3">
              <Alert>
                <Info />
                <AlertTitle>Mode offline aktif</AlertTitle>
                <AlertDescription>
                  Menampilkan data terakhir yang tersimpan, 2 Des 2026 09.32 WIB.
                </AlertDescription>
              </Alert>
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Token Pumble kedaluwarsa</AlertTitle>
                <AlertDescription>
                  Jira tetap disinkronkan. Perbarui token di Pengaturan.
                </AlertDescription>
              </Alert>
            </div>
          </SectionCard>
        </div>

        <SectionCard
          headingLevel={3}
          title="Kolom isian"
          description="Batas kontrol 3:1. Pesan galat memakai ikon dan teks, bukan warna saja."
          index={2}
        >
          <div className="flex flex-col gap-4">
            <Field
              label="Nama action"
              hint="Tulis hasil yang diharapkan, bukan aktivitasnya."
            >
              {(control) => (
                <Input
                  {...control}
                  placeholder="Mis. Finalisasi kontrak API pembayaran"
                />
              )}
            </Field>
            <Field
              label="Tanggal follow-up"
              error="Tanggal follow-up wajib diisi."
            >
              {(control) => <Input {...control} type="date" />}
            </Field>
            <Field label="Status">
              {(control) => (
                <Select defaultValue="berjalan">
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map(([value, meta]) => (
                      <SelectItem key={value} value={value}>
                        {meta.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <Field label="Pertanyaan atau keputusan">
              {(control) => (
                <Textarea
                  {...control}
                  placeholder="Apa yang perlu diputuskan Ari?"
                />
              )}
            </Field>
            <div className="flex items-center gap-2">
              <Checkbox id={id("holding")} />
              <Label htmlFor={id("holding")} className="text-small font-medium">
                Bawa ke weekly Holding
              </Label>
            </div>
            <Field label="Sumber (nonaktif)">
              {(control) => (
                <Input {...control} disabled value="Jira ATL-118" readOnly />
              )}
            </Field>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        headingLevel={3}
        title="Tab, menu, dialog, dan tooltip"
        description="Komponen Radix: navigasi keyboard, fokus terkunci di dalam dialog, Esc menutup, fokus kembali ke pemicu. Dialog konfirmasi menaruh Batal lebih dulu agar fokus awal jatuh pada pilihan yang aman."
        index={3}
      >
        <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
          <Tabs defaultValue="ringkasan">
            <TabsList>
              <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
              <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
              <TabsTrigger value="sumber">Sumber</TabsTrigger>
            </TabsList>
            <TabsContent
              value="ringkasan"
              className="rounded-lg bg-muted p-4 text-small text-muted-foreground"
            >
              Ringkasan hasil, PIC, dan tanggal tindak lanjut.
            </TabsContent>
            <TabsContent
              value="riwayat"
              className="rounded-lg bg-muted p-4 text-small text-muted-foreground"
            >
              Riwayat perubahan status dan waktu konfirmasi.
            </TabsContent>
            <TabsContent
              value="sumber"
              className="rounded-lg bg-muted p-4 text-small text-muted-foreground"
            >
              Tiket, standup, dan dokumen yang menjadi bukti.
            </TabsContent>
          </Tabs>

          <div className="flex flex-wrap items-start gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <EllipsisVertical />
                  Aksi
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuLabel>Action ATL-118</DropdownMenuLabel>
                <DropdownMenuItem>
                  <ExternalLink />
                  Buka detail
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Archive />
                  Arsipkan
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <Trash2 />
                  Hapus
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus />
                  Action baru
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Action baru</DialogTitle>
                  <DialogDescription>
                    Satu action memiliki satu PIC dan satu tanggal follow-up.
                  </DialogDescription>
                </DialogHeader>
                <Field label="Judul">
                  {(control) => (
                    <Input {...control} placeholder="Hasil yang diharapkan" />
                  )}
                </Field>
                <DialogFooter>
                  <Button>Simpan</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Trash2 />
                  Hapus action
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Hapus action ATL-118?</DialogTitle>
                  <DialogDescription>
                    Action dan riwayat statusnya dihapus dari Action Tracker.
                    Tindakan ini tidak bisa dibatalkan.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Batal</Button>
                  </DialogClose>
                  <Button variant="destructive">Hapus</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Sinkronkan sekarang">
                  <RefreshCw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sinkronkan sekarang</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
