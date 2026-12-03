use crate::store::{self, Ctx};
use crate::{api, backup};
use axum::Router;
use axum::body::Body;
use axum::http::{HeaderMap, Request, StatusCode};
use rusqlite::{Connection, params};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use tower::ServiceExt;

const PORT: u16 = 4310;
const HOST: &str = "127.0.0.1:4310";

struct Tmp(PathBuf);

impl Tmp {
    fn baru() -> Tmp {
        static N: AtomicUsize = AtomicUsize::new(0);
        let d = std::env::temp_dir().join(format!(
            "kolaris-uji-{}-{}",
            std::process::id(),
            N.fetch_add(1, Ordering::Relaxed)
        ));
        fs::create_dir_all(&d).unwrap();
        Tmp(d.canonicalize().unwrap())
    }

    fn sub(&self, nama: &str) -> PathBuf {
        self.0.join(nama)
    }
}

impl Drop for Tmp {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn buka(ws: &Path, config: &Path) -> Arc<Ctx> {
    let mut c = Ctx::buka(ws, config).unwrap();
    c.port = PORT;
    Arc::new(c)
}

fn contoh(t: &Tmp) -> (Arc<Ctx>, Router) {
    let ctx = buka(&t.sub("ws"), &t.sub("cfg"));
    store::seed_demo(&ctx).unwrap();
    let app = api::router(ctx.clone(), None);
    (ctx, app)
}

fn req(metode: &str, uri: &str, header: &[(&str, &str)], isi: &str) -> Request<Body> {
    let mut b = Request::builder().method(metode).uri(uri);
    for (k, v) in header {
        b = b.header(*k, *v);
    }
    b.body(Body::from(isi.to_string())).unwrap()
}

async fn kirim(app: &Router, r: Request<Body>) -> (StatusCode, HeaderMap, String) {
    let (bagian, body) = app.clone().oneshot(r).await.unwrap().into_parts();
    let bytes = axum::body::to_bytes(body, usize::MAX).await.unwrap();
    (
        bagian.status,
        bagian.headers,
        String::from_utf8_lossy(&bytes).into_owned(),
    )
}

async fn minta(app: &Router, metode: &str, uri: &str, isi: Value) -> (u16, Value) {
    let json_ct: &[(&str, &str)] = &[("host", HOST), ("content-type", "application/json")];
    let tanpa_isi: &[(&str, &str)] = &[("host", HOST)];
    let (header, isi) = if metode == "GET" {
        (tanpa_isi, String::new())
    } else {
        (json_ct, isi.to_string())
    };
    let (s, _, teks) = kirim(app, req(metode, uri, header, &isi)).await;
    (s.as_u16(), serde_json::from_str(&teks).unwrap_or(Value::Null))
}

fn masukan() -> Value {
    json!({
        "judul": "Pesan bahan rapat Holding",
        "projectId": "atlas",
        "picId": "sekar",
        "nextActorId": "ari",
        "status": "terbuka",
        "followUp": "2026-12-03",
        "deadline": "2026-12-05",
        "holding": true,
        "pertanyaan": null,
        "daftarSumber": []
    })
}

fn hex_sha(isi: &[u8]) -> String {
    Sha256::digest(isi)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}

fn paket_baru(ctx: &Ctx, tujuan: &Path) -> PathBuf {
    fs::create_dir_all(tujuan).unwrap();
    let run = backup::backup(ctx, Some(tujuan.to_str().unwrap())).unwrap();
    assert_eq!(run.status, "terverifikasi", "{:?}", run.alasan);
    PathBuf::from(run.paket.unwrap())
}

fn ubah_manifest(paket: &Path, f: impl FnOnce(&mut Value)) {
    let p = paket.join("manifest.json");
    let mut m: Value = serde_json::from_slice(&fs::read(&p).unwrap()).unwrap();
    f(&mut m);
    fs::write(&p, serde_json::to_vec_pretty(&m).unwrap()).unwrap();
}

async fn harus_ditolak(app: &Router, ws_db: &Path, paket: &Path, target: &Path, kata: &str) {
    let sebelum = fs::read(ws_db).unwrap();
    let (s, v) = minta(
        app,
        "POST",
        "/api/restore/validasi",
        json!({ "paket": paket }),
    )
    .await;
    assert_eq!(s, 200);
    assert_eq!(v["valid"], false, "{v}");
    assert!(v["masalah"].to_string().contains(kata), "{v}");
    let (s, v) = minta(
        app,
        "POST",
        "/api/restore",
        json!({ "paket": paket, "direktoriBaru": target }),
    )
    .await;
    assert_eq!(s, 422, "{v}");
    assert!(!target.exists());
    let sisa = fs::read_dir(target.parent().unwrap())
        .unwrap()
        .any(|e| e.unwrap().file_name().to_string_lossy().starts_with(".kolaris-staging-"));
    assert!(!sisa);
    assert_eq!(fs::read(ws_db).unwrap(), sebelum);
}

#[tokio::test]
async fn gerbang_buat_restart_backup_dan_restore_di_folder_baru() {
    let t = Tmp::baru();
    let (ws, config, tujuan, baru) = (t.sub("ws"), t.sub("cfg"), t.sub("ext"), t.sub("pulih"));
    let (ctx, app) = contoh(&t);
    fs::write(ws.join("documents/mom.txt"), "isi dokumen asli").unwrap();

    let (s, a) = minta(&app, "POST", "/api/actions", masukan()).await;
    assert_eq!(s, 201, "{a}");
    assert_eq!((a["id"].as_str(), a["key"].as_str()), (Some("a25"), Some("ACT-025")));
    assert_eq!(a["riwayat"][0]["jenis"], "dibuat");

    drop(app);
    drop(ctx);
    let ctx = buka(&ws, &config);
    let app = api::router(ctx.clone(), None);
    let (_, daftar) = minta(&app, "GET", "/api/actions", Value::Null).await;
    let item = &daftar["items"][24];
    assert_eq!(daftar["items"].as_array().unwrap().len(), 25);
    assert_eq!(item["judul"], "Pesan bahan rapat Holding");
    assert_eq!(item["riwayat"].as_array().unwrap().len(), 1);

    fs::create_dir(&tujuan).unwrap();
    let (s, v) = minta(&app, "PUT", "/api/backup/tujuan", json!({ "path": tujuan })).await;
    assert_eq!(s, 200, "{v}");
    let (s, run) = minta(&app, "POST", "/api/backup", json!({})).await;
    assert_eq!((s, run["status"].as_str()), (200, Some("terverifikasi")), "{run}");
    let paket = run["paket"].as_str().unwrap();
    assert!(Path::new(paket).join("manifest.json").is_file());
    let (_, info) = minta(&app, "GET", "/api/backup", Value::Null).await;
    assert_eq!(info["terakhirTerverifikasi"]["id"], run["id"]);

    let terisi = t.sub("terisi");
    fs::create_dir(&terisi).unwrap();
    fs::write(terisi.join("milik-ari.txt"), "x").unwrap();
    let (s, v) = minta(
        &app,
        "POST",
        "/api/restore",
        json!({ "paket": paket, "direktoriBaru": terisi }),
    )
    .await;
    assert_eq!(s, 422, "{v}");
    assert_eq!(fs::read_dir(&terisi).unwrap().count(), 1);

    let (s, v) = minta(
        &app,
        "POST",
        "/api/restore",
        json!({ "paket": paket, "direktoriBaru": baru }),
    )
    .await;
    assert_eq!(s, 200, "{v}");
    assert_eq!(v["verifikasi"], json!({ "actions": 25, "integritas": "ok" }));

    let pulih = buka(&baru, &t.sub("cfg2"));
    let app2 = api::router(pulih.clone(), None);
    let (_, daftar) = minta(&app2, "GET", "/api/actions", Value::Null).await;
    assert_eq!(daftar["items"][24]["judul"], "Pesan bahan rapat Holding");
    assert_eq!(daftar["items"][24]["riwayat"][0]["jenis"], "dibuat");
    assert_eq!(
        fs::read_to_string(baru.join("documents/mom.txt")).unwrap(),
        "isi dokumen asli"
    );

    let (_, m) = minta(&app, "GET", "/api/meta", Value::Null).await;
    assert_eq!(m["workspaceBerikutnya"], Value::Null, "{m}");
    let (s, v) = minta(
        &app,
        "POST",
        "/api/restore/aktifkan",
        json!({ "direktori": baru }),
    )
    .await;
    assert_eq!((s, &v["perluRestart"]), (200, &json!(true)), "{v}");
    assert_eq!(backup::tentukan_workspace(None, None, &config).unwrap(), baru);
    let (_, m) = minta(&app, "GET", "/api/meta", Value::Null).await;
    assert_eq!(m["workspaceBerikutnya"], baru.to_str().unwrap(), "{m}");
    fs::write(config.join("aktif.txt"), format!("{}\n", ws.display())).unwrap();
    let (_, m) = minta(&app, "GET", "/api/meta", Value::Null).await;
    assert_eq!(m["workspaceBerikutnya"], Value::Null, "{m}");
}

#[tokio::test]
async fn paket_rusak_atau_tidak_lengkap_ditolak_dan_workspace_aktif_utuh() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let ws_db = ctx.ws.join("db/kolaris-ops.sqlite");
    fs::write(ctx.ws.join("documents/a.txt"), "dokumen satu").unwrap();
    fs::write(ctx.ws.join("knowledge/k.md"), "# catatan").unwrap();
    let ext = t.sub("ext");

