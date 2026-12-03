import assert from "node:assert/strict"
import { test } from "node:test"
import {
  actions,
  isTerlambat as isTerlambatFixture,
  ringkasanAction,
  type ActionItem,
} from "../fixtures/actions.ts"
import { HARI_INI, SEKARANG } from "../fixtures/clock.ts"
import { people } from "../fixtures/people.ts"
import { projects } from "../fixtures/projects.ts"
import { GalatApi } from "./api.ts"
import {
  adaGalat,
  arsipkan,
  bukaKembali,
  buatAction as buatActionDengan,
  draftDari,
  draftKosong,
  filterRentangFollowUp,
  filterTampilan,
  gagalDari,
  gantiItem,
  hitungTampilan,
  hrefSumber,
  idBerikut,
  inputDari,
  isTampilan,
  isTerlambat,
  namaAktor,
  namaProyek,
  namaSingkat,
  rentangHariIni,
  rentangMingguIni,
  rentangTerbalik,
  simpanEdit as simpanEditDengan,
  tandaiSelesai,
  teksCari,
  teksSumber,
  tampilanItem,
  validasiDraft as validasiDraftDengan,
  TAMPILAN,
  type DraftAction,
} from "./actions.ts"

const PILIHAN = { orang: people, proyek: projects }

const validasiDraft = (
  draft: DraftAction,
  konteks: Omit<Parameters<typeof validasiDraftDengan>[1], "pilihan">,
) => validasiDraftDengan(draft, { ...konteks, pilihan: PILIHAN })

const buatAction = (
  ...argumen: Parameters<typeof buatActionDengan> extends [...infer A, unknown]
    ? A
    : never
) => buatActionDengan(...argumen, PILIHAN)

const simpanEdit = (
  ...argumen: Parameters<typeof simpanEditDengan> extends [...infer A, unknown]
    ? A
    : never
) => simpanEditDengan(...argumen, PILIHAN)

const RABU = "2026-12-02"
const KAMIS = "2026-12-03"

const ambil = (id: string): ActionItem => {
  const item = actions.find((a) => a.id === id)
  assert.ok(item, id)
  return item
}

const ids = (items: readonly { id: string }[]) => items.map((a) => a.id)

const draftSah = (): DraftAction => ({
  ...draftKosong(RABU),
  judul: "Siapkan bahan weekly Holding",
  projectId: "atlas",
  picId: "sekar",
  nextActorId: "sekar",
  deadline: "2026-12-04",
})

test("action berdeadline Jumat dan follow-up Rabu muncul di follow-up hari ini pada Rabu", () => {
  const dasar = ambil("a02")
  const jumat = {
    ...dasar,
    followUp: "2026-12-02",
    deadline: "2026-12-04",
    status: "berjalan" as const,
  }

  assert.ok(
    ids(filterTampilan([jumat], "follow-up-hari-ini", RABU)).includes(jumat.id),
  )
  assert.deepEqual(filterTampilan([jumat], "follow-up-hari-ini", KAMIS), [])
  assert.deepEqual(
    filterTampilan([jumat], "follow-up-hari-ini", "2026-12-01"),
    [],
  )
})

test("follow-up yang sudah lewat pindah dari follow-up hari ini ke terlambat", () => {
  const item = ambil("a01")
  assert.equal(item.followUp, RABU)
  assert.equal(isTerlambat(item, RABU), false)
  assert.equal(isTerlambat(item, KAMIS), true)
  assert.deepEqual(ids(filterTampilan([item], "terlambat", KAMIS)), ["a01"])
})

test("menunggu keputusan Ari memuat action milik PIC lain", () => {
  const menungguAri = filterTampilan(actions, "menunggu-ari", RABU)
  assert.deepEqual(ids(menungguAri), ["a01", "a09", "a14", "a18"])
  assert.ok(menungguAri.every((item) => item.nextActorId === "ari"))
  assert.ok(menungguAri.every((item) => (item.picId as string) !== "ari"))
  assert.deepEqual([...new Set(menungguAri.map((item) => item.picId))].sort(), [
    "bagas",
    "laksmi",
    "sekar",
  ])
})

test("menunggu PIC lain berarti status Menunggu dengan pihak berikutnya bukan Ari dan bukan PIC", () => {
  assert.deepEqual(ids(filterTampilan(actions, "menunggu-pic-lain", RABU)), [
    "a06",
    "a21",
    "a24",
  ])
  const sendiri = { ...ambil("a06"), nextActorId: "laksmi" as const }
  assert.deepEqual(filterTampilan([sendiri], "menunggu-pic-lain", RABU), [])
})

