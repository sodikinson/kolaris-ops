import * as React from "react"
import { DataState, Notice, ToneBadge } from "@/components/data"
import {
  channelPumble,
  kodeProyek,
  proyekJira,
  remoteIntegrasi,
} from "@/fixtures/integrations"
import type { PersonId } from "@/fixtures/people"
import { formatAngka, formatTanggalJam } from "@/lib/format"
import {
  cocokkanPesan,
  type Kredensial,
  type PengaturanCakupan,
  type PesanPumble,
  type SumberId,
  type TiketJira,
} from "@/lib/integrasi"
import CakupanPanel, { type ItemCakupan } from "./CakupanPanel"
import IdentitasSection from "./IdentitasSection"
import KredensialPanel from "./KredensialPanel"
import PencocokanSection from "./PencocokanSection"
import PesanDialog from "./PesanDialog"
import PratinjauJira from "./PratinjauJira"
import PratinjauPumble from "./PratinjauPumble"
import SumberSection from "./SumberSection"
import TiketDialog from "./TiketDialog"
import { reducer, stateAwal, type Aksi } from "./state"
import { useOnline } from "./useOnline"

const DURASI_SYNC_MS: Record<SumberId, number> = { jira: 1400, pumble: 1800 }

type DialogAktif =
  | { jenis: "tiket"; key: string }
  | { jenis: "pesan"; id: string }

const itemJira: ItemCakupan[] = proyekJira.map((p) => ({
  id: p.id,
  label: `${p.kode} · ${p.nama}`,
  detail: <span className="tabular-nums">{formatAngka(p.jumlahTiket)} tiket</span>,
}))

const itemPumble: ItemCakupan[] = channelPumble.map((c) => ({
  id: c.id,
  label: `#${c.nama}`,
  detail: (
    <>
      <span>{c.privat ? "Privat" : "Publik"}</span>
      {c.balasanTersedia ? null : (
        <ToneBadge tone="warning" dot>
          Reply thread belum bisa diambil
        </ToneBadge>
      )}
    </>
  ),
}))

function useTimerSync(
  id: SumberId,
  berjalan: boolean,
  dispatch: React.Dispatch<Aksi>,
  onlineRef: React.RefObject<boolean>,
) {
  React.useEffect(() => {
    if (!berjalan) return
    const timer = window.setTimeout(
      () => dispatch({ t: "selesai-sync", id, online: onlineRef.current }),
      DURASI_SYNC_MS[id],
    )
    return () => window.clearTimeout(timer)
  }, [id, berjalan, dispatch, onlineRef])
}