    let p = paket_baru(&ctx, &ext);
    let mut isi = fs::read(p.join("documents/a.txt")).unwrap();
    isi[0] ^= 1;
    fs::write(p.join("documents/a.txt"), isi).unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih1"), "Checksum documents/a.txt").await;

    let p = paket_baru(&ctx, &ext);
    let mut isi = fs::read(p.join("db/kolaris-ops.sqlite")).unwrap();
    isi[100] ^= 1;
    fs::write(p.join("db/kolaris-ops.sqlite"), isi).unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih2"), "db/kolaris-ops.sqlite").await;

    let p = paket_baru(&ctx, &ext);
    fs::remove_file(p.join("knowledge/k.md")).unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih3"), "tidak ada di paket").await;

    let p = paket_baru(&ctx, &ext);
    ubah_manifest(&p, |m| m["versiSkema"] = json!(99));
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih4"), "lebih baru").await;

    let p = paket_baru(&ctx, &ext);
    fs::remove_file(p.join("manifest.json")).unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih5"), "manifest.json").await;

    let p = paket_baru(&ctx, &ext);
    let (s, v) = minta(
        &app,
        "POST",
        "/api/restore",
        json!({ "paket": p, "direktoriBaru": ctx.ws.join("db/dalam") }),
    )
    .await;
    assert_eq!(s, 422, "{v}");
    assert!(!ctx.ws.join("db/dalam").exists());
}

#[tokio::test]
async fn entri_manifest_berbahaya_dan_symlink_ditolak() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let ws_db = ctx.ws.join("db/kolaris-ops.sqlite");
    let ext = t.sub("ext");
    let p = paket_baru(&ctx, &ext);
    let luar = ext.join("luar.txt");
    fs::write(&luar, "rahasia di luar paket").unwrap();
    let hosts = fs::read("/etc/hosts").unwrap();

    for (path, isi) in [
        ("../luar.txt", fs::read(&luar).unwrap()),
        ("documents/../../luar.txt", fs::read(&luar).unwrap()),
        ("/etc/hosts", hosts),
    ] {
        let asli = fs::read(p.join("manifest.json")).unwrap();
        ubah_manifest(&p, |m| {
            m["berkas"].as_array_mut().unwrap().push(json!({
                "path": path,
                "ukuranByte": isi.len(),
                "sha256": hex_sha(&isi)
            }));
        });
        harus_ditolak(&app, &ws_db, &p, &t.sub("pulih"), "tidak aman").await;
        fs::write(p.join("manifest.json"), asli).unwrap();
    }

    std::os::unix::fs::symlink(&luar, p.join("documents/tautan")).unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih"), "symlink").await;
}

#[tokio::test]
async fn tujuan_hilang_atau_tidak_sah_tidak_pernah_terverifikasi() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);

    let (s, run) = minta(&app, "POST", "/api/backup", json!({})).await;
    assert_eq!((s, run["status"].as_str()), (200, Some("tertunda")), "{run}");

    let hilang = t.sub("drive-terlepas");
    let (s, run) = minta(&app, "POST", "/api/backup", json!({ "tujuan": hilang })).await;
    assert_eq!((s, run["status"].as_str()), (200, Some("tertunda")), "{run}");
    assert!(run["alasan"].as_str().is_some() && run["paket"].is_null());
    assert!(!hilang.exists());

    let (_, info) = minta(&app, "GET", "/api/backup", Value::Null).await;
    assert_eq!(info["runs"].as_array().unwrap().len(), 2);
    assert!(info["terakhirTerverifikasi"].is_null());

    for tujuan in [json!("relatif/dir"), json!(ctx.ws.join("documents"))] {
        let (s, v) = minta(&app, "POST", "/api/backup", json!({ "tujuan": tujuan })).await;
        assert_eq!(s, 422, "{v}");
    }
    let (s, _) = minta(&app, "PUT", "/api/backup/tujuan", json!({ "path": hilang })).await;
    assert_eq!(s, 422);
    let (s, _) = minta(&app, "PUT", "/api/backup/tujuan", json!({ "path": ctx.ws })).await;
    assert_eq!(s, 422);
}