test("tampilan fixture memberi angka ringkasan yang dipakai Ringkasan", () => {
  const hitung = hitungTampilan(actions, HARI_INI)
  assert.equal(hitung["menunggu-ari"], 4)
  assert.equal(hitung["follow-up-hari-ini"], 6)
  assert.equal(hitung.terlambat, 4)
  assert.equal(hitung["menunggu-pic-lain"], 3)
  assert.equal(hitung["untuk-holding"], 7)
  assert.deepEqual([hitung.aktif, hitung.selesai, hitung.arsip], [20, 2, 2])
})

test("selesai dan arsip tidak muncul di tampilan aktif dan saling lepas", () => {
  const aktifIds = new Set(ids(filterTampilan(actions, "aktif", RABU)))
  const selesai = filterTampilan(actions, "selesai", RABU)
  const arsip = filterTampilan(actions, "arsip", RABU)
  assert.deepEqual(ids(selesai), ["a05", "a17"])
  assert.deepEqual(ids(arsip), ["a12", "a23"])
  for (const item of [...selesai, ...arsip])
    assert.equal(aktifIds.has(item.id), false, item.id)
  assert.equal(aktifIds.size + selesai.length + arsip.length, actions.length)
  for (const tampilan of [
    "follow-up-hari-ini",
    "terlambat",
    "menunggu-ari",
    "menunggu-pic-lain",
    "untuk-holding",
  ] as const) {
    const dalam = filterTampilan(actions, tampilan, RABU)
    assert.ok(
      dalam.every((item) => aktifIds.has(item.id)),
      tampilan,
    )
  }
})

test("tampilanItem menunjuk tampilan tempat action berada", () => {
  assert.equal(tampilanItem(ambil("a01")), "aktif")
  assert.equal(tampilanItem(ambil("a05")), "selesai")
  assert.equal(tampilanItem(ambil("a12")), "arsip")
  for (const item of actions) {
    assert.ok(
      ids(filterTampilan([item], tampilanItem(item), RABU)).includes(item.id),
      item.id,
    )
  }
})

test("isTampilan menerima kedelapan tampilan dan menolak nilai lain", () => {
  assert.equal(TAMPILAN.length, 8)
  for (const tampilan of TAMPILAN) assert.equal(isTampilan(tampilan), true)
  assert.equal(isTampilan("semua"), false)
  assert.equal(isTampilan(null), false)
  assert.equal(isTampilan(""), false)
})

test("rentang follow-up inklusif, bisa terbuka sebelah, dan terbalik tidak menghasilkan apa pun", () => {
  const semua = filterTampilan(actions, "aktif", RABU)
  const hariIni = filterRentangFollowUp(semua, rentangHariIni(RABU))
  assert.ok(hariIni.length > 0)
  assert.ok(hariIni.every((item) => item.followUp === RABU))

  const antara = filterRentangFollowUp(semua, {
    dari: "2026-12-02",
    sampai: "2026-12-03",
  })
  assert.ok(antara.some((item) => item.followUp === "2026-12-02"))
  assert.ok(antara.some((item) => item.followUp === "2026-12-03"))
  assert.ok(
    antara.every(
      (item) => item.followUp >= "2026-12-02" && item.followUp <= "2026-12-03",
    ),
  )

  const mulaiSaja = filterRentangFollowUp(semua, {
    dari: "2026-12-08",
    sampai: null,
  })
  assert.ok(mulaiSaja.every((item) => item.followUp >= "2026-12-08"))
  const akhirSaja = filterRentangFollowUp(semua, {
    dari: null,
    sampai: "2026-11-30",
  })
  assert.ok(akhirSaja.every((item) => item.followUp <= "2026-11-30"))
  assert.equal(
    filterRentangFollowUp(semua, { dari: null, sampai: null }).length,
    semua.length,
  )

  const terbalik = { dari: "2026-12-05", sampai: "2026-12-01" }
  assert.equal(rentangTerbalik(terbalik), true)
  assert.deepEqual(filterRentangFollowUp(semua, terbalik), [])
  assert.equal(
    rentangTerbalik({ dari: "2026-12-05", sampai: "2026-12-05" }),
    false,
  )
})

