import * as React from "react"
import { HARI_INI, SEKARANG } from "@/fixtures/clock"
import {
  pekanRetro,
  pekanRetroDefault,
  type Baseline,
  type BlockerPekan,
  type FormRetro,
  type Kontribusi,
  type KpiPeran,
  type PerubahanScope,
  type TindakLanjutRetro,
} from "@/fixtures/retro"
import { sumberSinkron } from "@/fixtures/sync"
import {
  kelengkapanStandup,
  konfirmasiAlasan,
  statusPekan,
  tandaiSelesai,
  type StatusPekan,
} from "@/lib/retro"
import { labelRentang } from "@/lib/tanggal"
import BaselineSection from "./BaselineSection"
import BlockerSection from "./BlockerSection"
import KontribusiSection from "./KontribusiSection"
import PekanBar from "./PekanBar"
import PemenuhanCard from "./PemenuhanCard"
import PerubahanScopeSection from "./PerubahanScopeSection"
import RetroForm from "./RetroForm"
import TindakLanjutSection from "./TindakLanjutSection"

const jira = sumberSinkron.find((sumber) => sumber.id === "jira")
const pumble = sumberSinkron.find((sumber) => sumber.id === "pumble")!

const statusPerPekan = Object.fromEntries(
  pekanRetro.map((pekan) => [pekan.id, statusPekan(pekan, HARI_INI)]),
) as Record<string, StatusPekan>

const waktuSumber = (() => {
  const waktu = [jira?.berhasilPada, pumble.berhasilPada]
  if (waktu.some((nilai) => !nilai)) return null
  return waktu.map(String).sort()[0]!
})()

function pekanDariId(id: string | null) {
  return pekanRetro.find((pekan) => pekan.id === id)
}

function pekanDariKomitmen(id: string) {
  return pekanRetro.find((pekan) =>
    pekan.baseline?.komitmen.some((komitmen) => komitmen.id === id),
  )
}

function ubahUrl(id: string) {
  const url = new URL(window.location.href)
  if (id === pekanRetroDefault) url.searchParams.delete("minggu")
  else url.searchParams.set("minggu", id)
  url.searchParams.delete("id")
  window.history.replaceState(null, "", url)
}