#[tokio::test]
async fn penjaga_host_origin_dan_content_type() {
    let t = Tmp::baru();
    let (_, app) = contoh(&t);
    let isi = masukan().to_string();
    let json_ct = ("content-type", "application/json");
    type Kasus<'a> = (&'a str, &'a str, Vec<(&'a str, &'a str)>, u16);
    let kasus: Vec<Kasus> = vec![
        ("GET", "/api/meta", vec![("host", HOST)], 200),
        ("GET", "/api/meta", vec![], 403),
        ("GET", "/api/meta", vec![("host", "evil.example")], 403),
        ("GET", "/api/meta", vec![("host", "127.0.0.1:9999")], 403),
        ("GET", "/api/meta", vec![("host", "localhost:4310")], 200),
        ("GET", "/api/meta", vec![("host", HOST), ("origin", "http://evil.example")], 200),
        ("POST", "/api/actions", vec![("host", HOST), json_ct, ("origin", "http://evil.example")], 403),
        ("POST", "/api/actions", vec![("host", HOST), json_ct, ("origin", "null")], 403),
        ("POST", "/api/actions", vec![("host", HOST), ("origin", "http://127.0.0.1:4310")], 415),
        ("POST", "/api/actions", vec![("host", HOST), ("content-type", "text/plain")], 415),
        ("POST", "/api/actions", vec![("host", HOST), ("content-type", "application/x-www-form-urlencoded")], 415),
        ("PUT", "/api/backup/tujuan", vec![("host", HOST)], 415),
        ("POST", "/api/actions", vec![("host", HOST), json_ct, ("origin", "http://localhost:4310")], 201),
        ("POST", "/api/actions", vec![("host", HOST), ("content-type", "application/json; charset=utf-8")], 201),
        ("OPTIONS", "/api/actions", vec![("host", HOST), ("origin", "http://evil.example"), ("access-control-request-method", "POST")], 403),
        ("OPTIONS", "/api/actions", vec![("host", HOST), ("origin", "http://127.0.0.1:4310")], 405),
    ];
    for (metode, uri, header, harapan) in kasus {
        let (s, h, teks) = kirim(&app, req(metode, uri, &header, &isi)).await;
        assert_eq!(s.as_u16(), harapan, "{metode} {uri} {header:?} -> {teks}");
        assert!(
            !h.keys().any(|k| k.as_str().starts_with("access-control-")),
            "{metode} {uri} {header:?}"
        );
    }
    let (_, daftar) = minta(&app, "GET", "/api/actions", Value::Null).await;
    assert_eq!(daftar["items"].as_array().unwrap().len(), 26);

    let web = t.sub("web");
    fs::create_dir_all(&web).unwrap();
    fs::write(web.join("index.html"), "beranda").unwrap();
    let statik = api::router(buka(&t.sub("ws"), &t.sub("cfg")), Some(web));
    let (s, ..) = kirim(&statik, req("GET", "/index.html", &[("host", "evil.example")], "")).await;
    assert_eq!(s, StatusCode::FORBIDDEN);
    let (s, ..) = kirim(&statik, req("GET", "/index.html", &[("host", HOST)], "")).await;
    assert_eq!(s, StatusCode::OK);

    let mut dev = Ctx::buka(&t.sub("ws2"), &t.sub("cfg2")).unwrap();
    dev.port = PORT;
    dev.dev_origin = Some("http://localhost:4321".into());
    let dev = api::router(Arc::new(dev), None);
    let host_dev = ("host", "localhost:4321");
    let kasus = [
        ("GET", vec![host_dev], 200),
        ("POST", vec![host_dev, json_ct, ("origin", "http://localhost:4321")], 422),
        ("POST", vec![host_dev, json_ct, ("origin", "http://localhost:4322")], 403),
        ("GET", vec![("host", "localhost:4322")], 403),
    ];
    for (metode, header, harapan) in kasus {
        let (s, ..) = kirim(&dev, req(metode, "/api/actions", &header, "{}")).await;
        assert_eq!(s.as_u16(), harapan, "{metode} {header:?}");
    }
}

#[test]
fn skema_lebih_baru_ditolak_tanpa_mengubah_dan_migrasi_berjalan() {
    let t = Tmp::baru();
    let ws = t.sub("ws");
    fs::create_dir_all(ws.join("db")).unwrap();
    let db = ws.join("db/kolaris-ops.sqlite");
    let c = Connection::open(&db).unwrap();
    c.execute_batch("CREATE TABLE x (a); PRAGMA user_version = 99;").unwrap();
    drop(c);
    let sebelum = fs::read(&db).unwrap();
    let galat = Ctx::buka(&ws, &t.sub("cfg")).err().unwrap();
    assert!(galat.galat.contains("lebih baru"), "{galat}");
    assert_eq!(fs::read(&db).unwrap(), sebelum);
    assert_eq!(fs::read_dir(ws.join("db")).unwrap().count(), 1);

    let ctx = Ctx::buka(&t.sub("baru"), &t.sub("cfg")).unwrap();
    let conn = ctx.conn();
    assert_eq!(store::versi_db(&conn).unwrap(), store::SKEMA_VERSI);
    let fk: i64 = conn.query_row("PRAGMA foreign_keys", [], |r| r.get(0)).unwrap();
    assert_eq!(fk, 1);
}

#[test]
fn skema_menolak_data_yang_melanggar_batasan() {
    let t = Tmp::baru();
    let ctx = Ctx::buka(&t.sub("ws"), &t.sub("cfg")).unwrap();
    let c = ctx.conn();
    c.execute_batch(
        "INSERT INTO person VALUES ('sekar','Sekar','PM'); INSERT INTO project VALUES ('atlas','Atlas','A','ATL');",
    )
    .unwrap();
    let mut nomor = 0;
    let mut sisip = |status: &str, follow_up: &str, proyek: &str, pic: &str, berikut: &str, judul: &str, hasil: Option<&str>| {
        nomor += 1;
        let selesai_pada = hasil.map(|_| "2026-12-02T10:00:00Z");
        c.execute(
            "INSERT INTO action (id, key, judul, project_id, pic_id, next_actor_id, status, follow_up, deadline, holding, sumber, selesai_pada, hasil) VALUES (?1, 'K', ?2, ?3, ?4, ?5, ?6, ?7, '2026-12-05', 0, 's', ?8, ?9)",
            params![format!("t{nomor}"), judul, proyek, pic, berikut, status, follow_up, selesai_pada, hasil],
        )
    };
    assert!(sisip("terbuka", "2026-12-03", "atlas", "sekar", "ari", "J", None).is_ok());
    assert!(sisip("selesai", "2026-12-03", "atlas", "sekar", "sekar", "J", Some("ok")).is_ok());
    assert!(sisip("ngawur", "2026-12-03", "atlas", "sekar", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-02-30", "atlas", "sekar", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-3", "atlas", "sekar", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-03", "tidak-ada", "sekar", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-03", "atlas", "ari", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-03", "atlas", "sekar", "zzz", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-03", "atlas", "sekar", "ari", "  ", None).is_err());
    assert!(sisip("selesai", "2026-12-03", "atlas", "sekar", "ari", "J", None).is_err());
    assert!(sisip("terbuka", "2026-12-03", "atlas", "sekar", "ari", "J", Some("ok")).is_err());
}