test("rentang minggu ini untuk Rabu 2 Des adalah Senin 30 Nov sampai Minggu 6 Des", () => {
  assert.deepEqual(rentangMingguIni(RABU), {
    dari: "2026-11-30",
    sampai: "2026-12-06",
  })
  assert.deepEqual(rentangMingguIni("2026-11-30"), {
    dari: "2026-11-30",
    sampai: "2026-12-06",
  })
  assert.deepEqual(rentangMingguIni("2026-12-06"), {
    dari: "2026-11-30",
    sampai: "2026-12-06",
  })
  const pekan = filterRentangFollowUp(
    filterTampilan(actions, "aktif", RABU),
    rentangMingguIni(RABU),
  )
  assert.ok(ids(pekan).includes("a08"))
})

test("menandai selesai wajib berhasil, menyimpan waktu dan hasil, dan mengeluarkan action dari tampilan aktif", () => {
  const sebelum = ambil("a01")
  const hasil = tandaiSelesai(
    sebelum,
    "  Skema 70/30 disetujui dan kontrak ditandatangani.  ",
    SEKARANG,
  )
  assert.ok(hasil.ok)

  const sesudah = hasil.item
  assert.equal(sesudah.status, "selesai")
  assert.equal(sesudah.selesaiPada, "2026-12-02T02:32:00.000Z")
  assert.equal(
    sesudah.hasil,
    "Skema 70/30 disetujui dan kontrak ditandatangani.",
  )
  assert.deepEqual(
    sesudah.riwayat?.map((peristiwa) => peristiwa.jenis),
    ["dibuat", "diubah", "selesai"],
  )
  assert.equal(sesudah.riwayat?.at(-1)?.catatan, sesudah.hasil)
  assert.deepEqual(sesudah.riwayat?.slice(0, 2), sebelum.riwayat)

  const daftar = gantiItem(actions, sesudah)
  for (const tampilan of [
    "aktif",
    "follow-up-hari-ini",
    "menunggu-ari",
    "untuk-holding",
  ] as const) {
    assert.equal(
      ids(filterTampilan(daftar, tampilan, RABU)).includes("a01"),
      false,
      tampilan,
    )
  }
  assert.ok(ids(filterTampilan(daftar, "selesai", RABU)).includes("a01"))

  const sebelumHitung = hitungTampilan(actions, RABU)
  const sesudahHitung = hitungTampilan(daftar, RABU)
  assert.equal(sesudahHitung.aktif, sebelumHitung.aktif - 1)
  assert.equal(sesudahHitung.selesai, sebelumHitung.selesai + 1)
  assert.equal(sesudahHitung["menunggu-ari"], sebelumHitung["menunggu-ari"] - 1)
})

test("menandai selesai tanpa hasil ditolak dan tidak mengubah action", () => {
  const item = ambil("a02")
  for (const kosong of ["", "   ", "\n\t"]) {
    const hasil = tandaiSelesai(item, kosong, SEKARANG)
    assert.equal(hasil.ok, false)
    assert.equal(hasil.ok === false && hasil.pesan, "Hasil wajib diisi.")
  }
  assert.equal(item.status, "berjalan")
  assert.equal(tandaiSelesai(ambil("a05"), "ulang", SEKARANG).ok, false)
  assert.equal(tandaiSelesai(ambil("a12"), "ulang", SEKARANG).ok, false)
})

test("action selesai bisa dibuka kembali dan riwayat serta hasil lamanya tetap terbaca", () => {
  const selesai = tandaiSelesai(
    ambil("a02"),
    "Uji beban lulus di 500 pengguna.",
    SEKARANG,
  )
  assert.ok(selesai.ok)

  const dibuka = bukaKembali(selesai.item, SEKARANG)
  assert.ok(dibuka.ok)
  assert.equal(dibuka.item.status, "terbuka")
  assert.equal(dibuka.item.selesaiPada, null)
  assert.equal(dibuka.item.hasil, null)
  assert.deepEqual(
    dibuka.item.riwayat?.map((peristiwa) => peristiwa.jenis),
    ["dibuat", "selesai", "dibuka-kembali"],
  )
  assert.equal(
    dibuka.item.riwayat?.at(-1)?.catatan,
    "Hasil sebelumnya: Uji beban lulus di 500 pengguna.",
  )

  const daftar = gantiItem(actions, dibuka.item)
  assert.ok(ids(filterTampilan(daftar, "aktif", RABU)).includes("a02"))
  assert.equal(
    ids(filterTampilan(daftar, "selesai", RABU)).includes("a02"),
    false,
  )

  assert.equal(bukaKembali(ambil("a01"), SEKARANG).ok, false)
})

