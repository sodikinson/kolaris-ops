import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatAngka } from "@/lib/format"
import { formatSel, type Sheet } from "@/lib/laporan"
import { cn } from "@/lib/utils"

const LEBAR_MAKS = 36

function LembarTabel({ sheet }: { sheet: Sheet }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small text-muted-foreground">
        Lembar “{sheet.nama}”: {formatAngka(sheet.baris.length)} baris,{" "}
        {formatAngka(sheet.kolom.length)} kolom.
      </p>
      <div
        role="region"
        tabIndex={0}
        aria-label={`Pratinjau lembar ${sheet.nama}, dapat digulir`}
        className="overflow-x-auto rounded-lg border bg-card"
      >
        <table className="w-full caption-bottom text-small">
          <TableCaption className="sr-only">
            Pratinjau lembar {sheet.nama}
          </TableCaption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {sheet.kolom.map((k) => (
                <TableHead
                  key={k.judul}
                  style={{ minWidth: `${Math.min(k.lebar, LEBAR_MAKS)}ch` }}
                  className="h-9 bg-muted px-3 text-caption whitespace-normal text-muted-foreground"
                >
                  {k.judul}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sheet.baris.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={sheet.kolom.length}
                  className="px-3 py-4 text-muted-foreground"
                >
                  Tidak ada baris untuk lembar ini.
                </TableCell>
              </TableRow>
            ) : (
              sheet.baris.map((baris, i) => (
                <TableRow key={i} className="hover:bg-accent">
                  {baris.map((sel, j) => (
                    <TableCell
                      key={j}
                      className={cn(
                        "px-3 py-2 align-top whitespace-pre-line",
                        (sel.tipe === "angka" || sel.tipe === "persen") &&
                          "text-right tabular-nums",
                        (sel.tipe === "tanggal" || sel.tipe === "waktu") &&
                          "tabular-nums",
                      )}
                    >
                      {sel.tipe === "kosong" ? (
                        <>
                          <span aria-hidden="true" className="text-muted-foreground">
                            –
                          </span>
                          <span className="sr-only">kosong</span>
                        </>
                      ) : (
                        formatSel(sel)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </table>
      </div>
    </div>
  )
}

export default function PratinjauWorkbook({
  sheets,
}: {
  sheets: readonly Sheet[]
}) {
  return (
    <Tabs defaultValue="0" className="gap-3">
      <TabsList aria-label="Lembar workbook" className="h-auto flex-wrap justify-start">
        {sheets.map((s, i) => (
          <TabsTrigger key={s.nama} value={String(i)} className="flex-none px-3">
            {s.nama}
          </TabsTrigger>
        ))}
      </TabsList>
      {sheets.map((s, i) => (
        <TabsContent key={s.nama} value={String(i)}>
          <LembarTabel sheet={s} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