#[tokio::test]
async fn validasi_dan_setiap_transisi_termasuk_409() {
    let t = Tmp::baru();
    let (_, app) = contoh(&t);

    let (s, v) = minta(
        &app,
        "POST",
        "/api/actions",
        json!({
            "judul": "  ", "projectId": "x", "picId": "ari", "nextActorId": "zzz",
            "status": "selesai", "followUp": "2026-02-30", "deadline": "",
            "daftarSumber": [{ "jenis": "tiket", "label": "atlas 118" }, { "jenis": "standup", "label": "  " }]
        }),
    )
    .await;
    assert_eq!(s, 422);
    for f in ["judul", "projectId", "picId", "nextActorId", "status", "followUp", "deadline", "daftarSumber.0", "daftarSumber.1"] {
        assert!(v["fields"][f].is_string(), "{f}: {v}");
    }
    assert_eq!(v["fields"]["followUp"], "Tanggal follow-up tidak valid.");
    assert_eq!(v["fields"]["deadline"], "Deadline hasil wajib diisi.");
    assert!(v["galat"].is_string());
    let mut bom = masukan();
    bom["judul"] = json!("\u{feff} ");
    let (s, v) = minta(&app, "POST", "/api/actions", bom).await;
    assert_eq!((s, v["fields"]["judul"].is_string()), (422, true), "{v}");

    let (s, _, teks) = kirim(
        &app,
        req("POST", "/api/actions", &[("host", HOST), ("content-type", "application/json")], "{bukan json"),
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST, "{teks}");

    let mut dengan_tiket = masukan();
    dengan_tiket["pertanyaan"] = json!("   ");
    dengan_tiket["daftarSumber"] = json!([
        { "jenis": "standup", "label": " Standup Pumble 2 Des " },
        { "jenis": "tiket", "label": " atl-131 " }
    ]);
    let (s, a) = minta(&app, "POST", "/api/actions", dengan_tiket).await;
    assert_eq!(s, 201, "{a}");
    assert_eq!(a["key"], "ATL-131");
    assert_eq!(a["sumber"], "Standup Pumble 2 Des, Jira ATL-131");
    assert!(a["pertanyaan"].is_null() && a["selesaiPada"].is_null());
    let (_, b) = minta(&app, "POST", "/api/actions", masukan()).await;
    assert_eq!((b["id"].as_str(), b["key"].as_str()), (Some("a26"), Some("ACT-026")));
    assert_eq!(b["sumber"], "Dicatat manual");

    let uri = "/api/actions/a26";
    let (s, sama) = minta(&app, "PUT", uri, masukan()).await;
    assert_eq!((s, sama["riwayat"].as_array().unwrap().len()), (200, 1));

    let mut ubah = masukan();
    ubah["status"] = json!("berjalan");
    ubah["followUp"] = json!("2026-12-04");
    let (s, b) = minta(&app, "PUT", uri, ubah.clone()).await;
    assert_eq!(s, 200, "{b}");
    assert_eq!(b["riwayat"][1]["jenis"], "diubah");
    assert_eq!(b["riwayat"][1]["catatan"], "Diubah: status, follow-up");
    ubah["holding"] = json!(false);
    ubah["catatanRiwayat"] = json!("Digeser atas permintaan Sekar");
    let (_, b) = minta(&app, "PUT", uri, ubah.clone()).await;
    assert_eq!(b["riwayat"][2]["catatan"], "Digeser atas permintaan Sekar");
    ubah["status"] = json!("selesai");
    let (s, v) = minta(&app, "PUT", uri, ubah).await;
    assert_eq!(s, 422, "{v}");
    assert!(v["fields"]["status"].is_string());
    let (s, _) = minta(&app, "PUT", "/api/actions/zzz", masukan()).await;
    assert_eq!(s, 404);

    let (s, v) = minta(&app, "POST", &format!("{uri}/selesai"), json!({ "hasil": "  " })).await;
    assert_eq!((s, v["fields"]["hasil"].is_string()), (422, true));
    let (s, _) = minta(&app, "POST", &format!("{uri}/selesai"), json!({})).await;
    assert_eq!(s, 422);
    let (s, b) = minta(&app, "POST", &format!("{uri}/selesai"), json!({ "hasil": " Terkirim " })).await;
    assert_eq!(s, 200, "{b}");
    assert_eq!((b["status"].as_str(), b["hasil"].as_str()), (Some("selesai"), Some("Terkirim")));
    assert!(b["selesaiPada"].as_str().unwrap().ends_with('Z'));
    assert_eq!(b["riwayat"][3]["jenis"], "selesai");
    assert_eq!(b["riwayat"][3]["catatan"], "Terkirim");
    let (s, _) = minta(&app, "POST", &format!("{uri}/selesai"), json!({ "hasil": "lagi" })).await;
    assert_eq!(s, 409);
    let mut edit_selesai = masukan();
    edit_selesai["status"] = json!("selesai");
    edit_selesai["judul"] = json!("Judul baru");
    let (s, b) = minta(&app, "PUT", uri, edit_selesai.clone()).await;
    assert_eq!((s, b["status"].as_str(), b["hasil"].as_str()), (200, Some("selesai"), Some("Terkirim")), "{b}");
    edit_selesai["status"] = json!("terbuka");
    let (s, _) = minta(&app, "PUT", uri, edit_selesai).await;
    assert_eq!(s, 422);

    let (s, b) = minta(&app, "POST", &format!("{uri}/buka-kembali"), json!({})).await;
    assert_eq!(s, 200, "{b}");
    assert!(b["status"] == "terbuka" && b["selesaiPada"].is_null() && b["hasil"].is_null());
    let terakhir = b["riwayat"].as_array().unwrap().last().unwrap().clone();
    assert_eq!(terakhir["jenis"], "dibuka-kembali");
    assert_eq!(terakhir["catatan"], "Hasil sebelumnya: Terkirim");
    assert_eq!(b["riwayat"][3]["catatan"], "Terkirim");
    let (s, _) = minta(&app, "POST", &format!("{uri}/buka-kembali"), json!({})).await;
    assert_eq!(s, 409);

    let (s, b) = minta(&app, "POST", &format!("{uri}/arsip"), json!({})).await;
    assert_eq!((s, b["diarsipkan"].as_bool()), (200, Some(true)), "{b}");
    for (metode, alamat, isi) in [
        ("POST", format!("{uri}/arsip"), json!({})),
        ("POST", format!("{uri}/selesai"), json!({ "hasil": "x" })),
        ("PUT", uri.to_string(), masukan()),
    ] {
        let (s, v) = minta(&app, metode, &alamat, isi).await;
        assert_eq!(s, 409, "{metode} {alamat}: {v}");
    }
    let (s, b) = minta(&app, "POST", &format!("{uri}/buka-kembali"), json!({})).await;
    assert_eq!((s, b["diarsipkan"].as_bool(), b["status"].as_str()), (200, Some(false), Some("terbuka")));
    assert_eq!(b["riwayat"].as_array().unwrap().last().unwrap()["catatan"], "Dikeluarkan dari arsip.");

    let mut sama = masukan();
    sama["judul"] = json!("Judul baru");
    let jumlah = b["riwayat"].as_array().unwrap().len();
    let (s, b) = minta(&app, "PUT", uri, sama.clone()).await;
    assert_eq!((s, b["riwayat"].as_array().unwrap().len()), (200, jumlah), "{b}");
    sama["catatanRiwayat"] = json!(" hanya catatan ");
    let (s, b) = minta(&app, "PUT", uri, sama).await;
    assert_eq!((s, b["riwayat"].as_array().unwrap().len()), (200, jumlah + 1), "{b}");
    let terakhir = b["riwayat"].as_array().unwrap().last().unwrap().clone();
    assert_eq!((terakhir["jenis"].as_str(), terakhir["catatan"].as_str()), (Some("diubah"), Some("hanya catatan")));

    for aksi in ["selesai", "buka-kembali", "arsip"] {
        let (s, _) = minta(&app, "POST", &format!("/api/actions/zzz/{aksi}"), json!({ "hasil": "x" })).await;
        assert_eq!(s, 404, "{aksi}");
    }
    let (s, v) = minta(&app, "GET", "/api/nope", Value::Null).await;
    assert_eq!((s, v["galat"].is_string()), (404, true));
}