test("arsip mengeluarkan action dari semua tampilan kecuali arsip dan bisa dibuka kembali", () => {
  const selesai = ambil("a05")
  const diarsip = arsipkan(selesai, SEKARANG)
  assert.ok(diarsip.ok)
  assert.equal(diarsip.item.diarsipkan, true)
  assert.equal(diarsip.item.status, "selesai")
  assert.equal(diarsip.item.riwayat?.at(-1)?.jenis, "diarsipkan")

  let daftar = gantiItem(actions, diarsip.item)
  assert.equal(
    ids(filterTampilan(daftar, "selesai", RABU)).includes("a05"),
    false,
  )
  assert.ok(ids(filterTampilan(daftar, "arsip", RABU)).includes("a05"))
  assert.equal(arsipkan(diarsip.item, SEKARANG).ok, false)

  const dikeluarkan = bukaKembali(diarsip.item, SEKARANG)
  assert.ok(dikeluarkan.ok)
  assert.equal(dikeluarkan.item.diarsipkan, false)
  assert.equal(dikeluarkan.item.status, "selesai")
  assert.equal(dikeluarkan.item.hasil, selesai.hasil)
  daftar = gantiItem(daftar, dikeluarkan.item)
  assert.ok(ids(filterTampilan(daftar, "selesai", RABU)).includes("a05"))

  const aktifDiarsip = arsipkan(ambil("a03"), SEKARANG)
  assert.ok(aktifDiarsip.ok)
  const daftarAktif = gantiItem(actions, aktifDiarsip.item)
  assert.equal(
    ids(filterTampilan(daftarAktif, "aktif", RABU)).includes("a03"),
    false,
  )
  assert.equal(isTerlambat(aktifDiarsip.item, "2027-01-01"), false)
})

test("validasi: judul wajib, tepat satu PIC, tanggal harus valid", () => {
  const kosong = validasiDraft(draftKosong(RABU), { today: RABU })
  assert.ok(adaGalat(kosong))
  assert.deepEqual(Object.keys(kosong.galat).sort(), [
    "deadline",
    "judul",
    "nextActorId",
    "picId",
    "projectId",
  ])

  const sah = validasiDraft(draftSah(), { today: RABU })
  assert.equal(adaGalat(sah), false)
  assert.deepEqual(sah.peringatan, [])

  assert.ok(
    validasiDraft({ ...draftSah(), judul: "   " }, { today: RABU }).galat.judul,
  )
  assert.ok(
    validasiDraft({ ...draftSah(), picId: "" }, { today: RABU }).galat.picId,
  )
  assert.ok(
    validasiDraft({ ...draftSah(), picId: "ari" }, { today: RABU }).galat.picId,
  )
  assert.ok(
    validasiDraft({ ...draftSah(), picId: "sekar,bagas" }, { today: RABU })
      .galat.picId,
  )
  assert.equal(
    validasiDraft({ ...draftSah(), nextActorId: "ari" }, { today: RABU }).galat
      .nextActorId,
    undefined,
  )
  assert.ok(
    validasiDraft(
      { ...draftSah(), nextActorId: "pihak-asing" },
      { today: RABU },
    ).galat.nextActorId,
  )
  assert.ok(
    validasiDraft({ ...draftSah(), projectId: "tidak-ada" }, { today: RABU })
      .galat.projectId,
  )

  assert.equal(
    validasiDraft({ ...draftSah(), followUp: "" }, { today: RABU }).galat
      .followUp,
    "Tanggal follow-up wajib diisi.",
  )
  assert.equal(
    validasiDraft({ ...draftSah(), followUp: "2026-02-30" }, { today: RABU })
      .galat.followUp,
    "Tanggal follow-up tidak valid.",
  )
  assert.equal(
    validasiDraft({ ...draftSah(), deadline: "04/12/2026" }, { today: RABU })
      .galat.deadline,
    "Deadline hasil tidak valid.",
  )
})

test("follow-up setelah deadline menjadi peringatan, bukan penghalang", () => {
  const draft = {
    ...draftSah(),
    followUp: "2026-12-07",
    deadline: "2026-12-04",
  }
  const validasi = validasiDraft(draft, { today: RABU })
  assert.equal(adaGalat(validasi), false)
  assert.equal(validasi.peringatan.length, 1)
  assert.match(validasi.peringatan[0]!, /setelah deadline/)

  const hasil = buatAction(draft, actions, SEKARANG, RABU)
  assert.ok(hasil.ok)
  assert.equal(hasil.peringatan.length, 1)
  assert.equal(hasil.item.followUp, "2026-12-07")
})

