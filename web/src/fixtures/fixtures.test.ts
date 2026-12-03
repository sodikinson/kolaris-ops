import assert from "node:assert/strict"
import { test } from "node:test"
import { hitungTampilan, hrefSumber, isTampilan, TAMPILAN } from "../lib/actions.ts"
import { statusBackupEksternal } from "../lib/backup.ts"
import { formatTanggal } from "../lib/format.ts"
import {
  cariKejadian,
  jenisRapatLabel,
  perluas,
  tautanBahan,
} from "../lib/kalender.ts"
import { pemenuhanKomitmen, pemenuhanPerProyek, waktuPembaruanBaseline } from "../lib/retro.ts"
import { daftarKpi, hrefRapat, hrefRetro, hrefTampilan, kartuKpi } from "../lib/ringkasan.ts"
import { tautanSumber } from "../lib/dokumen.ts"
import { tambahHari, tanggalDariKunci } from "../lib/tanggal.ts"
import {
  actions,
  agendaTerdekat,
  HARI_INI,
  kpiMingguLalu,
  pekanKomitmen,
  people,
  pekanTerakhir,
  projects,
  retroPekanIniPada,
  retroSelesaiPada,
  sumberSinkron,
  backupTerakhir,
  actorNames,
} from "./index.ts"
import { pengaturanBackupAwal, riwayatBackup, kandidatRestore } from "./backup.ts"
import { daftarDokumen } from "./documents.ts"
import {
  channelPumble,
  identitasAwal,
  pesanAwal,
  proyekJira,
  stateIntegrasiAwal,
  tiketAwal,
} from "./integrations.ts"
import { pengecualianRapat, rangkaianRapat, rujukanRapat } from "./meetings.ts"
import { dataLaporanLive, laporanAwal, momTerakhir } from "./reports.ts"
import { pekanRetro } from "./retro.ts"

test("fixture action mencakup lima status, lima PIC, dan empat proyek", () => {
  assert.equal(actions.length, 24)
  assert.equal(new Set(actions.map((a) => a.status)).size, 5)
  assert.equal(new Set(actions.map((a) => a.picId)).size, people.length)
  assert.equal(new Set(actions.map((a) => a.projectId)).size, projects.length)
  assert.equal(new Set(actions.map((a) => a.key)).size, actions.length)
  assert.equal(new Set(actions.map((a) => a.id)).size, actions.length)
})

