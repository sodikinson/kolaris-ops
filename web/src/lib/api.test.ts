import assert from "node:assert/strict"
import { afterEach, test } from "node:test"
import { GalatApi, galatDariBody, get, perluMulai, send } from "./api.ts"

const asli = globalThis.fetch
afterEach(() => {
  globalThis.fetch = asli
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

function stubFetch(jawab: (path: string, init?: RequestInit) => Response | Error) {
  const panggilan: { path: string; init?: RequestInit }[] = []
  globalThis.fetch = (async (path: string, init?: RequestInit) => {
    panggilan.push({ path, init })
    const hasil = jawab(path, init)
    if (hasil instanceof Error) throw hasil
    return hasil
  }) as typeof fetch
  return panggilan
}

test("galatDariBody membawa galat dan fields dari body kontrak", () => {
  const galat = galatDariBody(422, {
    galat: "Periksa isian.",
    fields: { judul: "Judul wajib diisi.", picId: "Pilih satu PIC." },
  })
  assert.ok(galat instanceof GalatApi)
  assert.equal(galat.status, 422)
  assert.equal(galat.galat, "Periksa isian.")
  assert.equal(galat.message, "Periksa isian.")
  assert.deepEqual(galat.fields, {
    judul: "Judul wajib diisi.",
    picId: "Pilih satu PIC.",
  })
})

test("galatDariBody tidak percaya bentuk body: galat kosong, fields bukan teks, body bukan objek", () => {
  const tanpa = galatDariBody(500, null)
  assert.equal(tanpa.galat, "Server lokal tidak menjawab dengan benar (galat 500).")
  assert.deepEqual(tanpa.fields, {})

  const aneh = galatDariBody(422, {
    galat: "",
    fields: { judul: 5, status: "Pilih status.", bersarang: { a: 1 } },
  })
  assert.equal(aneh.galat, "Server lokal tidak menjawab dengan benar (galat 422).")
  assert.deepEqual(aneh.fields, { status: "Pilih status." })

  assert.deepEqual(galatDariBody(400, { galat: "x", fields: "judul" }).fields, {})
})

test("perluMulai: hanya server yang tidak terjangkau menyarankan mulai ulang, galat dari server yang berjalan tidak", () => {
  assert.equal(perluMulai(new GalatApi(0, "x")), true)
  assert.equal(perluMulai(new GalatApi(500, "x")), false)
  assert.equal(perluMulai(new GalatApi(503, "x")), false)
  assert.equal(perluMulai(new GalatApi(403, "x")), false)
  assert.equal(perluMulai(new GalatApi(422, "x")), false)
})

test("get mengembalikan JSON dan tidak memakai cache", async () => {
  const panggilan = stubFetch(() => json(200, { sekarang: "2026-12-03T02:00:00Z" }))
  assert.deepEqual(await get("/api/meta"), { sekarang: "2026-12-03T02:00:00Z" })
  assert.equal(panggilan[0]?.path, "/api/meta")
  assert.equal(panggilan[0]?.init?.cache, "no-store")
})

test("send memakai Content-Type JSON dan mengirim {} bila tanpa body", async () => {
  const panggilan = stubFetch(() => json(200, { id: "x" }))
  await send("POST", "/api/actions/x/arsip")
  const kosong = panggilan[0]?.init
  assert.equal(kosong?.method, "POST")
  assert.deepEqual(kosong?.headers, { "Content-Type": "application/json" })
  assert.equal(kosong?.body, "{}")

  await send("PUT", "/api/actions/x", { judul: "Baru" })
  assert.equal(panggilan[1]?.init?.method, "PUT")
  assert.equal(panggilan[1]?.init?.body, '{"judul":"Baru"}')
})

test("respons non-2xx menjadi GalatApi dengan galat dan fields server", async () => {
  stubFetch(() =>
    json(422, { galat: "Periksa isian.", fields: { judul: "Judul wajib diisi." } }),
  )
  await assert.rejects(
    () => send("POST", "/api/actions", {}),
    (galat: unknown) =>
      galat instanceof GalatApi &&
      galat.status === 422 &&
      galat.galat === "Periksa isian." &&
      galat.fields.judul === "Judul wajib diisi.",
  )
})

test("server mati: jaringan gagal menjadi GalatApi status 0", async () => {
  stubFetch(() => new TypeError("Failed to fetch"))
  await assert.rejects(
    () => get("/api/actions"),
    (galat: unknown) =>
      galat instanceof GalatApi &&
      galat.status === 0 &&
      /tidak dapat dijangkau/.test(galat.galat),
  )
})

test("body bukan JSON: 5xx tetap GalatApi bergalat baku, 2xx dianggap tidak terbaca", async () => {
  stubFetch(() => new Response("Bad gateway", { status: 502 }))
  await assert.rejects(
    () => get("/api/actions"),
    (galat: unknown) =>
      galat instanceof GalatApi &&
      galat.status === 502 &&
      galat.galat === "Server lokal tidak menjawab dengan benar (galat 502).",
  )

  stubFetch(() => new Response("<html></html>", { status: 200 }))
  await assert.rejects(
    () => get("/api/actions"),
    (galat: unknown) => galat instanceof GalatApi && galat.status === 0,
  )
})