test("follow-up yang sudah lewat memberi peringatan terlambat", () => {
  const draft = { ...draftSah(), followUp: "2026-11-30" }
  const validasi = validasiDraft(draft, { today: RABU })
  assert.equal(adaGalat(validasi), false)
  assert.match(validasi.peringatan.join(" "), /langsung tampil Terlambat/)
})

test("status Selesai tidak bisa dipilih lewat form; hanya Tandai selesai yang menyimpan hasil", () => {
  const draft = { ...draftSah(), status: "selesai" as const }
  assert.ok(validasiDraft(draft, { today: RABU }).galat.status)
  assert.equal(
    validasiDraft(draft, { today: RABU, statusAwal: "selesai" }).galat.status,
    undefined,
  )

  const aktif = ambil("a02")
  const hasil = simpanEdit(
    aktif,
    { ...draftDari(aktif), status: "selesai" },
    SEKARANG,
    RABU,
  )
  assert.equal(hasil.ok, false)
})

test("sumber: tiket berformat kunci, baris kosong ditolak, tiket dinormalkan", () => {
  const buruk = validasiDraft(
    {
      ...draftSah(),
      daftarSumber: [
        { jenis: "tiket", label: "atlas 118" },
        { jenis: "standup", label: "  " },
        {
          jenis: "dokumen",
          label: "MoM Briefing Senin 30 Nov 2026",
          ref: "d01",
        },
      ],
    },
    { today: RABU },
  )
  assert.deepEqual(Object.keys(buruk.galatSumber), ["0", "1"])

  const hasil = buatAction(
    {
      ...draftSah(),
      daftarSumber: [
        { jenis: "standup", label: " Standup Pumble 2 Des " },
        { jenis: "tiket", label: " atl-131 " },
        { jenis: "tiket", label: "ATL-132" },
      ],
    },
    actions,
    SEKARANG,
    RABU,
  )
  assert.ok(hasil.ok)
  assert.equal(hasil.item.key, "ATL-131")
  assert.deepEqual(
    hasil.item.daftarSumber?.map((sumber) => sumber.label),
    ["Standup Pumble 2 Des", "ATL-131", "ATL-132"],
  )
  assert.equal(
    hasil.item.sumber,
    "Standup Pumble 2 Des, Jira ATL-131, Jira ATL-132",
  )
  assert.equal(teksCari(hasil.item), `${hasil.item.judul} ATL-131 ATL-132`)
})

test("action baru: id berurutan, kunci lokal tanpa tiket, riwayat dibuat, tidak aktif di arsip", () => {
  assert.equal(idBerikut(actions), "a25")
  assert.equal(idBerikut([]), "a01")

  const hasil = buatAction(
    { ...draftSah(), pertanyaan: "  ", holding: true },
    actions,
    SEKARANG,
    RABU,
  )
  assert.ok(hasil.ok)
  const item = hasil.item
  assert.equal(item.id, "a25")
  assert.equal(item.key, "ACT-025")
  assert.equal(item.pertanyaan, null)
  assert.equal(item.sumber, "Dicatat manual")
  assert.equal(item.diarsipkan, false)
  assert.deepEqual(item.riwayat, [
    { jenis: "dibuat", pada: "2026-12-02T02:32:00.000Z", catatan: null },
  ])

  const daftar = [...actions, item]
  assert.ok(
    ids(filterTampilan(daftar, "follow-up-hari-ini", RABU)).includes("a25"),
  )
  assert.ok(ids(filterTampilan(daftar, "untuk-holding", RABU)).includes("a25"))
  assert.equal(idBerikut(daftar), "a26")

  const gagal = buatAction(
    { ...draftSah(), judul: "" },
    actions,
    SEKARANG,
    RABU,
  )
  assert.equal(gagal.ok, false)
  assert.ok(gagal.ok === false && gagal.galat?.judul)
})