export default function RetrospectiveApp() {
  const [mingguId, setMingguId] = React.useState(pekanRetroDefault)
  const [bukaId, setBukaId] = React.useState<string | null>(null)
  const [baselineLokal, setBaselineLokal] = React.useState<Record<string, Baseline>>({})
  const [perubahanLokal, setPerubahanLokal] = React.useState<Record<string, PerubahanScope[]>>({})
  const [tindakLokal, setTindakLokal] = React.useState<Record<string, TindakLanjutRetro[]>>({})
  const [blockerLokal, setBlockerLokal] = React.useState<Record<string, BlockerPekan[]>>({})
  const [kontribusiLokal, setKontribusiLokal] = React.useState<Record<string, Kontribusi[]>>({})
  const [kpiLokal, setKpiLokal] = React.useState<Record<string, KpiPeran[]>>({})
  const [draf, setDraf] = React.useState<Record<string, FormRetro>>({})
  const [simpanan, setSimpanan] = React.useState<Record<string, { form: FormRetro; pada: string }>>({})

  React.useEffect(() => {
    const parameter = new URLSearchParams(window.location.search)
    const id = parameter.get("id")
    const dariId = id ? pekanDariKomitmen(id) : undefined
    const pekan = dariId ?? pekanDariId(parameter.get("minggu"))
    if (pekan) setMingguId(pekan.id)
    if (id && dariId) setBukaId(id)
  }, [])

  const review = pekanDariId(mingguId) ?? pekanRetro[0]!
  const baseline = baselineLokal[review.id] ?? review.baseline
  const perubahan = perubahanLokal[review.id] ?? review.perubahan
  const tindakLanjut = tindakLokal[review.id] ?? review.tindakLanjut
  const blocker = blockerLokal[review.id] ?? review.blocker
  const kontribusi = kontribusiLokal[review.id] ?? review.kontribusi
  const kpi = kpiLokal[review.id] ?? review.kpi
  const formTersimpan = simpanan[review.id]?.form ?? review.form
  const disimpanPada = simpanan[review.id]?.pada ?? review.formDisimpanPada
  const formAktif = draf[review.id] ?? formTersimpan
  const status = statusPerPekan[review.id]!
  const kelengkapan = kelengkapanStandup(pumble, review, HARI_INI)
  const hariIni = HARI_INI
  const reviewAktif = React.useMemo(
    () => ({ ...review, baseline, perubahan, tindakLanjut, blocker, kontribusi, kpi }),
    [review, baseline, perubahan, tindakLanjut, blocker, kontribusi, kpi],
  )
  const onBukaTerpakai = React.useCallback(() => setBukaId(null), [])

  return (
    <div className="flex flex-col gap-grid">
      <PekanBar
        daftar={pekanRetro}
        terpilih={review}
        statusPerPekan={statusPerPekan}
        sekarang={SEKARANG}
        onPilih={(id) => {
          setMingguId(id)
          ubahUrl(id)
        }}
      />
      <PemenuhanCard
        key={`pemenuhan-${review.id}`}
        review={review}
        baseline={baseline}
        perubahan={perubahan}
        status={status}
        index={0}
      />
      <BaselineSection
        key={`baseline-${review.id}`}
        review={review}
        baseline={baseline}
        perubahan={perubahan}
        status={status}
        hariIni={hariIni}
        sekarang={SEKARANG}
        bukaId={bukaId}
        onBukaTerpakai={onBukaTerpakai}
        onRekam={(baru) => setBaselineLokal((nilai) => ({ ...nilai, [review.id]: baru }))}
        onKonfirmasiSelesai={(komitmenId) =>
          baseline &&
          setBaselineLokal((nilai) => ({
            ...nilai,
            [review.id]: tandaiSelesai(baseline, komitmenId, SEKARANG.toISOString()),
          }))
        }
        index={1}
      />
      <PerubahanScopeSection
        key={`scope-${review.id}`}
        review={review}
        baseline={baseline}
        perubahan={perubahan}
        sekarang={SEKARANG}
        onKonfirmasiAlasan={(perubahanId, alasan) =>
          setPerubahanLokal((nilai) => ({
            ...nilai,
            [review.id]: konfirmasiAlasan(perubahan, perubahanId, alasan, SEKARANG.toISOString()),
          }))
        }
        onCatat={(daftar) => setPerubahanLokal((nilai) => ({ ...nilai, [review.id]: daftar }))}
        index={2}
      />
      <BlockerSection
        key={`blocker-${review.id}`}
        review={reviewAktif}
        sekarang={SEKARANG}
        kelengkapan={kelengkapan}
        waktuSumber={waktuSumber}
        onUbah={(daftar) => setBlockerLokal((nilai) => ({ ...nilai, [review.id]: daftar }))}
        index={2}
      />
      <KontribusiSection
        key={`kontribusi-${review.id}`}
        review={reviewAktif}
        kelengkapan={kelengkapan}
        cakupan={pumble.cakupan}
        catatan={pumble.catatan}
        waktuSumber={pumble.berhasilPada}
        sekarang={SEKARANG}
        onUbahKontribusi={(daftar) => setKontribusiLokal((nilai) => ({ ...nilai, [review.id]: daftar }))}
        onUbahKpi={(daftar) => setKpiLokal((nilai) => ({ ...nilai, [review.id]: daftar }))}
        index={2}
      />
      <TindakLanjutSection
        key={`tindak-${review.id}`}
        review={reviewAktif}
        hariIni={hariIni}
        sekarang={SEKARANG}
        onUbah={(daftar) => setTindakLokal((nilai) => ({ ...nilai, [review.id]: daftar }))}
        index={2}
      />
      <RetroForm
        key={`form-${review.id}`}
        rentang={labelRentang(review.mulai, review.selesai)}
        nilai={formAktif}
        tersimpan={formTersimpan}
        disimpanPada={disimpanPada}
        sekarang={SEKARANG}
        onUbah={(nilai) => setDraf((semua) => ({ ...semua, [review.id]: nilai }))}
        onSimpan={() =>
          setSimpanan((semua) => ({
            ...semua,
            [review.id]: { form: formAktif, pada: SEKARANG.toISOString() },
          }))
        }
        index={2}
      />
    </div>
  )
}