#[tokio::test]
async fn transisi_dan_riwayat_ditulis_dalam_satu_transaksi() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    ctx.conn()
        .execute_batch(
            "CREATE TRIGGER gagal BEFORE INSERT ON action_event WHEN NEW.jenis = 'diarsipkan' BEGIN SELECT RAISE(ABORT, 'x'); END;",
        )
        .unwrap();
    let (s, v) = minta(&app, "POST", "/api/actions/a02/arsip", json!({})).await;
    assert_eq!(s, 500, "{v}");
    assert!(v["galat"].is_string() && !v.to_string().contains("RAISE"));
    let a02 = store::daftar_action(&ctx).unwrap().into_iter().find(|a| a.id == "a02").unwrap();
    assert!(!a02.diarsipkan);
    assert_eq!(a02.riwayat.len(), 1);
}

#[tokio::test]
async fn hari_ini_mengikuti_hari_kalender_wib() {
    assert_eq!(store::hari_wib(1796230799), "2026-12-02");
    assert_eq!(store::hari_wib(1796230800), "2026-12-03");
    assert_eq!(store::hari_wib(1798736399), "2026-12-31");
    assert_eq!(store::hari_wib(1798736400), "2027-01-01");
    assert_eq!(store::hari_wib(1835456399), "2028-02-29");
    assert_eq!(store::hari_wib(1835456400), "2028-03-01");
    assert_eq!(store::iso_utc(1796230800), "2026-12-02T17:00:00Z");
    assert_eq!(store::iso_utc(0), "1970-01-01T00:00:00Z");
    assert!(store::tanggal_valid("2028-02-29") && !store::tanggal_valid("2026-02-29"));
    assert!(!store::tanggal_valid("2026-13-01") && !store::tanggal_valid("2026-1-01"));
    assert!(!store::tanggal_valid("０２６-12-0１") && !store::tanggal_valid("0000-01-01"));

    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let (_, m) = minta(&app, "GET", "/api/meta", Value::Null).await;
    let sekarang = m["sekarang"].as_str().unwrap();
    assert!(sekarang.ends_with('Z') && sekarang.len() == 20);
    assert_eq!(m["hariIni"].as_str().unwrap().len(), 10);
    assert_eq!(m["skemaVersi"], 1);
    assert_eq!(m["workspace"], ctx.ws.to_str().unwrap());
}

fn entri_staging(config: &Path) -> usize {
    fs::read_dir(config.join("staging"))
        .map_or(0, |d| d.filter(|e| !e.as_ref().unwrap().file_name().to_string_lossy().starts_with('.')).count())
}

#[test]
fn staging_sisa_dibersihkan_hanya_bila_pemilik_mati_dan_lokasi_terjangkau() {
    let t = Tmp::baru();
    let config = t.sub("cfg");
    let daftar = config.join("staging");
    fs::create_dir_all(&daftar).unwrap();
    let (sisa, penting, hidup_dir) = (t.sub(".kolaris-staging-abc"), t.sub("penting"), t.sub(".kolaris-staging-hidup"));
    for d in [&sisa, &penting, &hidup_dir] {
        fs::create_dir_all(d).unwrap();
        fs::write(d.join("f"), "x").unwrap();
    }
    fs::write(daftar.join("e1"), sisa.to_str().unwrap()).unwrap();
    fs::write(daftar.join("e2"), penting.to_str().unwrap()).unwrap();
    let putus = t.sub("drive-terlepas").join(".kolaris-staging-putus");
    fs::write(daftar.join("e3"), putus.to_str().unwrap()).unwrap();
    let hidup = backup::daftarkan_staging(&config, hidup_dir.clone()).unwrap();

    assert_eq!(backup::bersihkan_staging(&config), 1);
    assert!(!sisa.exists(), "sisa operasi mati harus hilang");
    assert!(penting.join("f").is_file(), "folder tanpa nama staging tidak boleh dihapus");
    assert!(hidup_dir.join("f").is_file(), "staging operasi yang masih hidup tidak boleh dihapus");
    assert!(!daftar.join("e1").exists() && !daftar.join("e2").exists());
    assert!(daftar.join("e3").exists(), "drive terlepas: entri harus tetap dicatat");
    assert_eq!(entri_staging(&config), 2);

    fs::create_dir_all(&putus).unwrap();
    fs::write(putus.join("f"), "x").unwrap();
    assert_eq!(backup::bersihkan_staging(&config), 1);
    assert!(!putus.exists() && !daftar.join("e3").exists());
    assert!(hidup_dir.is_dir());

    backup::staging_selesai(hidup);
    assert!(!hidup_dir.exists());
    assert_eq!(entri_staging(&config), 0);
}