test("edit menyimpan perubahan, mencatat riwayat, dan tidak mengubah id, kunci, atau riwayat lama", () => {
  const sebelum = ambil("a04")
  const draft = {
    ...draftDari(sebelum),
    status: "berjalan" as const,
    followUp: "2026-12-03",
    pertanyaan: "  ",
  }
  const hasil = simpanEdit(sebelum, draft, SEKARANG, RABU)
  assert.ok(hasil.ok)
  const sesudah = hasil.item

  assert.equal(sesudah.id, sebelum.id)
  assert.equal(sesudah.key, sebelum.key)
  assert.equal(sesudah.status, "berjalan")
  assert.equal(sesudah.pertanyaan, null)
  assert.equal(sesudah.sumber, sebelum.sumber)
  assert.deepEqual(sesudah.riwayat?.slice(0, -1), sebelum.riwayat)
  assert.deepEqual(sesudah.riwayat?.at(-1), {
    jenis: "diubah",
    pada: "2026-12-02T02:32:00.000Z",
    catatan: "Diubah: status, follow-up, pertanyaan",
  })
  assert.equal(sebelum.status, "blocked")
})

test("edit tanpa perubahan tidak menambah riwayat; edit yang tidak valid atau di arsip ditolak", () => {
  const item = ambil("a07")
  const sama = simpanEdit(item, draftDari(item), SEKARANG, RABU)
  assert.ok(sama.ok)
  assert.equal(sama.item, item)

  const tanpaJudul = simpanEdit(
    item,
    { ...draftDari(item), judul: "" },
    SEKARANG,
    RABU,
  )
  assert.equal(tanpaJudul.ok, false)

  const arsip = ambil("a12")
  assert.equal(simpanEdit(arsip, draftDari(arsip), SEKARANG, RABU).ok, false)
})

test("edit sumber memperbarui string sumber; tanpa perubahan sumber, string lama dipertahankan", () => {
  const item = ambil("a01")
  const dengan = simpanEdit(
    item,
    {
      ...draftDari(item),
      daftarSumber: [
        ...draftDari(item).daftarSumber,
        { jenis: "meeting", label: "Weekly Holding 4 Des" },
      ],
    },
    SEKARANG,
    RABU,
  )
  assert.ok(dengan.ok)
  assert.equal(
    dengan.item.sumber,
    "Jira ATL-118, Standup Pumble 30 Nov, Weekly Holding 4 Des",
  )
  assert.equal(dengan.item.riwayat?.at(-1)?.catatan, "Diubah: sumber")

  const lama: ActionItem = { ...item, daftarSumber: undefined }
  const judulSaja = simpanEdit(
    lama,
    { ...draftDari(lama), judul: "Judul baru" },
    SEKARANG,
    RABU,
  )
  assert.ok(judulSaja.ok)
  assert.equal(judulSaja.item.sumber, item.sumber)
  assert.equal(teksSumber(lama), item.sumber)
})

test("edit sumber: kunci mengikuti tiket yang disimpan, tetap bila tiketnya masih ada", () => {
  const item = ambil("a01")
  const ganti = simpanEdit(
    item,
    { ...draftDari(item), daftarSumber: [{ jenis: "tiket", label: " atl-999 " }] },
    SEKARANG,
    RABU,
  )
  assert.ok(ganti.ok)
  assert.equal(ganti.item.key, "ATL-999")
  assert.equal(ganti.item.sumber, "Jira ATL-999")
  assert.ok(!teksCari(ganti.item).includes("ATL-118"))
  assert.ok(teksCari(ganti.item).includes("ATL-999"))

  const tambah = simpanEdit(
    item,
    {
      ...draftDari(item),
      daftarSumber: [
        ...draftDari(item).daftarSumber,
        { jenis: "tiket", label: "ATL-300" },
      ],
    },
    SEKARANG,
    RABU,
  )
  assert.ok(tambah.ok)
  assert.equal(tambah.item.key, "ATL-118")

  const tanpaTiket = simpanEdit(
    item,
    {
      ...draftDari(item),
      daftarSumber: [{ jenis: "standup", label: "Standup Pumble 2 Des" }],
    },
    SEKARANG,
    RABU,
  )
  assert.ok(tanpaTiket.ok)
  assert.equal(tanpaTiket.item.key, "ACT-001")
  assert.equal(tanpaTiket.item.id, "a01")

  const lokal = { ...item, key: "ACT-030", daftarSumber: [] }
  const tiketBaru = simpanEdit(
    lokal,
    {
      ...draftDari(lokal),
      daftarSumber: [{ jenis: "tiket", label: "ATL-300" }],
    },
    SEKARANG,
    RABU,
  )
  assert.ok(tiketBaru.ok)
  assert.equal(tiketBaru.item.key, "ACT-030")
})

