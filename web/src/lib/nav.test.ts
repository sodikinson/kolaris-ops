import assert from "node:assert/strict"
import { test } from "node:test"
import { isActivePath, isSamePath, navItems, pengaturanNav } from "./nav.ts"

test("sub-nav Pengaturan: hanya satu item aktif per rute", () => {
  const aktif = (path: string) =>
    pengaturanNav.filter((item) => isSamePath(path, item.href)).map((item) => item.label)

  assert.deepEqual(aktif("/pengaturan"), ["Ikhtisar"])
  assert.deepEqual(aktif("/pengaturan/"), ["Ikhtisar"])
  assert.deepEqual(aktif("/pengaturan/integrasi"), ["Integrasi"])
  assert.deepEqual(aktif("/pengaturan/backup/"), ["Backup & Restore"])
  assert.deepEqual(aktif("/pengaturan/lain"), [])
})

test("sidebar Pengaturan tetap aktif di ketiga sub-rute", () => {
  const pengaturan = navItems.find((item) => item.label === "Pengaturan")
  assert.ok(pengaturan)
  for (const item of pengaturanNav) {
    assert.equal(isActivePath(item.href, pengaturan.href), true, item.href)
  }
  assert.equal(isActivePath("/kalender", pengaturan.href), false)
})