#[test]
fn workspace_urutan_kosong_di_awal_dan_di_luar_repositori() {
    let t = Tmp::baru();
    let config = t.sub("cfg");
    let urut = |arg, env| backup::tentukan_workspace(arg, env, &config);
    assert_eq!(urut(None, None).unwrap(), config.join("workspace"));
    fs::create_dir_all(&config).unwrap();

    let pulih = t.sub("pulih");
    fs::write(config.join("aktif.txt"), format!("{}\n", pulih.display())).unwrap();
    let galat = urut(None, None).unwrap_err();
    assert!(galat.contains("tidak ditemukan") && galat.contains("aktif.txt"), "{galat}");
    assert_eq!(urut(Some("/dari/arg"), None).unwrap(), Path::new("/dari/arg"));
    fs::create_dir_all(pulih.join("db")).unwrap();
    fs::write(pulih.join("db/kolaris-ops.sqlite"), "").unwrap();
    assert_eq!(urut(None, None).unwrap(), pulih);
    assert_eq!(urut(None, Some("/dari/env")).unwrap(), Path::new("/dari/env"));
    assert_eq!(urut(Some("/dari/arg"), Some("/dari/env")).unwrap(), Path::new("/dari/arg"));

    let repo = Path::new(env!("CARGO_MANIFEST_DIR")).join("workspace-uji");
    assert!(Ctx::buka(&repo, &config).is_err() && !repo.exists());

    let ctx = Ctx::buka(&t.sub("ws"), &config).unwrap();
    assert!(store::daftar_action(&ctx).unwrap().is_empty());
    assert!(store::daftar_orang(&ctx).unwrap().is_empty());
    assert_eq!(store::seed_demo(&ctx).unwrap(), 24);
    let galat = store::seed_demo(&ctx).unwrap_err();
    assert_eq!(galat.status, StatusCode::CONFLICT);
    assert_eq!(store::daftar_action(&ctx).unwrap().len(), 24);
}

#[tokio::test]
async fn file_statis_dilayani_dan_api_tidak_tertimpa() {
    let t = Tmp::baru();
    let web = t.sub("web");
    fs::create_dir_all(web.join("actions")).unwrap();
    fs::create_dir_all(web.join("api")).unwrap();
    fs::write(web.join("index.html"), "beranda").unwrap();
    fs::write(web.join("actions/index.html"), "daftar action").unwrap();
    fs::write(web.join("404.html"), "halaman hilang").unwrap();
    fs::write(web.join("api/meta"), "BAYANGAN").unwrap();
    let app = api::router(buka(&t.sub("ws"), &t.sub("cfg")), Some(web));
    let ambil = |uri: &'static str| kirim(&app, req("GET", uri, &[("host", HOST)], ""));
    assert_eq!(ambil("/").await.0.as_u16(), 200);
    assert_eq!(ambil("/").await.2, "beranda");
    let (s, _, teks) = ambil("/actions").await;
    assert_eq!((s.as_u16(), teks.as_str()), (200, "daftar action"));
    let (s, _, teks) = ambil("/tidak-ada").await;
    assert_eq!((s.as_u16(), teks.as_str()), (404, "halaman hilang"));
    let (s, _, teks) = ambil("/api/meta").await;
    assert!(s.is_success() && teks.contains("skemaVersi"), "{teks}");
    let (s, _, teks) = ambil("/api/tidak-ada").await;
    assert_eq!(s.as_u16(), 404);
    assert!(teks.contains("galat") && !teks.contains("halaman hilang"));
}

#[tokio::test]
async fn galat_di_bawah_api_selalu_berbentuk_galat_json() {
    let t = Tmp::baru();
    let web = t.sub("web");
    fs::create_dir_all(web.join("api")).unwrap();
    fs::write(web.join("404.html"), "halaman hilang").unwrap();
    fs::write(web.join("api/index.html"), "BAYANGAN").unwrap();
    let app = api::router(buka(&t.sub("ws"), &t.sub("cfg")), Some(web));
    let besar = "x".repeat(api::BATAS_ISI + 1);
    let json_ct: &[(&str, &str)] = &[("host", HOST), ("content-type", "application/json")];
    type Header<'a> = &'a [(&'a str, &'a str)];
    let kasus: Vec<(&str, &str, Header, &str, u16)> = vec![
        ("POST", "/api/actions", json_ct, &besar, 413),
        ("PUT", "/api/actions/%ff", json_ct, "{}", 400),
        ("GET", "/api/", &[("host", HOST)], "", 404),
        ("GET", "/api", &[("host", HOST)], "", 404),
        ("GET", "/api/tidak/ada", &[("host", HOST)], "", 404),
        ("DELETE", "/api/actions", json_ct, "{}", 405),
    ];
    for (metode, uri, header, isi, harapan) in kasus {
        let (s, h, teks) = kirim(&app, req(metode, uri, header, isi)).await;
        assert_eq!(s.as_u16(), harapan, "{metode} {uri} -> {teks}");
        let jenis = h.get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("");
        assert!(jenis.starts_with("application/json"), "{metode} {uri}: {jenis}");
        let v: Value = serde_json::from_str(&teks).unwrap();
        assert!(v["galat"].as_str().is_some_and(|g| !g.is_empty()), "{metode} {uri}: {teks}");
    }
    let (s, _, teks) = kirim(&app, req("GET", "/tidak-ada", &[("host", HOST)], "")).await;
    assert_eq!((s.as_u16(), teks.as_str()), (404, "halaman hilang"));
}

#[tokio::test]
async fn tujuan_dan_target_dikenali_lewat_identitas_bukan_teks_path() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let paket = paket_baru(&ctx, &t.sub("ext"));
    let ws_db = ctx.ws.join("db/kolaris-ops.sqlite");
    let tautan = t.sub("tautan");
    std::os::unix::fs::symlink(ctx.ws.join("documents"), &tautan).unwrap();
    let mut alias = vec![tautan];
    let firmlink = PathBuf::from(format!("/System/Volumes/Data{}", ctx.ws.join("knowledge").display()));
    if firmlink.is_dir() {
        alias.push(firmlink);
    }
    let sebelum = fs::read(&ws_db).unwrap();
    for dir in alias {
        let (s, v) = minta(&app, "PUT", "/api/backup/tujuan", json!({ "path": dir })).await;
        assert_eq!(s, 422, "{dir:?}: {v}");
        let (s, v) = minta(&app, "POST", "/api/backup", json!({ "tujuan": dir })).await;
        assert_eq!(s, 422, "{dir:?}: {v}");
        let target = dir.join("pulih");
        let (s, v) = minta(&app, "POST", "/api/restore", json!({ "paket": paket, "direktoriBaru": target })).await;
        assert_eq!(s, 422, "{dir:?}: {v}");
        assert!(v["fields"]["direktoriBaru"].as_str().unwrap().contains("workspace aktif"), "{v}");
        assert!(!target.exists());
    }
    assert_eq!(fs::read(&ws_db).unwrap(), sebelum);
    for sub in ["documents", "knowledge"] {
        assert_eq!(fs::read_dir(ctx.ws.join(sub)).unwrap().count(), 0, "{sub}");
    }

    if Path::new("/System/Volumes/Data").is_dir() {
        let dalam_paket = PathBuf::from(format!("/System/Volumes/Data{}/pulih", paket.display()));
        let (s, v) = minta(&app, "POST", "/api/restore", json!({ "paket": paket, "direktoriBaru": dalam_paket })).await;
        assert_eq!(s, 422, "{v}");
        assert!(v["fields"]["direktoriBaru"].as_str().unwrap().contains("paket"), "{v}");
        assert!(!paket.join("pulih").exists());
    }

    let repo = Path::new(env!("CARGO_MANIFEST_DIR"));
    let (s, v) = minta(&app, "PUT", "/api/backup/tujuan", json!({ "path": repo })).await;
    assert_eq!(s, 422, "{v}");
    let (s, v) = minta(&app, "POST", "/api/backup", json!({ "tujuan": repo })).await;
    assert_eq!(s, 422, "{v}");
    let di_repo = repo.join("pulih-uji");
    let (s, v) = minta(&app, "POST", "/api/restore", json!({ "paket": paket, "direktoriBaru": di_repo })).await;
    assert_eq!(s, 422, "{v}");
    assert!(!di_repo.exists());
    let (s, v) = minta(&app, "POST", "/api/restore/aktifkan", json!({ "direktori": repo })).await;
    assert_eq!(s, 422, "{v}");
    assert!(v["fields"]["direktori"].as_str().unwrap().contains("repositori"), "{v}");
}