test("edit sumber: rujukan dokumen dilepas bila label diubah, dipertahankan bila label sama", () => {
  const dasar = ambil("a03")
  const item: ActionItem = {
    ...dasar,
    daftarSumber: [
      ...(dasar.daftarSumber ?? []),
      { jenis: "dokumen", label: "MoM Briefing Senin 30 Nov", ref: "d01" },
    ],
  }
  const draft = draftDari(item)
  const indeks = draft.daftarSumber.findIndex((sumber) => sumber.ref === "d01")
  assert.ok(indeks >= 0)

  const diubah = simpanEdit(
    item,
    {
      ...draft,
      daftarSumber: draft.daftarSumber.map((sumber, i) =>
        i === indeks ? { ...sumber, label: "Catatan pribadi Ari" } : sumber,
      ),
    },
    SEKARANG,
    RABU,
  )
  assert.ok(diubah.ok)
  const sesudah = diubah.item.daftarSumber?.[indeks]
  assert.equal(sesudah?.label, "Catatan pribadi Ari")
  assert.equal(sesudah?.ref, undefined)
  assert.equal(hrefSumber(sesudah!), null)

  const sama = simpanEdit(
    item,
    { ...draft, judul: "Judul lain" },
    SEKARANG,
    RABU,
  )
  assert.ok(sama.ok)
  assert.equal(sama.item.daftarSumber?.[indeks]?.ref, "d01")
  assert.equal(hrefSumber(sama.item.daftarSumber![indeks]!), "/dokumen?id=d01")
})

test("namaSingkat: nama depan dan inisial nama belakang; satu kata tetap", () => {
  assert.equal(namaSingkat("Sekar Wulandari"), "Sekar W.")
  assert.equal(namaSingkat("Ari"), "Ari")
  assert.equal(namaSingkat("Nirmala Kusumo"), "Nirmala K.")
})

test("fixture: setiap action punya sumber terstruktur dan riwayat berurutan; selesai punya waktu dan hasil", () => {
  for (const item of actions) {
    assert.ok(item.daftarSumber && item.daftarSumber.length > 0, item.id)
    assert.equal(item.daftarSumber[0]?.label, item.key, item.id)
    assert.ok(item.sumber.includes(item.key), item.id)
    assert.equal(item.riwayat?.[0]?.jenis, "dibuat", item.id)
    const waktu = item.riwayat?.map((peristiwa) => peristiwa.pada) ?? []
    assert.deepEqual([...waktu].sort(), waktu, item.id)
    assert.ok(
      waktu.every((pada) => new Date(pada).getTime() <= SEKARANG.getTime()),
      item.id,
    )
    if (item.status === "selesai") {
      assert.ok(item.selesaiPada && item.hasil, item.id)
      assert.equal(
        item.riwayat
          ?.filter((peristiwa) => peristiwa.jenis === "selesai")
          .at(-1)?.pada,
        item.selesaiPada,
        item.id,
      )
    } else {
      assert.ok(!item.selesaiPada && !item.hasil, item.id)
    }
    if (item.diarsipkan)
      assert.equal(item.riwayat?.at(-1)?.jenis, "diarsipkan", item.id)
  }
  assert.deepEqual(ids(actions.filter((item) => item.diarsipkan)), [
    "a12",
    "a23",
  ])
})

test("ekspor fixtures isTerlambat dan ringkasanAction tetap ada dan memakai aturan lib", () => {
  assert.deepEqual(
    ids(actions.filter(isTerlambatFixture)),
    ids(filterTampilan(actions, "terlambat", HARI_INI)),
  )
  assert.deepEqual(
    ids(ringkasanAction.keputusanAri),
    ids(filterTampilan(actions, "menunggu-ari", HARI_INI)),
  )
  assert.deepEqual(
    ids(ringkasanAction.followUpHariIni),
    ids(filterTampilan(actions, "follow-up-hari-ini", HARI_INI)),
  )
  assert.deepEqual(
    ids(ringkasanAction.menungguPicLain),
    ids(filterTampilan(actions, "menunggu-pic-lain", HARI_INI)),
  )
  assert.deepEqual(
    ids(ringkasanAction.untukHolding),
    ids(filterTampilan(actions, "untuk-holding", HARI_INI)),
  )
})

