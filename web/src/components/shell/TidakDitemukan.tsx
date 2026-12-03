import { DataState } from "@/components/data"
import { Button } from "@/components/ui/button"

export default function TidakDitemukan() {
  return (
    <DataState
      kind="kosong"
      title="Alamat ini tidak ada di kolaris-ops"
      description="Periksa alamatnya, atau kembali ke Ringkasan dan pilih halaman dari menu."
      action={
        <Button asChild>
          <a href="/">Buka Ringkasan</a>
        </Button>
      }
    />
  )
}