#[tokio::test]
async fn paket_tidak_membawa_cache_dan_berkas_tak_tercatat_ditolak() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let ws_db = ctx.ws.join("db/kolaris-ops.sqlite");
    fs::write(ctx.ws.join("documents/a.txt"), "dokumen satu").unwrap();
    fs::write(ctx.ws.join("cache/previews/p.png"), "pratinjau").unwrap();
    let ext = t.sub("ext");

    let p = paket_baru(&ctx, &ext);
    assert!(!p.join("cache").exists());
    let manifest = fs::read_to_string(p.join("manifest.json")).unwrap();
    assert!(!manifest.contains("cache") && manifest.contains("documents/a.txt"));
    fs::write(p.join("documents/.DS_Store"), "finder").unwrap();
    let (_, v) = minta(&app, "POST", "/api/restore/validasi", json!({ "paket": p })).await;
    assert_eq!(v["valid"], true, "{v}");
    fs::write(p.join("documents/liar.txt"), "tidak ada di manifest").unwrap();
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih1"), "liar.txt ada di paket tetapi tidak tercantum").await;

    let p = paket_baru(&ctx, &ext);
    let db = p.join("db/kolaris-ops.sqlite");
    let mut isi = fs::read(&db).unwrap();
    let posisi = isi.windows(3).position(|w| w == b"a01").unwrap();
    isi[posisi..posisi + 3].copy_from_slice(b"zzz");
    fs::write(&db, &isi).unwrap();
    let hasil: String = Connection::open(&db)
        .unwrap()
        .query_row("PRAGMA integrity_check", [], |r| r.get(0))
        .unwrap();
    assert_ne!(hasil, "ok", "korupsi uji harus terdeteksi integrity_check, bukan gagal dibuka");
    ubah_manifest(&p, |m| {
        let e = m["berkas"].as_array_mut().unwrap().iter_mut().find(|e| e["path"] == "db/kolaris-ops.sqlite").unwrap();
        e["ukuranByte"] = json!(isi.len());
        e["sha256"] = json!(hex_sha(&isi));
    });
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih2"), "integritas").await;
}

#[tokio::test]
async fn snapshot_bukan_database_kolaris_ditolak_sebelum_menyalin() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let ws_db = ctx.ws.join("db/kolaris-ops.sqlite");
    let p = paket_baru(&ctx, &t.sub("ext"));
    let db = p.join("db/kolaris-ops.sqlite");
    fs::remove_file(&db).unwrap();
    Connection::open(&db)
        .unwrap()
        .execute_batch("CREATE TABLE x(a); PRAGMA user_version=1;")
        .unwrap();
    let isi = fs::read(&db).unwrap();
    ubah_manifest(&p, |m| {
        let e = m["berkas"].as_array_mut().unwrap().iter_mut().find(|e| e["path"] == "db/kolaris-ops.sqlite").unwrap();
        e["ukuranByte"] = json!(isi.len());
        e["sha256"] = json!(hex_sha(&isi));
    });
    harus_ditolak(&app, &ws_db, &p, &t.sub("pulih"), "tabel yang diharapkan").await;
}

#[test]
fn manifest_bukan_berkas_biasa_ditolak_tanpa_menggantung() {
    let t = Tmp::baru();
    let paket = t.sub("paket");
    fs::create_dir(&paket).unwrap();
    let dibuat = std::process::Command::new("mkfifo")
        .arg(paket.join("manifest.json"))
        .status()
        .unwrap();
    assert!(dibuat.success());
    let teks = paket.to_string_lossy().into_owned();
    let (kirim, terima) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        let _ = kirim.send(backup::validasi_paket(&teks));
    });
    let v = terima
        .recv_timeout(std::time::Duration::from_secs(5))
        .expect("validasi menggantung pada manifest.json bertipe FIFO");
    assert!(!v.valid && v.masalah.join(" ").contains("manifest.json"), "{:?}", v.masalah);
}

#[test]
fn backup_dicatat_gagal_bila_salinan_tidak_lulus_verifikasi() {
    let t = Tmp::baru();
    let ctx = buka(&t.sub("ws"), &t.sub("cfg"));
    let ext = t.sub("ext");
    fs::create_dir(&ext).unwrap();
    ctx.conn().execute_batch("DROP TABLE action_event").unwrap();

    let run = backup::backup(&ctx, Some(ext.to_str().unwrap())).unwrap();
    assert_eq!(run.status, "gagal", "{:?}", run.alasan);
    assert!(run.paket.is_none() && run.checksum.is_none() && run.ukuran_byte.is_none());
    assert!(run.alasan.unwrap().contains("verifikasi salinan gagal"));
    assert!(fs::read_dir(&ext).unwrap().next().is_none());
    assert_eq!(entri_staging(&ctx.config), 0);
    assert!(backup::info_backup(&ctx).unwrap().terakhir_terverifikasi.is_none());
}