test("tanggal fixture berformat ISO dan deadline tidak mendahului follow-up", () => {
  for (const a of actions) {
    assert.match(a.followUp, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(a.deadline, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(a.deadline >= a.followUp, a.key)
  }
})

test("ringkasan dihitung deterministik terhadap tanggal tetap", () => {
  assert.equal(HARI_INI, "2026-12-02")
  const daftar = daftarKpi(actions, HARI_INI)
  assert.equal(daftar["menunggu-ari"].length, 4)
  assert.equal(daftar["follow-up-hari-ini"].length, 6)
  assert.equal(daftar.terlambat.length, 4)
  assert.equal(daftar["menunggu-pic-lain"].length, 3)
  assert.equal(daftar["untuk-holding"].length, 7)
  assert.ok(kpiMingguLalu.terlambat > 0)
})

test("komitmen mingguan memuat delapan pekan dengan pembilang dan penyebut", () => {
  assert.equal(pekanKomitmen.length, 8)
  for (const p of pekanKomitmen) {
    assert.ok(p.pembilang <= p.penyebut)
    assert.equal(p.persen, Math.round((p.pembilang / p.penyebut) * 1000) / 10)
  }
})

test("sumber sinkron menampilkan Pumble parsial dan agenda terurut", () => {
  assert.equal(sumberSinkron.find((s) => s.id === "pumble")?.state, "parsial")
  const mulai = agendaTerdekat.map((m) => m.mulai)
  assert.deepEqual([...mulai].sort(), mulai)
})

const idAction = new Set(actions.map((a) => a.id))
const kunciAction = new Map(actions.map((a) => [a.key, a]))
const idOrang = new Set<string>(["ari", ...people.map((p) => p.id)])
const idProyek = new Set<string>(projects.map((p) => p.id))
const idDokumen = new Set(daftarDokumen.map((d) => d.id))
const idRapat = new Set(agendaTerdekat.map((a) => a.id))
const idSeri = new Set(rangkaianRapat.map((s) => s.id))
const idLaporan = new Set(laporanAwal.map((l) => l.id))
const idLaporanFinal = new Set(
  laporanAwal.filter((l) => l.revisi.length > 0).map((l) => l.id),
)
const kunciTiketJira = new Set(tiketAwal.map((t) => t.key))
const kodeProyek = new Set(proyekJira.map((p) => p.kode))
const dokumen = (id: string) => daftarDokumen.find((d) => d.id === id)

function periksaHref(href: string): string | null {
  const url = new URL(href, "http://lokal")
  const id = url.searchParams.get("id")
  switch (url.pathname) {
    case "/actions":
      if (id && !idAction.has(id)) return `action ${id} tidak ada`
      return url.searchParams.has("tampilan") &&
        !isTampilan(url.searchParams.get("tampilan"))
        ? "tampilan action tidak dikenal"
        : null
    case "/dokumen":
      return id && !idDokumen.has(id) ? `dokumen ${id} tidak ada` : null
    case "/laporan":
      return id && !idLaporan.has(id) ? `laporan ${id} tidak ada` : null
    case "/kalender":
      return id &&
        !idRapat.has(id) &&
        !idSeri.has(id) &&
        !cariKejadian(rangkaianRapat, pengecualianRapat, id)
        ? `rapat ${id} tidak ada`
        : null
    case "/retrospective": {
      const minggu = url.searchParams.get("minggu")
      return minggu && !pekanRetro.some((pekan) => pekan.id === minggu)
        ? `pekan retro ${minggu} tidak ada`
        : null
    }
    case "/":
    case "/pengaturan":
    case "/pengaturan/integrasi":
    case "/pengaturan/backup":
      return null
    default:
      return `rute ${url.pathname} tidak dikenal`
  }
}

test("action merujuk orang, proyek, dan dokumen yang ada", () => {
  for (const a of actions) {
    assert.ok(idOrang.has(a.picId), `${a.id} pic`)
    assert.ok(idOrang.has(a.nextActorId), `${a.id} berikutnya`)
    assert.ok(idProyek.has(a.projectId), `${a.id} proyek`)
    const kode = projects.find((p) => p.id === a.projectId)!.kode
    assert.ok(a.key.startsWith(`${kode}-`), `${a.id} kunci ${a.key} bukan proyek ${kode}`)
    for (const sumber of a.daftarSumber ?? []) {
      if (sumber.jenis === "tiket") {
        assert.match(sumber.label, /^[A-Z]+-\d+$/, `${a.id} tiket`)
        assert.ok(kodeProyek.has(sumber.label.split("-")[0]!), `${a.id} kode ${sumber.label}`)
      }
      if (!sumber.ref) continue
      assert.equal(periksaHref(hrefSumber(sumber) ?? "/"), null, `${a.id} ${sumber.ref}`)
      if (sumber.jenis === "dokumen") {
        assert.ok(idDokumen.has(sumber.ref), `${a.id} dokumen ${sumber.ref}`)
        assert.ok(dokumen(sumber.ref)!.actionIds.includes(a.id), `${sumber.ref} tidak menautkan balik ${a.id}`)
        assert.equal(sumber.label, dokumen(sumber.ref)!.judul, `${a.id} label ${sumber.ref}`)
      }
    }
  }
})

test("dokumen merujuk proyek, PIC, rapat, action, dan laporan final yang ada", () => {
  for (const d of daftarDokumen) {
    if (d.projectId) assert.ok(idProyek.has(d.projectId), `${d.id} proyek`)
    if (d.picId) assert.ok(idOrang.has(d.picId), `${d.id} pic`)
    for (const id of d.rapatIds) assert.ok(idRapat.has(id), `${d.id} rapat ${id}`)
    for (const id of d.actionIds) assert.ok(idAction.has(id), `${d.id} action ${id}`)
    for (const v of d.versi) {
      assert.equal(v.pathArsip, `documents/${d.id}/v${v.nomor}/${v.namaFile}`)
      for (const id of v.dirujukLaporanFinal) {
        assert.ok(idLaporanFinal.has(id), `${d.id} v${v.nomor} laporan ${id}`)
      }
    }
  }
  assert.deepEqual(
    ["d01", "d02", "d03", "d04"].map((id) => dokumen(id)?.judul),
    [
      "MoM Briefing Senin 30 Nov 2026",
      "MoM Weekly Holding 27 Nov 2026",
      "MoM Monthly Holding November 2026",
      "MoM Retrospective 27 Nov 2026",
    ],
  )
})

test("rujukan rapat menaut ke kejadian nyata, MoM, bahan, dan action yang ada", () => {
  for (const [kunci, rujukan] of Object.entries(rujukanRapat)) {
    const kejadian = cariKejadian(rangkaianRapat, pengecualianRapat, kunci)
    assert.ok(kejadian, `${kunci} bukan kejadian yang berlaku`)
    for (const id of rujukan.actionIds) assert.ok(idAction.has(id), `${kunci} action ${id}`)
    if (rujukan.mom) {
      const mom = dokumen(rujukan.mom.id)
      assert.ok(mom, `${kunci} mom ${rujukan.mom.id}`)
      assert.equal(mom.kategori, "mom")
      assert.equal(mom.judul, rujukan.mom.label)
      assert.equal(mom.tanggal, kejadian.tanggal, `${kunci} tanggal MoM`)
      for (const id of rujukan.actionIds) {
        assert.ok(mom.actionIds.includes(id), `${mom.id} tidak memuat action ${id} dari ${kunci}`)
      }
    }
    for (const bahan of rujukan.bahan) {
      assert.equal(periksaHref(tautanBahan(bahan)), null, `${kunci} bahan ${bahan.id}`)
      if (bahan.jenis === "dokumen") {
        assert.equal(bahan.label, dokumen(bahan.id)?.judul, `${kunci} label ${bahan.id}`)
      } else {
        const laporan = laporanAwal.find((l) => l.id === bahan.id)!
        const terakhir = laporan.revisi.at(-1) ?? laporan.draf!
        assert.equal(
          bahan.label,
          `Laporan mingguan ${formatTanggal(tanggalDariKunci(terakhir.periode.selesai))}`,
          `${kunci} label ${bahan.id}`,
        )
        assert.equal(bahan.keterangan, laporan.revisi.length > 0 ? "Final" : "Draf")
      }
    }
  }
})

test("dokumen dan rapat saling menaut untuk bahan dalam agenda tujuh hari", () => {
  const kejadian = perluas(rangkaianRapat, pengecualianRapat, HARI_INI, tambahHari(HARI_INI, 6))
  assert.equal(kejadian.length, agendaTerdekat.length)
  kejadian.forEach((item, indeks) => {
    const agenda = agendaTerdekat[indeks]!
    assert.equal(item.mulai.toISOString(), new Date(agenda.mulai).toISOString())
    assert.equal(item.judul, agenda.judul)
    assert.equal(item.durasiMenit, agenda.durasiMenit)
    assert.equal(item.lokasi, agenda.lokasi)
    assert.equal(jenisRapatLabel[item.jenis], agenda.jenis, `${agenda.id} jenis`)
    const bahanDokumen = (rujukanRapat[item.id]?.bahan ?? []).filter((b) => b.jenis === "dokumen")
    const menaut = daftarDokumen.filter((d) => d.rapatIds.includes(agenda.id))
    assert.deepEqual(
      menaut.map((d) => d.id).sort(),
      bahanDokumen.map((b) => b.id).sort(),
      `${agenda.id} ${item.id}`,
    )
  })
})

test("laporan merujuk action, proyek, dan orang yang ada dan konsisten dengan fixture", () => {
  const snapshot = laporanAwal.flatMap((l) => [...l.revisi, ...(l.draf ? [l.draf] : [])])
  assert.ok(snapshot.length >= 4)
  for (const lap of laporanAwal) {
    const isi = lap.revisi.at(-1) ?? lap.draf!
    assert.equal(lap.id, `lap-${isi.periode.selesai}`)
    assert.deepEqual(
      lap.revisi.map((r) => r.revisi),
      lap.revisi.map((_, i) => i + 1),
    )
  }
  for (const lap of snapshot) {
    for (const p of lap.progres) assert.ok(idProyek.has(p.projectId), `${lap.id} proyek`)
    const item = [...lap.aksi, ...lap.blocker, ...lap.keputusan, ...lap.komitmen]
    for (const i of item) {
      const a = actions.find((x) => x.id === i.id)
      assert.ok(a, `${lap.id} action ${i.id}`)
      assert.equal(i.key, a.key, `${lap.id} ${i.id} kunci`)
      assert.equal(i.proyek, projects.find((p) => p.id === a.projectId)!.singkat, `${lap.id} ${i.id} proyek`)
      assert.equal(i.pic, actorNames[a.picId], `${lap.id} ${i.id} pic`)
    }
    for (const id of [...lap.publikasi.aksi, ...lap.publikasi.blocker, ...lap.publikasi.keputusan]) {
      assert.ok(idAction.has(id), `${lap.id} publikasi ${id}`)
    }
  }
  assert.ok(dataLaporanLive.aksi.every((a) => idAction.has(a.id)))
  assert.equal(dokumen(momTerakhir.id)?.judul, momTerakhir.judul)
})

test("retrospective merujuk orang, proyek, tiket, dan tautan yang ada", () => {
  for (const pekan of pekanRetro) {
    const idKomitmen = new Set(pekan.baseline?.komitmen.map((k) => k.id))
    const tiket = [
      ...(pekan.baseline?.komitmen.flatMap((k) => k.tiket) ?? []),
      ...pekan.perubahan.flatMap((p) => p.tiket),
      ...pekan.blocker.map((b) => b.tiket),
      ...pekan.kontribusi.flatMap((k) => k.tiket),
    ]
    for (const kunci of tiket) {
      assert.match(kunci, /^[A-Z]+-\d+$/, `${pekan.id} tiket ${kunci}`)
      assert.ok(kodeProyek.has(kunci.split("-")[0]!), `${pekan.id} kode ${kunci}`)
    }
    for (const k of pekan.baseline?.komitmen ?? []) {
      assert.ok(idOrang.has(k.picId), `${k.id} pic`)
      if (k.projectId) assert.ok(idProyek.has(k.projectId), `${k.id} proyek`)
    }
    for (const p of pekan.perubahan) {
      assert.ok(idOrang.has(p.picId), `${p.id} pic`)
      if (p.komitmenId) assert.ok(idKomitmen.has(p.komitmenId), `${p.id} komitmen`)
    }
    for (const b of pekan.blocker) {
      assert.ok(idOrang.has(b.picId) && idOrang.has(b.pihakBerikutnyaId), `${b.id} orang`)
    }
    for (const k of pekan.kontribusi) {
      assert.ok(idOrang.has(k.picId), `${k.id} pic`)
      if (k.hasilId) assert.ok(idKomitmen.has(k.hasilId), `${k.id} hasil ${k.hasilId}`)
    }
    for (const k of pekan.kpi) assert.ok(idOrang.has(k.picId), `${k.id} pic`)
    for (const t of pekan.tindakLanjut) assert.ok(idOrang.has(t.pemilikId), `${t.id} pemilik`)
    for (const t of pekan.tautan) assert.equal(periksaHref(t.href), null, `${pekan.id} ${t.href}`)
  }
  const lalu = pekanRetro.find((p) => p.id === "2026-11-23")!
  assert.equal(retroSelesaiPada, waktuPembaruanBaseline(lalu.baseline!))
  assert.equal(pekanTerakhir.mulai, lalu.mulai)
})

test("integrasi merujuk orang dan proyek yang ada dan cocok dengan action", () => {
  for (const i of identitasAwal) {
    if (i.picId) assert.ok(idOrang.has(i.picId), `${i.id} pic`)
  }
  for (const t of tiketAwal) {
    assert.ok(idProyek.has(t.projectId), `${t.key} proyek`)
    const a = kunciAction.get(t.key)
    if (a) {
      assert.equal(t.projectId, a.projectId, `${t.key} proyek`)
      assert.equal(t.judul, a.judul, `${t.key} judul`)
    }
  }
  const idChannel = new Set(channelPumble.map((c) => c.id))
  for (const p of pesanAwal) assert.ok(idChannel.has(p.channelId), `${p.id} channel`)
  for (const [, kunci] of Object.entries(stateIntegrasiAwal.tautanManual)) {
    assert.ok(kunciAction.has(kunci) || kunciTiketJira.has(kunci), `tautan manual ${kunci}`)
  }
})

test("fakta sinkron dan backup sama di ringkasan, integrasi, dan backup", () => {
  const { jira, pumble } = stateIntegrasiAwal.sync
  const dataJira = sumberSinkron.find((s) => s.id === "jira")!
  const dataPumble = sumberSinkron.find((s) => s.id === "pumble")!
  assert.equal(dataJira.berhasilPada, jira.berhasilPada)
  assert.equal(dataPumble.berhasilPada, pumble.berhasilPada)
  assert.equal(jira.cakupan?.jenis, "jira")
  if (jira.cakupan?.jenis === "jira") {
    assert.equal(dataJira.cakupan, `${jira.cakupan.proyekDiambil} proyek, ${jira.cakupan.tiket} tiket`)
  }
  if (pumble.cakupan?.jenis === "pumble") {
    assert.equal(
      dataPumble.cakupan,
      `${pumble.cakupan.channelLengkap} dari ${pumble.cakupan.channelTerpilih} channel standup`,
    )
  }
  assert.equal(dataPumble.state, "parsial")
  assert.equal(pumble.status, "partial")
  assert.equal(jira.status, "success")

  const status = statusBackupEksternal(riwayatBackup, pengaturanBackupAwal.frekuensi, new Date("2026-12-02T02:32:00Z"))
  assert.equal(status.terakhir?.waktu, backupTerakhir.selesaiPada)
  assert.equal(status.terakhir?.checksum, backupTerakhir.checksum)
  assert.equal(status.percobaan?.hasil, "tertunda")
  for (const k of kandidatRestore) {
    for (const berkas of k.paket.manifest.berkas) {
      const id = /^documents\/(d\d+)\//.exec(berkas.path)?.[1]
      if (id) assert.ok(idDokumen.has(id), `${k.id} ${berkas.path}`)
    }
    if (k.ringkasan) {
      assert.ok(idDokumen.has(k.ringkasan.dokumenAsli.id), `${k.id} dokumen`)
      for (const l of k.ringkasan.laporanFinal ? [k.ringkasan.laporanFinal] : []) {
        assert.ok(idLaporanFinal.has(l.id), `${k.id} laporan ${l.id}`)
      }
    }
  }
})

test("semua tautan lintas area mengarah ke rute dan entitas yang ada", () => {
  for (const tampilan of TAMPILAN) assert.equal(periksaHref(hrefTampilan(tampilan)), null)
  for (const { tampilan } of kartuKpi) {
    assert.equal(
      daftarKpi(actions, HARI_INI)[tampilan].length,
      hitungTampilan(actions, HARI_INI)[tampilan],
    )
  }
  assert.equal(periksaHref(hrefRetro(pekanTerakhir.mulai)), null)
  assert.equal(periksaHref(hrefRetro("2026-01-05")), "pekan retro 2026-01-05 tidak ada")
  for (const d of daftarDokumen) {
    for (const ref of [...d.rapatIds, ...d.actionIds]) {
      const tautan = tautanSumber(ref)
      assert.ok(tautan, ref)
      assert.equal(periksaHref(tautan.href), null, ref)
    }
    for (const id of d.rapatIds) {
      assert.equal(tautanSumber(id)?.href, hrefRapat(id), `${d.id} ${id} membuka rapatnya`)
    }
  }
})

const pekanDariId = (id: string) => pekanRetro.find((pekan) => pekan.id === id)!

test("status blocker di Retrospective sama dengan status action dan riwayatnya", () => {
  for (const pekan of pekanRetro) {
    for (const b of pekan.blocker) {
      const a = kunciAction.get(b.tiket)
      if (a) assert.equal(b.statusSaatIni, a.status, `${pekan.id} ${b.tiket}`)
      const terakhir = [...(b.riwayat?.transisi ?? [])].sort((x, y) => x.pada.localeCompare(y.pada)).at(-1)
      if (terakhir) assert.equal(terakhir.status, b.statusSaatIni, `${pekan.id} ${b.tiket} transisi terakhir`)
    }
  }
})

test("SNJ-290 punya satu status dan satu waktu selesai, dan tambahan tidak masuk baseline", () => {
  const a = kunciAction.get("SNJ-290")!
  assert.equal(a.status, "selesai")
  assert.ok(a.selesaiPada)

  const ini = pekanDariId("2026-11-30")
  assert.equal(ini.baseline!.komitmen.find((k) => k.tiket.includes("SNJ-290"))!.selesaiPada, a.selesaiPada)

  const lalu = pekanDariId("2026-11-23")
  assert.equal(lalu.baseline!.komitmen.some((k) => k.tiket.includes("SNJ-290")), false)
  assert.ok(lalu.perubahan.some((p) => p.jenis === "tambahan" && p.tiket.includes("SNJ-290")))
  const blocker = lalu.blocker.find((b) => b.tiket === "SNJ-290")!
  assert.equal(blocker.statusSaatIni, a.status)
  assert.equal(blocker.riwayat!.transisi.at(-1)!.pada, a.selesaiPada)

  for (const revisi of laporanAwal.find((l) => l.id === "lap-2026-11-27")!.revisi) {
    const teks = [revisi.ringkasanEksekutif, revisi.alasanKoreksi, ...revisi.progres.map((p) => p.narasi)].join(" ")
    assert.doesNotMatch(teks, /SNJ-290|duplikat pemasok/, `revisi ${revisi.revisi}`)
  }
})

test("tenggat komitmen yang sama dengan action tidak berbeda antara Retrospective dan Action Tracker", () => {
  const baseline = pekanDariId("2026-11-30").baseline!
  const a = kunciAction.get("SNJ-312")!
  assert.equal(baseline.komitmen.find((k) => k.tiket.includes("SNJ-312"))!.tenggat, a.deadline)
})

test("angka per proyek di laporan sama dengan baseline Retrospective pekan itu", () => {
  const lalu = pekanDariId("2026-11-23")
  const perProyekLalu = pemenuhanPerProyek(lalu, projects)
  const lap = laporanAwal.find((l) => l.id === "lap-2026-11-27")!
  const terakhir = lap.revisi.at(-1)!
  assert.deepEqual(
    terakhir.progres.map((p) => [p.projectId, p.pembilang, p.penyebut]),
    perProyekLalu.map((p) => [p.projectId, p.pembilang, p.penyebut]),
  )
  const total = pemenuhanKomitmen(lalu)
  assert.ok(total.ada)
  assert.equal(
    terakhir.progres.reduce((jumlah, p) => jumlah + p.pembilang, 0),
    total.pembilang,
  )
  for (const revisi of lap.revisi) {
    revisi.progres.forEach((p, i) => {
      assert.equal(p.penyebut, terakhir.progres[i]!.penyebut, `revisi ${revisi.revisi} ${p.projectId} penyebut tetap`)
      assert.ok(p.pembilang <= terakhir.progres[i]!.pembilang, `revisi ${revisi.revisi} ${p.projectId}`)
    })
    const retro = revisi.sumber.find((s) => s.id === "retrospective")!
    assert.equal(retro.disinkronPada, waktuPembaruanBaseline(lalu.baseline!), `revisi ${revisi.revisi} waktu`)
  }

  const ini = pekanDariId("2026-11-30")
  const draf = laporanAwal.find((l) => l.id === "lap-2026-12-04")!.draf!
  assert.deepEqual(
    draf.progres.map((p) => [p.projectId, p.pembilang, p.penyebut]),
    pemenuhanPerProyek(ini, projects).map((p) => [p.projectId, p.pembilang, p.penyebut]),
  )
})

test("angka komitmen Retrospective punya satu waktu pembaruan di Ringkasan, Retrospective, dan laporan", () => {
  assert.equal(retroSelesaiPada, waktuPembaruanBaseline(pekanDariId("2026-11-23").baseline!))
  assert.equal(retroPekanIniPada, waktuPembaruanBaseline(pekanDariId("2026-11-30").baseline!))
  const retro = dataLaporanLive.sumber.find((s) => s.id === "retrospective")!
  assert.equal(retro.disinkronPada, retroPekanIniPada)
  const draf = laporanAwal.find((l) => l.id === "lap-2026-12-04")!.draf!
  assert.equal(draf.sumber.find((s) => s.id === "retrospective")!.disinkronPada, retroPekanIniPada)
})