export default function IntegrasiPage() {
  const [state, dispatch] = React.useReducer(reducer, stateAwal)
  const online = useOnline()
  const onlineRef = React.useRef(online)
  React.useEffect(() => {
    onlineRef.current = online
  }, [online])

  const [dialog, setDialog] = React.useState<DialogAktif | null>(null)
  const [idTakDikenal, setIdTakDikenal] = React.useState<string | null>(null)
  const pembukaRef = React.useRef<HTMLElement | null>(null)
  const syncRefs = {
    jira: React.useRef<HTMLButtonElement>(null),
    pumble: React.useRef<HTMLButtonElement>(null),
  }
  const tokenRefs = {
    jira: React.useRef<HTMLInputElement>(null),
    pumble: React.useRef<HTMLInputElement>(null),
  }

  const { data } = state
  useTimerSync("jira", data.sync.jira.status === "running", dispatch, onlineRef)
  useTimerSync("pumble", data.sync.pumble.status === "running", dispatch, onlineRef)

  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id")
    if (!id) return
    const key = id.toUpperCase()
    if (stateAwal.data.tiket.some((t) => t.key === key)) {
      setDialog({ jenis: "tiket", key })
    } else if (stateAwal.data.pesan.some((p) => p.id === id)) {
      setDialog({ jenis: "pesan", id })
    } else {
      setIdTakDikenal(id.slice(0, 40))
    }
  }, [])

  const bukaDialog = React.useCallback((berikut: DialogAktif) => {
    pembukaRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setDialog(berikut)
  }, [])
  const bukaTiket = React.useCallback(
    (t: TiketJira) => bukaDialog({ jenis: "tiket", key: t.key }),
    [bukaDialog],
  )
  const bukaPesan = React.useCallback(
    (p: PesanPumble) => bukaDialog({ jenis: "pesan", id: p.id }),
    [bukaDialog],
  )
  const tutupDialog = React.useCallback((buka: boolean) => {
    if (!buka) setDialog(null)
  }, [])
  const fokusKembali = React.useCallback((event: Event) => {
    event.preventDefault()
    const pembuka = pembukaRef.current
    ;(pembuka?.isConnected ? pembuka : document.getElementById("konten"))?.focus()
  }, [])

  const keyTiket = React.useMemo(() => data.tiket.map((t) => t.key), [data.tiket])
  const kecocokan = React.useMemo(
    () => cocokkanPesan(data.pesan, keyTiket, kodeProyek, data.tautanManual),
    [data.pesan, keyTiket, data.tautanManual],
  )

  const ubahPic = React.useCallback(
    (id: string, picId: PersonId) => dispatch({ t: "ubah-pic", id, picId }),
    [],
  )
  const konfirmasiPic = React.useCallback(
    (id: string) => dispatch({ t: "konfirmasi-pic", id }),
    [],
  )

  const kontrol = (id: SumberId) => ({
    sync: data.sync[id],
    online,
    onSync: () => dispatch({ t: "mulai-sync", id }),
    onTutupCatatan: () => {
      dispatch({ t: "catatan", kunci: `sync-${id}`, catatan: null })
      syncRefs[id].current?.focus()
    },
    onPerbaruiToken: () => tokenRefs[id].current?.focus(),
    catatan: state.catatan[`sync-${id}`] ?? null,
    syncRef: syncRefs[id],
  })

  const panel = (id: SumberId, item: ItemCakupan[]) => ({
    panelKiri: (
      <KredensialPanel
        sumber={id}
        kredensial={data.kredensial[id]}
        versiMinimal={remoteIntegrasi.versiMinimal[id]}
        tokenRef={tokenRefs[id]}
        terkunci={data.sync[id].status === "running"}
        online={online}
        onKredensial={(kredensial: Kredensial) =>
          dispatch({ t: "kredensial", id, kredensial })
        }
      />
    ),
    panelKanan: (
      <CakupanPanel
        sumber={id}
        item={item}
        tersimpan={data.cakupan[id]}
        terkunci={data.sync[id].status === "running"}
        onSimpan={(cakupan: PengaturanCakupan) =>
          dispatch({ t: "simpan-cakupan", id, cakupan })
        }
      />
    ),
  })

  const tiketAktif =
    dialog?.jenis === "tiket" ? data.tiket.find((t) => t.key === dialog.key) : undefined
  const pesanTerkait = tiketAktif
    ? kecocokan
        .filter((k) => k.tiketKeys.includes(tiketAktif.key))
        .flatMap((k) => {
          const pesan = data.pesan.find((p) => p.id === k.pesanId)
          return pesan ? [{ pesan, jenis: k.jenis }] : []
        })
    : []
  const pesanAktif =
    dialog?.jenis === "pesan" ? data.pesan.find((p) => p.id === dialog.id) : undefined
  const kecocokanAktif = pesanAktif
    ? kecocokan.find((k) => k.pesanId === pesanAktif.id)
    : undefined

  const waktuAmbil = (id: SumberId) =>
    data.sync[id].berhasilPada
      ? formatTanggalJam(data.sync[id].berhasilPada)
      : "belum pernah diambil"

  return (
    <div className="flex flex-col gap-grid">
      {idTakDikenal ? (
        <Notice
          tone="warning"
          title="Tiket atau pesan tidak ditemukan"
          onDismiss={() => {
            setIdTakDikenal(null)
            document.getElementById("konten")?.focus()
          }}
        >
          Tidak ada tiket Jira atau pesan Pumble dengan id {idTakDikenal}. Pilih
          dari pratinjau di bawah.
        </Notice>
      ) : null}
      {online ? null : (
        <DataState
          kind="offline"
          variant="inline"
          title="Offline."
          description="Sync dan uji koneksi dinonaktifkan sampai koneksi kembali. Data terakhir yang tersimpan tetap ditampilkan."
          detail={`Jira diambil ${waktuAmbil("jira")} · Pumble diambil ${waktuAmbil("pumble")}`}
        />
      )}

      <SumberSection
        id="jira"
        deskripsi="Jira Cloud (asumsi awal; platform diverifikasi saat setup). Hanya membaca: tidak ada yang ditulis kembali ke Jira."
        index={0}
        {...kontrol("jira")}
        {...panel("jira", itemJira)}
        pratinjau={
          <PratinjauJira
            tiket={data.tiket}
            dipilih={data.cakupan.jira.dipilih}
            sync={data.sync.jira}
            online={online}
            onBuka={bukaTiket}
          />
        }
      />

      <SumberSection
        id="pumble"
        deskripsi="Hanya membaca channel standup yang dipilih. Tidak ada pesan yang dikirim, diubah, atau dihapus di Pumble."
        index={1}
        {...kontrol("pumble")}
        {...panel("pumble", itemPumble)}
        pratinjau={
          <PratinjauPumble
            pesan={data.pesan}
            dipilih={data.cakupan.pumble.dipilih}
            sync={data.sync.pumble}
            online={online}
            onBuka={bukaPesan}
          />
        }
      />

      <PencocokanSection
        pesan={data.pesan}
        tiket={data.tiket}
        kecocokan={kecocokan}
        sync={data.sync}
        online={online}
        onBuka={bukaPesan}
        index={2}
      />

      <IdentitasSection
        identitas={state.identitas}
        onUbah={ubahPic}
        onKonfirmasi={konfirmasiPic}
        index={3}
      />

      {tiketAktif ? (
        <TiketDialog
          tiket={tiketAktif}
          pesanTerkait={pesanTerkait}
          onOpenChange={tutupDialog}
          onCloseAutoFocus={fokusKembali}
        />
      ) : null}
      {pesanAktif && kecocokanAktif ? (
        <PesanDialog
          key={pesanAktif.id}
          pesan={pesanAktif}
          semuaPesan={data.pesan}
          kecocokan={kecocokanAktif}
          semuaTiket={data.tiket}
          onHubungkan={(key) =>
            dispatch({ t: "hubungkan", pesanId: pesanAktif.id, key })
          }
          onLepas={() => dispatch({ t: "lepas", pesanId: pesanAktif.id })}
          onOpenChange={tutupDialog}
          onCloseAutoFocus={fokusKembali}
        />
      ) : null}
    </div>
  )
}