#[tokio::test]
async fn backup_gagal_atau_tertunda_tidak_meninggalkan_staging() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let ext = t.sub("ext");
    fs::create_dir(&ext).unwrap();
    let sepi = |d: &Path| {
        fs::read_dir(d).unwrap().all(|e| !e.unwrap().file_name().to_string_lossy().starts_with(".kolaris-staging-"))
    };

    let lama = ext.join(".kolaris-staging-lama");
    fs::create_dir(&lama).unwrap();
    fs::create_dir_all(ctx.config.join("staging")).unwrap();
    fs::write(ctx.config.join("staging/sisa"), lama.to_str().unwrap()).unwrap();

    std::os::unix::fs::symlink("/etc/hosts", ctx.ws.join("documents/tautan")).unwrap();
    let run = backup::backup(&ctx, Some(ext.to_str().unwrap())).unwrap();
    assert_eq!(run.status, "gagal", "{:?}", run.alasan);
    assert!(!lama.exists(), "sisa staging di tujuan harus disapu saat backup dimulai");
    assert!(run.alasan.unwrap().contains("Symlink") && run.paket.is_none());
    assert!(fs::read_dir(&ext).unwrap().next().is_none());
    assert_eq!(entri_staging(&ctx.config), 0);
    fs::remove_file(ctx.ws.join("documents/tautan")).unwrap();

    fs::set_permissions(&ext, std::os::unix::fs::PermissionsExt::from_mode(0o500)).unwrap();
    let run = backup::backup(&ctx, Some(ext.to_str().unwrap())).unwrap();
    fs::set_permissions(&ext, std::os::unix::fs::PermissionsExt::from_mode(0o700)).unwrap();
    assert_eq!((run.status.as_str(), run.paket.is_none()), ("tertunda", true), "{:?}", run.alasan);
    assert!(sepi(&ext) && entri_staging(&ctx.config) == 0);

    let (_, info) = minta(&app, "GET", "/api/backup", Value::Null).await;
    assert_eq!(info["runs"][1]["status"], "gagal");
    assert!(info["terakhirTerverifikasi"].is_null());

    let paket = paket_baru(&ctx, &ext);
    let baru = t.sub("ro/pulih");
    fs::create_dir(t.sub("ro")).unwrap();
    fs::set_permissions(t.sub("ro"), std::os::unix::fs::PermissionsExt::from_mode(0o500)).unwrap();
    let (s, v) = minta(&app, "POST", "/api/restore", json!({ "paket": paket, "direktoriBaru": baru })).await;
    fs::set_permissions(t.sub("ro"), std::os::unix::fs::PermissionsExt::from_mode(0o700)).unwrap();
    assert_eq!(s, 500, "{v}");
    assert!(!baru.exists() && sepi(&t.sub("ro")) && entri_staging(&ctx.config) == 0);
}

#[tokio::test]
async fn workspace_baru_bisa_menampung_action_setelah_orang_dan_proyek_ditambahkan() {
    let t = Tmp::baru();
    let ctx = buka(&t.sub("ws"), &t.sub("cfg"));
    let app = api::router(ctx.clone(), None);
    let (s, v) = minta(&app, "POST", "/api/actions", masukan()).await;
    assert_eq!(s, 422, "{v}");

    let orang = |id: &str, nama: &str| store::Orang { id: id.into(), nama: nama.into(), peran: " PM ".into() };
    let proyek = |id: &str, nama: &str| store::Proyek { id: id.into(), nama: nama.into(), singkat: "A".into(), kode: "ATL".into() };
    store::tambah_orang(&ctx, &orang("sekar", "Sekar")).unwrap();
    store::tambah_proyek(&ctx, &proyek("atlas", "Atlas")).unwrap();
    for galat in [
        store::tambah_orang(&ctx, &orang("sekar", "Lagi")).unwrap_err(),
        store::tambah_orang(&ctx, &orang("ari", "Ari")).unwrap_err(),
        store::tambah_orang(&ctx, &orang("dua kata", "X")).unwrap_err(),
        store::tambah_orang(&ctx, &orang("kosong", "  ")).unwrap_err(),
        store::tambah_proyek(&ctx, &proyek("atlas", "Lagi")).unwrap_err(),
        store::tambah_proyek(&ctx, &proyek("", "Tanpa id")).unwrap_err(),
    ] {
        assert_eq!(galat.status, StatusCode::UNPROCESSABLE_ENTITY, "{galat}");
    }

    let (_, orang_api) = minta(&app, "GET", "/api/people", Value::Null).await;
    assert_eq!(orang_api, json!([{ "id": "sekar", "nama": "Sekar", "peran": "PM" }]));
    let (s, a) = minta(&app, "POST", "/api/actions", masukan()).await;
    assert_eq!((s, a["id"].as_str(), a["key"].as_str()), (201, Some("a01"), Some("ACT-001")), "{a}");
}

#[tokio::test]
async fn setiap_transisi_dan_riwayatnya_gagal_bersama() {
    let t = Tmp::baru();
    let (ctx, app) = contoh(&t);
    let semua = || serde_json::to_value(store::daftar_action(&ctx).unwrap()).unwrap();
    let daftar = store::daftar_action(&ctx).unwrap();
    let selesai = daftar.iter().find(|a| a.status == "selesai" && !a.diarsipkan).unwrap().id.clone();
    let aktif = daftar.iter().find(|a| a.status != "selesai" && !a.diarsipkan).unwrap().id.clone();
    let mut ubah = masukan();
    ubah["judul"] = json!("Judul lain");
    let kasus = [
        ("dibuat", "POST", "/api/actions".to_string(), masukan()),
        ("diubah", "PUT", format!("/api/actions/{aktif}"), ubah),
        ("selesai", "POST", format!("/api/actions/{aktif}/selesai"), json!({ "hasil": "ok" })),
        ("dibuka-kembali", "POST", format!("/api/actions/{selesai}/buka-kembali"), json!({})),
        ("diarsipkan", "POST", format!("/api/actions/{aktif}/arsip"), json!({})),
    ];
    for (jenis, metode, uri, isi) in kasus {
        let sebelum = semua();
        ctx.conn()
            .execute_batch(&format!(
                "CREATE TRIGGER gagal BEFORE INSERT ON action_event WHEN NEW.jenis = '{jenis}' BEGIN SELECT RAISE(ABORT, 'x'); END;"
            ))
            .unwrap();
        let (s, v) = minta(&app, metode, &uri, isi).await;
        assert_eq!(s, 500, "{jenis}: {v}");
        assert_eq!(semua(), sebelum, "{jenis}");
        ctx.conn().execute_batch("DROP TRIGGER gagal").unwrap();
    }
}

#[tokio::test]
async fn penulis_lain_pada_database_yang_sama_tidak_membuat_penulisan_gagal() {
    let t = Tmp::baru();
    let (ctx, _) = contoh(&t);
    let db = ctx.ws.join("db/kolaris-ops.sqlite");
    let pekerja = std::thread::spawn(move || {
        let mut c = Connection::open(db).unwrap();
        c.busy_timeout(std::time::Duration::from_secs(5)).unwrap();
        for _ in 0..40 {
            let tx = c.transaction_with_behavior(rusqlite::TransactionBehavior::Immediate).unwrap();
            tx.execute("INSERT INTO settings (key, value) VALUES ('x', '1') ON CONFLICT(key) DO UPDATE SET value = value || '1'", []).unwrap();
            std::thread::sleep(std::time::Duration::from_millis(3));
            tx.commit().unwrap();
        }
    });
    for i in 0..40 {
        let mut isi: store::ActionInput = serde_json::from_value(masukan()).unwrap();
        isi.judul = format!("Tulis {i}");
        store::buat_action(&ctx, isi).unwrap();
    }
    pekerja.join().unwrap();
    assert_eq!(store::daftar_action(&ctx).unwrap().len(), 64);
}
