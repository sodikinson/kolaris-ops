use crate::backup;
use crate::store::{self, ActionInput, Ctx, Galat};
use axum::body::Bytes;
use axum::extract::{DefaultBodyLimit, Path, Request, State};
use axum::http::{HeaderMap, Method, StatusCode, header};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{any, get, post, put};
use axum::{Json, Router};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Arc;
use tower_http::services::{ServeDir, ServeFile};

type App = Arc<Ctx>;

pub const BATAS_ISI: usize = 256 * 1024;

impl IntoResponse for Galat {
    fn into_response(self) -> Response {
        (self.status, Json(&self)).into_response()
    }
}

fn urai<T: DeserializeOwned>(isi: &[u8]) -> Result<T, Galat> {
    serde_json::from_slice(isi).map_err(|_| {
        Galat::baru(
            StatusCode::BAD_REQUEST,
            "Isi permintaan bukan JSON yang valid.",
        )
    })
}

async fn blok<T, F>(app: App, kerja: F) -> Result<T, Galat>
where
    T: Send + 'static,
    F: FnOnce(&Ctx) -> Result<T, Galat> + Send + 'static,
{
    tokio::task::spawn_blocking(move || kerja(&app))
        .await
        .map_err(|_| {
            Galat::baru(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Terjadi galat internal.",
            )
        })?
}

fn host_boleh(c: &Ctx, host: &str) -> bool {
    host == format!("127.0.0.1:{}", c.port)
        || host == format!("localhost:{}", c.port)
        || c.dev_origin
            .as_deref()
            .and_then(|o| o.split_once("://"))
            .is_some_and(|(_, h)| h == host)
}

fn origin_boleh(c: &Ctx, origin: &str) -> bool {
    origin == format!("http://127.0.0.1:{}", c.port)
        || origin == format!("http://localhost:{}", c.port)
        || c.dev_origin.as_deref() == Some(origin)
}

fn isi_json(h: &HeaderMap) -> bool {
    h.get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(';').next())
        .is_some_and(|v| v.trim().eq_ignore_ascii_case("application/json"))
}

async fn penjaga(State(app): State<App>, req: Request, next: Next) -> Response {
    let h = req.headers();
    let host = h.get(header::HOST).and_then(|v| v.to_str().ok());
    if !host.is_some_and(|v| host_boleh(&app, &v.to_ascii_lowercase())) {
        return Galat::baru(StatusCode::FORBIDDEN, "Host permintaan tidak diizinkan.")
            .into_response();
    }
    let metode = req.method();
    if !matches!(*metode, Method::GET | Method::HEAD) {
        let origin_sah = h.get(header::ORIGIN).is_none_or(|o| {
            o.to_str()
                .is_ok_and(|o| origin_boleh(&app, &o.to_ascii_lowercase()))
        });
        if !origin_sah {
            return Galat::baru(StatusCode::FORBIDDEN, "Origin permintaan tidak diizinkan.")
                .into_response();
        }
        if *metode != Method::OPTIONS && !isi_json(h) {
            return Galat::baru(
                StatusCode::UNSUPPORTED_MEDIA_TYPE,
                "Permintaan harus berisi Content-Type: application/json.",
            )
            .into_response();
        }
    }
    let path = req.uri().path();
    let api = path == "/api" || path.starts_with("/api/");
    let jawaban = next.run(req).await;
    let status = jawaban.status();
    if api && !status.is_success() && !isi_json(jawaban.headers()) {
        let pesan = match status {
            StatusCode::BAD_REQUEST => "Permintaan tidak valid.",
            StatusCode::NOT_FOUND => "Tidak ditemukan.",
            StatusCode::METHOD_NOT_ALLOWED => "Metode tidak didukung.",
            StatusCode::PAYLOAD_TOO_LARGE => "Isi permintaan terlalu besar.",
            _ => "Permintaan ditolak.",
        };
        return Galat::baru(status, pesan).into_response();
    }
    jawaban
}

