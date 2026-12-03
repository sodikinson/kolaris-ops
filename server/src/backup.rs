use crate::store::{
    buat_dir, dalam, iso_utc, kanonik_longgar, path_absolut, pengaturan, pesan_versi_baru, repo,
    sekarang, simpan_pengaturan, versi_db, Ctx, Galat, BERKAS_DB, SKEMA_VERSI,
};
use axum::http::StatusCode;
use rusqlite::{backup::Backup, params, Connection, OpenFlags};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::{self, Read, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const VERSI_PAKET: i64 = 1;
const AWALAN_STAGING: &str = ".kolaris-staging-";
const KUNCI_TUJUAN: &str = "backup_tujuan";
const TABEL_WAJIB: &str =
    "SELECT 1 FROM person, project, action, action_source, action_event, backup_run, settings";

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Entri {
    path: String,
    ukuran_byte: u64,
    sha256: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Manifest {
    versi_paket: i64,
    versi_skema: i64,
    dibuat_pada: String,
    berkas: Vec<Entri>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct BackupRun {
    pub id: String,
    pub mulai_pada: String,
    pub selesai_pada: Option<String>,
    pub tujuan: String,
    pub paket: Option<String>,
    pub ukuran_byte: Option<i64>,
    pub skema_versi: u32,
    pub checksum: Option<String>,
    pub status: String,
    pub alasan: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InfoBackup {
    pub tujuan: Option<String>,
    pub runs: Vec<BackupRun>,
    pub terakhir_terverifikasi: Option<BackupRun>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Validasi {
    pub valid: bool,
    pub masalah: Vec<String>,
    pub skema_versi: Option<i64>,
    pub dibuat_pada: Option<String>,
}

#[derive(Serialize)]
pub struct Verifikasi {
    pub actions: i64,
    pub integritas: String,
}

#[derive(Serialize)]
pub struct HasilRestore {
    pub direktori: String,
    pub verifikasi: Verifikasi,
}

fn lain(e: impl ToString) -> io::Error {
    io::Error::other(e.to_string())
}

fn unik() -> String {
    static URUT: AtomicU64 = AtomicU64::new(0);
    let nano = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_nanos());
    format!(
        "{nano:x}-{:x}-{:x}",
        std::process::id(),
        URUT.fetch_add(1, Ordering::Relaxed)
    )
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn hash(path: &Path, salin_ke: Option<&Path>) -> io::Result<(u64, String)> {
    let mut f = File::open(path)?;
    let mut ke = salin_ke.map(File::create).transpose()?;
    let mut h = Sha256::new();
    let mut buf = vec![0u8; 64 * 1024];
    let mut total = 0u64;
    loop {
        let n = f.read(&mut buf)?;
        if n == 0 {
            if let Some(ke) = ke {
                ke.sync_all()?;
            }
            return Ok((total, hex(h.finalize().as_slice())));
        }
        h.update(&buf[..n]);
        if let Some(ke) = ke.as_mut() {
            ke.write_all(&buf[..n])?;
        }
        total += n as u64;
    }
}

fn tulis_sinkron(path: &Path, isi: &[u8]) -> io::Result<()> {
    let mut f = File::create(path)?;
    f.write_all(isi)?;
    f.sync_all()
}

pub(crate) struct Staging {
    dir: PathBuf,
    entri: PathBuf,
    _kunci: File,
}

// Satu berkas entri per operasi, dikunci (flock) selama operasi hidup: pembersih melewati entri terkunci, dan tidak ada daftar bersama yang bisa balapan.
pub(crate) fn daftarkan_staging(config: &Path, dir: PathBuf) -> io::Result<Staging> {
    let induk = config.join("staging");
    buat_dir(&induk)?;
    let sementara = induk.join(format!(".{}", unik()));
    let mut f = File::create_new(&sementara)?;
    f.lock()?;
    f.write_all(dir.to_string_lossy().as_bytes())?;
    f.sync_all()?;
    let entri = induk.join(unik());
    fs::rename(&sementara, &entri)?;
    Ok(Staging {
        dir,
        entri,
        _kunci: f,
    })
}

pub(crate) fn staging_selesai(s: Staging) {
    let hilang = match fs::remove_dir_all(&s.dir) {
        Ok(()) => true,
        Err(e) => e.kind() == io::ErrorKind::NotFound,
    };
    if hilang {
        let _ = fs::remove_file(&s.entri);
    }
}

pub fn bersihkan_staging(config: &Path) -> usize {
    let Ok(daftar) = fs::read_dir(config.join("staging")) else {
        return 0;
    };
    let mut terhapus = 0;
    for e in daftar.flatten() {
        if e.file_name().to_string_lossy().starts_with('.') {
            continue;
        }
        let Ok(mut f) = File::open(e.path()) else {
            continue;
        };
        if f.try_lock().is_err() {
            continue;
        }
        let mut teks = String::new();
        let _ = f.read_to_string(&mut teks);
        let dir = Path::new(&teks);
        let bernama_staging = dir
            .file_name()
            .and_then(|n| n.to_str())
            .is_some_and(|n| n.starts_with(AWALAN_STAGING));
        if bernama_staging && dir.symlink_metadata().is_ok() {
            if fs::remove_dir_all(dir).is_err() {
                continue;
            }
            terhapus += 1;
        } else if bernama_staging && !dir.parent().is_some_and(Path::is_dir) {
            continue;
        }
        let _ = fs::remove_file(e.path());
    }
    terhapus
}

fn jelajah(
    akar: &Path,
    rel: &str,
    berkas: &mut Vec<String>,
    symlink: &mut Vec<String>,
) -> io::Result<()> {
    for e in fs::read_dir(akar.join(rel))? {
        let e = e?;
        let nama = e.file_name().to_string_lossy().into_owned();
        let r = if rel.is_empty() {
            nama
        } else {
            format!("{rel}/{nama}")
        };
        let t = e.file_type()?;
        if t.is_symlink() {
            symlink.push(r);
        } else if t.is_dir() {
            jelajah(akar, &r, berkas, symlink)?;
        } else if t.is_file() {
            berkas.push(r);
        }
    }
    Ok(())
}

fn salin_pohon(src: &Path, dst: &Path, rel: &str, entri: &mut Vec<Entri>) -> io::Result<()> {
    buat_dir(dst)?;
    for e in fs::read_dir(src)? {
        let e = e?;
        let t = e.file_type()?;
        let nama = e.file_name();
        let (s, d) = (e.path(), dst.join(&nama));
        let r = format!("{rel}/{}", nama.to_string_lossy());
        if t.is_symlink() {
            return Err(lain(format!(
                "Symlink di workspace tidak didukung backup: {r}"
            )));
        } else if t.is_dir() {
            salin_pohon(&s, &d, &r, entri)?;
        } else if t.is_file() {
            let (ukuran_byte, sha256) = hash(&s, Some(&d))?;
            entri.push(Entri {
                path: r,
                ukuran_byte,
                sha256,
            });
        }
    }
    Ok(())
}

fn path_aman(p: &str) -> bool {
    let path = Path::new(p);
    !p.is_empty()
        && !p.contains('\0')
        && !path.is_absolute()
        && path.components().all(|c| matches!(c, Component::Normal(_)))
        && (p == BERKAS_DB || p.starts_with("documents/") || p.starts_with("knowledge/"))
}

fn integritas_ok(conn: &Connection) -> rusqlite::Result<bool> {
    let hasil: String = conn.query_row("PRAGMA integrity_check", [], |r| r.get(0))?;
    Ok(hasil == "ok")
}

fn buka_baca(path: &Path) -> rusqlite::Result<Connection> {
    Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)
}

fn periksa(dir: &Path, masalah: &mut Vec<String>) -> Option<Manifest> {
    if !dir.is_dir() {
        masalah.push("Folder paket tidak ditemukan.".into());
        return None;
    }
    let (mut berkas, mut symlink) = (Vec::new(), Vec::new());
    if jelajah(dir, "", &mut berkas, &mut symlink).is_err() {
        masalah.push("Isi paket tidak dapat dibaca.".into());
        return None;
    }
    if !symlink.is_empty() {
        masalah.push(format!(
            "Paket berisi symlink ({}) dan ditolak.",
            symlink.join(", ")
        ));
        return None;
    }
    let manifest = dir.join("manifest.json");
    let Some(bytes) = fs::symlink_metadata(&manifest)
        .ok()
        .filter(|m| m.is_file())
        .and_then(|_| fs::read(&manifest).ok())
    else {
        masalah.push("manifest.json tidak ada, bukan berkas biasa, atau tidak terbaca.".into());
        return None;
    };
    let Ok(m) = serde_json::from_slice::<Manifest>(&bytes) else {
        masalah.push("manifest.json tidak valid.".into());
        return None;
    };
    if m.versi_paket != VERSI_PAKET {
        masalah.push(format!(
            "Versi paket {} tidak dikenali. Aplikasi ini membaca paket versi {VERSI_PAKET}.",
            m.versi_paket
        ));
        return Some(m);
    }
    if m.versi_skema < 1 {
        masalah.push(format!(
            "Versi skema {} pada manifest tidak valid.",
            m.versi_skema
        ));
    } else if m.versi_skema > i64::from(SKEMA_VERSI) {
        masalah.push(format!(
            "Paket memakai skema {}, lebih baru dari skema {SKEMA_VERSI} yang didukung aplikasi ini. Perbarui kolaris-ops lalu coba lagi.",
            m.versi_skema
        ));
    }
    if !m.berkas.iter().any(|b| b.path == BERKAS_DB) {
        masalah.push(format!(
            "Manifest tidak mencantumkan snapshot SQLite ({BERKAS_DB})."
        ));
    }
    let mut terlihat = HashSet::new();
    for b in &m.berkas {
        if !path_aman(&b.path) {
            masalah.push(format!(
                "Path {} tidak aman: harus relatif, tanpa '..', dan berada di db/, documents/ atau knowledge/.",
                b.path
            ));
            continue;
        }
        if !terlihat.insert(b.path.as_str()) {
            masalah.push(format!("{} tercantum dua kali di manifest.", b.path));
            continue;
        }
        let penuh = dir.join(&b.path);
        match fs::symlink_metadata(&penuh) {
            Err(e) if e.kind() == io::ErrorKind::NotFound => masalah.push(format!(
                "{} tercantum di manifest tetapi tidak ada di paket.",
                b.path
            )),
            Err(_) => masalah.push(format!("{} tidak dapat dibaca.", b.path)),
            Ok(md) if !md.is_file() => {
                masalah.push(format!("{} bukan berkas biasa.", b.path));
            }
            Ok(_) => match hash(&penuh, None) {
                Err(_) => masalah.push(format!("{} tidak dapat dibaca.", b.path)),
                Ok((ukuran, _)) if ukuran != b.ukuran_byte => masalah.push(format!(
                    "Ukuran {} tidak cocok dengan manifest. Berkas rusak atau tidak lengkap.",
                    b.path
                )),
                Ok((_, sha)) if !sha.eq_ignore_ascii_case(&b.sha256) => masalah.push(format!(
                    "Checksum {} tidak cocok dengan manifest. Berkas rusak atau berubah setelah backup.",
                    b.path
                )),
                Ok(_) => {}
            },
        }
    }
    for r in &berkas {
        let tercatat = terlihat.contains(r.as_str());
        // Finder menambahkan .DS_Store ke folder yang dibuka; bukan isi backup.
        let diabaikan = r == "manifest.json" || r.rsplit('/').next() == Some(".DS_Store");
        if !tercatat && !diabaikan {
            masalah.push(format!(
                "{r} ada di paket tetapi tidak tercantum di manifest."
            ));
        }
    }
    if masalah.is_empty() {
        let snapshot = buka_baca(&dir.join(BERKAS_DB)).and_then(|c| {
            let integritas = integritas_ok(&c)?;
            let lengkap = c.prepare(TABEL_WAJIB).is_ok();
            Ok((versi_db(&c)?, integritas, lengkap))
        });
        match snapshot {
            Err(_) => masalah.push("Snapshot SQLite tidak dapat dibuka.".into()),
            Ok((_, false, _)) => {
                masalah.push("Snapshot SQLite gagal pemeriksaan integritas.".into());
            }
            Ok((_, _, false)) => masalah.push(
                "Snapshot SQLite bukan database kolaris-ops: tabel yang diharapkan tidak lengkap."
                    .into(),
            ),
            Ok((versi, _, _)) if i64::from(versi) != m.versi_skema => masalah.push(format!(
                "Versi skema snapshot ({versi}) berbeda dari manifest ({}).",
                m.versi_skema
            )),
            Ok(_) => {}
        }
    }
    Some(m)
}

pub fn validasi_paket(teks: &str) -> Validasi {
    let mut masalah = Vec::new();
    let manifest = match path_absolut(teks, "paket") {
        Ok(dir) => periksa(&dir, &mut masalah),
        Err(_) => {
            masalah.push("Path paket harus absolut dan tanpa '..'.".into());
            None
        }
    };
    Validasi {
        valid: masalah.is_empty(),
        masalah,
        skema_versi: manifest.as_ref().map(|m| m.versi_skema),
        dibuat_pada: manifest.map(|m| m.dibuat_pada),
    }
}

fn tolak_dalam(akar: &Path, nama: &str, p: &Path, field: &str) -> Result<(), Galat> {
    if dalam(akar, p)? {
        return Err(
            Galat::tidak_valid(format!("Folder tidak boleh berada di dalam {nama}."))
                .dengan(field, format!("Pilih folder di luar {nama}.")),
        );
    }
    Ok(())
}

fn tolak_terlarang(ws: &Path, p: &Path, field: &str) -> Result<(), Galat> {
    tolak_dalam(ws, "workspace aktif", p, field)?;
    tolak_dalam(&repo(), "repositori kolaris-ops", p, field)
}

pub fn info_backup(ctx: &Ctx) -> Result<InfoBackup, Galat> {
    let conn = ctx.conn();
    let mut st = conn.prepare(
        "SELECT id, mulai_pada, selesai_pada, tujuan, paket, ukuran_byte, skema_versi, checksum, status, alasan FROM backup_run ORDER BY mulai_pada DESC, rowid DESC",
    )?;
    let runs: Vec<BackupRun> = st
        .query_map([], |r| {
            Ok(BackupRun {
                id: r.get(0)?,
                mulai_pada: r.get(1)?,
                selesai_pada: r.get(2)?,
                tujuan: r.get(3)?,
                paket: r.get(4)?,
                ukuran_byte: r.get(5)?,
                skema_versi: r.get(6)?,
                checksum: r.get(7)?,
                status: r.get(8)?,
                alasan: r.get(9)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(InfoBackup {
        tujuan: pengaturan(&conn, KUNCI_TUJUAN)?,
        terakhir_terverifikasi: runs.iter().find(|r| r.status == "terverifikasi").cloned(),
        runs,
    })
}

pub fn atur_tujuan(ctx: &Ctx, path: &str) -> Result<String, Galat> {
    let p = path_absolut(path, "path")?;
    if !p.is_dir() {
        return Err(Galat::tidak_valid("Folder tujuan tidak ditemukan.").dengan(
            "path",
            "Folder tidak ditemukan. Sambungkan drive lalu pilih ulang.",
        ));
    }
    let kanon = p.canonicalize()?;
    tolak_terlarang(&ctx.ws, &kanon, "path")?;
    let teks = kanon.to_string_lossy().into_owned();
    simpan_pengaturan(&ctx.conn(), KUNCI_TUJUAN, &teks)?;
    Ok(teks)
}

fn catat_run(ctx: &Ctx, mut run: BackupRun) -> Result<BackupRun, Galat> {
    run.selesai_pada = Some(iso_utc(sekarang()));
    ctx.conn().execute(
        "INSERT INTO backup_run (id, mulai_pada, selesai_pada, tujuan, paket, ukuran_byte, skema_versi, checksum, status, alasan) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
        params![
            run.id,
            run.mulai_pada,
            run.selesai_pada,
            run.tujuan,
            run.paket,
            run.ukuran_byte,
            run.skema_versi,
            run.checksum,
            run.status,
            run.alasan
        ],
    )?;
    Ok(run)
}

pub fn backup(ctx: &Ctx, tujuan: Option<&str>) -> Result<BackupRun, Galat> {
    let diminta = match tujuan {
        Some(t) => Some(t.to_string()),
        None => pengaturan(&ctx.conn(), KUNCI_TUJUAN)?,
    };
    let mut run = BackupRun {
        id: format!("bk-{}", unik()),
        mulai_pada: iso_utc(sekarang()),
        selesai_pada: None,
        tujuan: diminta.clone().unwrap_or_default(),
        paket: None,
        ukuran_byte: None,
        skema_versi: SKEMA_VERSI,
        checksum: None,
        status: "tertunda".into(),
        alasan: None,
    };
    let Some(diminta) = diminta else {
        run.alasan = Some("Folder tujuan backup belum dipilih.".into());
        return catat_run(ctx, run);
    };
    let dest = path_absolut(&diminta, "tujuan")?;
    tolak_terlarang(&ctx.ws, &dest, "tujuan")?;
    if !dest.is_dir() {
        run.alasan = Some("Folder tujuan tidak ditemukan. Sambungkan drive lalu coba lagi.".into());
        return catat_run(ctx, run);
    }
    bersihkan_staging(&ctx.config);
    let staging = daftarkan_staging(
        &ctx.config,
        dest.join(format!("{AWALAN_STAGING}{}", unik())),
    )?;
    if let Err(e) = buat_dir(&staging.dir) {
        staging_selesai(staging);
        run.alasan = Some(format!("Folder tujuan tidak dapat ditulis ({}).", e.kind()));
        return catat_run(ctx, run);
    }
    match kerjakan(ctx, &dest, &staging.dir) {
        Ok((paket, ukuran, checksum)) => {
            run.status = "terverifikasi".into();
            run.paket = Some(paket.to_string_lossy().into_owned());
            run.ukuran_byte = Some(ukuran);
            run.checksum = Some(checksum);
        }
        Err(e) => {
            run.status = "gagal".into();
            run.alasan = Some(format!("Backup gagal: {e}"));
        }
    }
    staging_selesai(staging);
    catat_run(ctx, run)
}

fn kerjakan(ctx: &Ctx, dest: &Path, staging: &Path) -> io::Result<(PathBuf, i64, String)> {
    buat_dir(&staging.join("db"))?;
    {
        let conn = ctx.conn();
        let mut salinan = Connection::open(staging.join(BERKAS_DB)).map_err(lain)?;
        Backup::new(&conn, &mut salinan)
            .and_then(|b| b.run_to_completion(256, Duration::ZERO, None))
            .map_err(lain)?;
    }
    let db = staging.join(BERKAS_DB);
    File::open(&db)?.sync_all()?;
    let (ukuran_byte, sha256) = hash(&db, None)?;
    let mut entri = vec![Entri {
        path: BERKAS_DB.into(),
        ukuran_byte,
        sha256,
    }];
    // ponytail: dokumen disalin tanpa mengunci penulisan; Tahap 1 belum menulis ke documents/knowledge. Tahap 4: tahan impor selama snapshot.
    for sub in ["documents", "knowledge"] {
        salin_pohon(&ctx.ws.join(sub), &staging.join(sub), sub, &mut entri)?;
    }
    entri.sort_by(|a, b| a.path.cmp(&b.path));
    let total: u64 = entri.iter().map(|e| e.ukuran_byte).sum();
    let manifest = Manifest {
        versi_paket: VERSI_PAKET,
        versi_skema: i64::from(SKEMA_VERSI),
        dibuat_pada: iso_utc(sekarang()),
        berkas: entri,
    };
    let isi = serde_json::to_vec_pretty(&manifest).map_err(lain)?;
    tulis_sinkron(&staging.join("manifest.json"), &isi)?;
    let verifikasi = validasi_paket(&staging.to_string_lossy());
    if !verifikasi.valid {
        return Err(lain(format!(
            "verifikasi salinan gagal: {}",
            verifikasi.masalah.join(" ")
        )));
    }
    let cap = iso_utc(sekarang()).replace(['-', ':'], "");
    let mut paket = dest.join(format!("kolaris-ops-{cap}"));
    for urut in 2.. {
        if !paket.exists() {
            break;
        }
        paket = dest.join(format!("kolaris-ops-{cap}-{urut}"));
    }
    fs::rename(staging, &paket)?;
    File::open(dest)?.sync_all()?;
    let checksum = hex(Sha256::digest(&isi).as_slice());
    Ok((paket, (total + isi.len() as u64) as i64, checksum))
}

fn pulihkan(paket: &Path, staging: &Path, m: &Manifest) -> io::Result<i64> {
    for sub in ["db", "documents", "knowledge", "cache/previews"] {
        buat_dir(&staging.join(sub))?;
    }
    for b in &m.berkas {
        let ke = staging.join(&b.path);
        if let Some(induk) = ke.parent() {
            buat_dir(induk)?;
        }
        fs::copy(paket.join(&b.path), &ke)?;
        File::open(&ke)?.sync_all()?;
    }
    for b in &m.berkas {
        let (ukuran, sha) = hash(&staging.join(&b.path), None)?;
        if ukuran != b.ukuran_byte || !sha.eq_ignore_ascii_case(&b.sha256) {
            return Err(lain(format!(
                "salinan {} berbeda dari paket; paket mungkin berubah saat restore",
                b.path
            )));
        }
    }
    let conn = buka_baca(&staging.join(BERKAS_DB)).map_err(lain)?;
    if !integritas_ok(&conn).map_err(lain)? {
        return Err(lain("database hasil restore gagal pemeriksaan integritas"));
    }
    conn.query_row("SELECT COUNT(*) FROM action", [], |r| r.get(0))
        .map_err(lain)
}

pub fn restore(ws: &Path, config: &Path, paket: &str, baru: &str) -> Result<HasilRestore, Galat> {
    let mut masalah = Vec::new();
    let manifest = match path_absolut(paket, "paket") {
        Ok(p) => periksa(&p, &mut masalah),
        Err(_) => {
            masalah.push("Path paket harus absolut dan tanpa '..'.".into());
            None
        }
    };
    let Some(manifest) = manifest.filter(|_| masalah.is_empty()) else {
        return Err(Galat::tidak_valid(
            "Paket backup tidak lulus validasi. Workspace aktif tidak diubah.",
        )
        .dengan("paket", masalah.join(" ")));
    };
    let paket = Path::new(paket).canonicalize()?;
    let target = kanonik_longgar(&path_absolut(baru, "direktoriBaru")?)?;
    let salah = |pesan: &str| Galat::tidak_valid(pesan).dengan("direktoriBaru", pesan);
    tolak_terlarang(ws, &target, "direktoriBaru")?;
    if dalam(&paket, &target)? || dalam(&target, &paket)? {
        return Err(salah(
            "Direktori baru tidak boleh tumpang tindih dengan paket.",
        ));
    }
    if target.exists() && (!target.is_dir() || fs::read_dir(&target)?.next().is_some()) {
        return Err(salah("Direktori baru harus belum ada atau kosong."));
    }
    let Some(induk) = target.parent().filter(|i| i.is_dir()) else {
        return Err(salah("Folder induk direktori baru tidak ditemukan."));
    };
    let staging = daftarkan_staging(config, induk.join(format!("{AWALAN_STAGING}{}", unik())))?;
    let hasil = buat_dir(&staging.dir)
        .and_then(|()| pulihkan(&paket, &staging.dir, &manifest))
        .and_then(|actions| {
            fs::rename(&staging.dir, &target)?;
            File::open(induk)?.sync_all()?;
            Ok(actions)
        });
    staging_selesai(staging);
    match hasil {
        Ok(actions) => Ok(HasilRestore {
            direktori: target.to_string_lossy().into_owned(),
            verifikasi: Verifikasi {
                actions,
                integritas: "ok".into(),
            },
        }),
        Err(e) => Err(Galat::baru(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Restore gagal: {e}. Workspace aktif tidak diubah."),
        )),
    }
}

pub fn aktifkan(config: &Path, direktori: &str) -> Result<PathBuf, Galat> {
    let salah = |pesan: &str| Galat::tidak_valid(pesan).dengan("direktori", pesan);
    let p = path_absolut(direktori, "direktori")?
        .canonicalize()
        .map_err(|_| salah("Direktori tidak ditemukan."))?;
    tolak_dalam(&repo(), "repositori kolaris-ops", &p, "direktori")?;
    let conn = buka_baca(&p.join(BERKAS_DB)).map_err(|_| salah("Bukan workspace kolaris-ops."))?;
    let versi = versi_db(&conn).map_err(|_| salah("Bukan workspace kolaris-ops."))?;
    if versi > SKEMA_VERSI {
        return Err(salah(&pesan_versi_baru(versi)));
    }
    if !integritas_ok(&conn).unwrap_or(false) {
        return Err(salah("Database workspace gagal pemeriksaan integritas."));
    }
    buat_dir(config)?;
    let tujuan = config.join("aktif.txt");
    let sementara = config.join("aktif.txt.tmp");
    tulis_sinkron(&sementara, p.to_string_lossy().as_bytes())?;
    fs::rename(&sementara, &tujuan)?;
    Ok(p)
}

pub fn tentukan_workspace(
    arg: Option<&str>,
    env: Option<&str>,
    config: &Path,
) -> Result<PathBuf, String> {
    let dipilih = arg
        .filter(|a| !a.is_empty())
        .or(env.filter(|e| !e.is_empty()));
    if let Some(teks) = dipilih {
        return Ok(std::path::absolute(teks).unwrap_or_else(|_| PathBuf::from(teks)));
    }
    let pointer = config.join("aktif.txt");
    match fs::read_to_string(&pointer) {
        Ok(teks) if !teks.trim().is_empty() => {
            let ws = PathBuf::from(teks.trim());
            if ws.join(BERKAS_DB).is_file() {
                Ok(ws)
            } else {
                Err(format!(
                    "Workspace aktif {} (dari restore --aktifkan) tidak ditemukan atau tidak berisi database. Sambungkan drive-nya, atau hapus {} untuk memakai workspace bawaan.",
                    ws.display(),
                    pointer.display()
                ))
            }
        }
        _ => Ok(config.join("workspace")),
    }
}

pub fn workspace_berikutnya(config: &Path, berjalan: &Path) -> Option<String> {
    let teks = fs::read_to_string(config.join("aktif.txt")).ok()?;
    let tercatat = PathBuf::from(teks.trim());
    let sama = tercatat == berjalan
        || tercatat
            .canonicalize()
            .ok()
            .zip(berjalan.canonicalize().ok())
            .is_some_and(|(a, b)| a == b);
    (!teks.trim().is_empty() && !sama).then(|| tercatat.to_string_lossy().into_owned())
}