test("pilihan proyek dan orang datang dari daftar yang diberikan, bukan dari fixture", () => {
  const draf: DraftAction = {
    ...draftSah(),
    projectId: "p-7f3",
    picId: "u-91c",
    nextActorId: "ari",
  }
  const fixture = validasiDraft(draf, { today: RABU })
  assert.ok(fixture.galat.projectId)
  assert.ok(fixture.galat.picId)

  const nyata = validasiDraftDengan(draf, {
    today: RABU,
    pilihan: { orang: [{ id: "u-91c" }], proyek: [{ id: "p-7f3" }] },
  })
  assert.deepEqual(nyata.galat, {})
})

test("nama aktor dan proyek dibaca dari daftar server; id tak dikenal tampil apa adanya", () => {
  const orang = [{ id: "u-91c", nama: "Rina Pertiwi", peran: "PM" }]
  const proyek = [
    { id: "p-7f3", nama: "Portal Baru", singkat: "Portal", kode: "PRT" },
  ]
  assert.equal(namaAktor(orang, "ari"), "Ari")
  assert.equal(namaAktor(orang, "u-91c"), "Rina Pertiwi")
  assert.equal(namaAktor(orang, "u-hilang"), "u-hilang")
  assert.equal(namaProyek(proyek, "p-7f3"), "Portal")
  assert.equal(namaProyek(proyek, "p-7f3", "nama"), "Portal Baru")
  assert.equal(namaProyek(proyek, "p-hilang"), "p-hilang")
})

test("inputDari mengambil isian yang sudah dinormalkan dan membawa catatan riwayat hanya bila diberikan", () => {
  const draf: DraftAction = {
    ...draftSah(),
    judul: "  Siapkan bahan  ",
    pertanyaan: "   ",
    daftarSumber: [{ jenis: "tiket", label: " atl-118 " }],
  }
  const hasil = buatAction(draf, actions, SEKARANG, RABU)
  assert.ok(hasil.ok)
  const input = inputDari(hasil.item)
  assert.equal(input.judul, "Siapkan bahan")
  assert.equal(input.pertanyaan, null)
  assert.deepEqual(input.daftarSumber, [{ jenis: "tiket", label: "ATL-118" }])
  assert.ok(!("catatanRiwayat" in input))
  assert.ok(!("id" in input) && !("riwayat" in input) && !("key" in input))
  assert.equal(inputDari(hasil.item, "Diubah: judul").catatanRiwayat, "Diubah: judul")
  assert.equal(inputDari(hasil.item, null).catatanRiwayat, null)
})

test("gagalDari memetakan fields server ke isian form dan menyisakan yang tak dikenal di pesan", () => {
  const gagal = gagalDari(
    new GalatApi(422, "Periksa isian yang ditandai.", {
      judul: "Judul wajib diisi.",
      picId: "Pilih satu PIC.",
      "daftarSumber.1": "Kunci tiket berformat seperti ATL-118.",
      "daftarSumber.0.label": "Isi rujukan sumber atau hapus barisnya.",
      pertanyaan: "Terlalu panjang.",
    }),
  )
  assert.equal(gagal.ok, false)
  assert.deepEqual(gagal.galat, {
    judul: "Judul wajib diisi.",
    picId: "Pilih satu PIC.",
  })
  assert.deepEqual(gagal.galatSumber, {
    0: "Isi rujukan sumber atau hapus barisnya.",
    1: "Kunci tiket berformat seperti ATL-118.",
  })
  assert.equal(
    gagal.pesan,
    "Periksa isian yang ditandai. pertanyaan: Terlalu panjang.",
  )
})

test("gagalDari tidak mengulang pesan field yang sama dengan galat server", () => {
  const gagal = gagalDari(
    new GalatApi(422, "Hasil wajib diisi.", { hasil: "Hasil wajib diisi." }),
  )
  assert.equal(gagal.pesan, "Hasil wajib diisi.")
})

test("gagalDari: galat tanpa fields hanya membawa pesan server; galat bukan GalatApi memberi pesan baku", () => {
  const konflik = gagalDari(new GalatApi(409, "Action sudah di arsip."))
  assert.deepEqual(konflik, {
    ok: false,
    pesan: "Action sudah di arsip.",
    galat: {},
    galatSumber: {},
  })
  const tak = gagalDari(new GalatApi(0, "Server lokal tidak dapat dijangkau."))
  assert.equal(tak.pesan, "Server lokal tidak dapat dijangkau.")
  assert.deepEqual(gagalDari(new Error("x")), {
    ok: false,
    pesan: "Permintaan gagal. Coba lagi.",
  })
})