async fn tak_ada() -> Galat {
    Galat::baru(StatusCode::NOT_FOUND, "Tidak ditemukan.")
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct JawabMeta {
    #[serde(flatten)]
    meta: store::Meta,
    workspace_berikutnya: Option<String>,
}

async fn meta(State(app): State<App>) -> Json<JawabMeta> {
    Json(JawabMeta {
        meta: store::meta(&app),
        workspace_berikutnya: backup::workspace_berikutnya(&app.config, &app.ws),
    })
}

async fn orang(State(app): State<App>) -> Result<Json<Vec<store::Orang>>, Galat> {
    Ok(Json(blok(app, store::daftar_orang).await?))
}

async fn proyek(State(app): State<App>) -> Result<Json<Vec<store::Proyek>>, Galat> {
    Ok(Json(blok(app, store::daftar_proyek).await?))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DaftarAction {
    sekarang: String,
    hari_ini: String,
    items: Vec<store::ActionItem>,
}

async fn daftar_action(State(app): State<App>) -> Result<Json<DaftarAction>, Galat> {
    let m = store::meta(&app);
    Ok(Json(DaftarAction {
        sekarang: m.sekarang,
        hari_ini: m.hari_ini,
        items: blok(app, store::daftar_action).await?,
    }))
}

async fn buat_action(
    State(app): State<App>,
    isi: Bytes,
) -> Result<(StatusCode, Json<store::ActionItem>), Galat> {
    let d: ActionInput = urai(&isi)?;
    let item = blok(app, move |c| store::buat_action(c, d)).await?;
    Ok((StatusCode::CREATED, Json(item)))
}

async fn ubah_action(
    State(app): State<App>,
    Path(id): Path<String>,
    isi: Bytes,
) -> Result<Json<store::ActionItem>, Galat> {
    let d: ActionInput = urai(&isi)?;
    Ok(Json(
        blok(app, move |c| store::ubah_action(c, &id, d)).await?,
    ))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct IsiSelesai {
    hasil: String,
}

async fn selesai(
    State(app): State<App>,
    Path(id): Path<String>,
    isi: Bytes,
) -> Result<Json<store::ActionItem>, Galat> {
    let b: IsiSelesai = urai(&isi)?;
    Ok(Json(
        blok(app, move |c| store::selesaikan(c, &id, &b.hasil)).await?,
    ))
}

async fn buka_kembali(
    State(app): State<App>,
    Path(id): Path<String>,
) -> Result<Json<store::ActionItem>, Galat> {
    Ok(Json(blok(app, move |c| store::buka_kembali(c, &id)).await?))
}

async fn arsip(
    State(app): State<App>,
    Path(id): Path<String>,
) -> Result<Json<store::ActionItem>, Galat> {
    Ok(Json(blok(app, move |c| store::arsipkan(c, &id)).await?))
}

async fn info_backup(State(app): State<App>) -> Result<Json<backup::InfoBackup>, Galat> {
    Ok(Json(blok(app, backup::info_backup).await?))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct IsiTujuan {
    path: String,
}

async fn atur_tujuan(
    State(app): State<App>,
    isi: Bytes,
) -> Result<Json<serde_json::Value>, Galat> {
    let b: IsiTujuan = urai(&isi)?;
    let tujuan = blok(app, move |c| backup::atur_tujuan(c, &b.path)).await?;
    Ok(Json(serde_json::json!({ "tujuan": tujuan })))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct IsiBackup {
    tujuan: Option<String>,
}

async fn jalankan_backup(
    State(app): State<App>,
    isi: Bytes,
) -> Result<Json<backup::BackupRun>, Galat> {
    let b: IsiBackup = urai(&isi)?;
    Ok(Json(
        blok(app, move |c| backup::backup(c, b.tujuan.as_deref())).await?,
    ))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct IsiPaket {
    paket: String,
}

async fn validasi_restore(
    State(_): State<App>,
    isi: Bytes,
) -> Result<Json<backup::Validasi>, Galat> {
    let b: IsiPaket = urai(&isi)?;
    let hasil = tokio::task::spawn_blocking(move || backup::validasi_paket(&b.paket))
        .await
        .map_err(|_| {
            Galat::baru(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Terjadi galat internal.",
            )
        })?;
    Ok(Json(hasil))
}

#[derive(Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
struct IsiRestore {
    paket: String,
    direktori_baru: String,
}

async fn restore(
    State(app): State<App>,
    isi: Bytes,
) -> Result<Json<backup::HasilRestore>, Galat> {
    let b: IsiRestore = urai(&isi)?;
    Ok(Json(
        blok(app, move |c| {
            backup::restore(&c.ws, &c.config, &b.paket, &b.direktori_baru)
        })
        .await?,
    ))
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct IsiAktifkan {
    direktori: String,
}

async fn aktifkan(
    State(app): State<App>,
    isi: Bytes,
) -> Result<Json<serde_json::Value>, Galat> {
    let b: IsiAktifkan = urai(&isi)?;
    let dir = blok(app, move |c| backup::aktifkan(&c.config, &b.direktori)).await?;
    Ok(Json(serde_json::json!({
        "workspace": dir.to_string_lossy(),
        "perluRestart": true
    })))
}

pub fn router(app: App, web: Option<PathBuf>) -> Router {
    let api = Router::new()
        .route("/meta", get(meta))
        .route("/people", get(orang))
        .route("/projects", get(proyek))
        .route("/actions", get(daftar_action).post(buat_action))
        .route("/actions/{id}", put(ubah_action))
        .route("/actions/{id}/selesai", post(selesai))
        .route("/actions/{id}/buka-kembali", post(buka_kembali))
        .route("/actions/{id}/arsip", post(arsip))
        .route("/backup", get(info_backup).post(jalankan_backup))
        .route("/backup/tujuan", put(atur_tujuan))
        .route("/restore/validasi", post(validasi_restore))
        .route("/restore", post(restore))
        .route("/restore/aktifkan", post(aktifkan))
        .fallback(tak_ada)
        // ponytail: satu batas isi untuk semua kolom (tanpa batas per kolom); ketatkan per kolom bila UI membutuhkan.
        .layer(DefaultBodyLimit::max(BATAS_ISI))
        .with_state(app.clone());
    let router = Router::new()
        .nest("/api", api)
        .route("/api/", any(tak_ada));
    let router = match web {
        Some(dir) => router.fallback_service(
            ServeDir::new(&dir)
                .redirect_to_trailing_slash(false)
                .not_found_service(ServeFile::new(dir.join("404.html"))),
        ),
        None => router.fallback(tak_ada),
    };
    router.layer(middleware::from_fn_with_state(app, penjaga))
}
