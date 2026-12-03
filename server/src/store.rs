use axum::http::StatusCode;
use rusqlite::{params, Connection, OptionalExtension, Transaction, TransactionBehavior};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use std::fmt;
use std::os::unix::fs::MetadataExt;
use std::path::{Component, Path, PathBuf};
use std::sync::{Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub const SKEMA_VERSI: u32 = 1;
pub const BERKAS_DB: &str = "db/kolaris-ops.sqlite";
const SEED_DEMO: &str = include_str!("../seed/demo.json");
const PESAN_PERIKSA: &str = "Periksa isian yang ditandai.";
const STATUS_FORM: [&str; 4] = ["terbuka", "berjalan", "menunggu", "blocked"];
const JENIS_SUMBER: [&str; 4] = ["tiket", "standup", "meeting", "dokumen"];

// ponytail: trigger next_actor_id hanya menjaga INSERT/UPDATE action; menghapus atau mengganti id person tidak dicek untuk pihak berikutnya (PIC dijaga FK). Belum ada kode yang melakukannya; tambah migrasi dengan trigger BEFORE DELETE/UPDATE OF id pada person saat manajemen orang dibuat.
const MIGRASI: [&str; SKEMA_VERSI as usize] = [r#"
CREATE TABLE person (
  id    TEXT PRIMARY KEY CHECK (id <> '' AND id <> 'ari'),
  nama  TEXT NOT NULL CHECK (trim(nama) <> ''),
  peran TEXT NOT NULL
);
CREATE TABLE project (
  id      TEXT PRIMARY KEY CHECK (id <> ''),
  nama    TEXT NOT NULL CHECK (trim(nama) <> ''),
  singkat TEXT NOT NULL,
  kode    TEXT NOT NULL
);
CREATE TABLE action (
  id            TEXT PRIMARY KEY CHECK (id <> ''),
  key           TEXT NOT NULL CHECK (key <> ''),
  judul         TEXT NOT NULL CHECK (trim(judul) <> ''),
  project_id    TEXT NOT NULL REFERENCES project(id),
  pic_id        TEXT NOT NULL REFERENCES person(id),
  next_actor_id TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('terbuka','berjalan','menunggu','blocked','selesai')),
  follow_up     TEXT NOT NULL CHECK (date(follow_up) IS follow_up),
  deadline      TEXT NOT NULL CHECK (date(deadline) IS deadline),
  holding       INTEGER NOT NULL CHECK (holding IN (0, 1)),
  pertanyaan    TEXT CHECK (pertanyaan IS NULL OR trim(pertanyaan) <> ''),
  sumber        TEXT NOT NULL,
  selesai_pada  TEXT CHECK (selesai_pada IS NULL OR selesai_pada GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]*Z'),
  hasil         TEXT CHECK (hasil IS NULL OR trim(hasil) <> ''),
  diarsipkan    INTEGER NOT NULL DEFAULT 0 CHECK (diarsipkan IN (0, 1)),
  CHECK ((status = 'selesai') = (selesai_pada IS NOT NULL AND hasil IS NOT NULL)),
  CHECK ((selesai_pada IS NULL) = (hasil IS NULL))
);
CREATE TRIGGER action_pihak_berikutnya_ins BEFORE INSERT ON action
WHEN NEW.next_actor_id <> 'ari' AND NOT EXISTS (SELECT 1 FROM person WHERE id = NEW.next_actor_id)
BEGIN SELECT RAISE(ABORT, 'next_actor_id harus ari atau person'); END;
CREATE TRIGGER action_pihak_berikutnya_upd BEFORE UPDATE OF next_actor_id ON action
WHEN NEW.next_actor_id <> 'ari' AND NOT EXISTS (SELECT 1 FROM person WHERE id = NEW.next_actor_id)
BEGIN SELECT RAISE(ABORT, 'next_actor_id harus ari atau person'); END;
CREATE TABLE action_source (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  action_id TEXT NOT NULL REFERENCES action(id) ON DELETE CASCADE,
  jenis     TEXT NOT NULL CHECK (jenis IN ('tiket','standup','meeting','dokumen')),
  label     TEXT NOT NULL CHECK (trim(label) <> ''),
  ref       TEXT CHECK (ref IS NULL OR ref <> '')
);
CREATE TABLE action_event (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  action_id TEXT NOT NULL REFERENCES action(id) ON DELETE CASCADE,
  jenis     TEXT NOT NULL CHECK (jenis IN ('dibuat','diubah','selesai','dibuka-kembali','diarsipkan')),
  pada      TEXT NOT NULL CHECK (pada GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]*Z'),
  catatan   TEXT
);
CREATE TABLE backup_run (
  id           TEXT PRIMARY KEY,
  mulai_pada   TEXT NOT NULL,
  selesai_pada TEXT,
  tujuan       TEXT NOT NULL,
  paket        TEXT,
  ukuran_byte  INTEGER,
  skema_versi  INTEGER NOT NULL,
  checksum     TEXT,
  status       TEXT NOT NULL CHECK (status IN ('terverifikasi','tertunda','gagal')),
  alasan       TEXT,
  CHECK (status <> 'terverifikasi' OR (paket IS NOT NULL AND checksum IS NOT NULL AND selesai_pada IS NOT NULL))
);
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
"#];

#[derive(Debug, Serialize)]
pub struct Galat {
    #[serde(skip)]
    pub status: StatusCode,
    pub galat: String,
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub fields: BTreeMap<String, String>,
}

impl Galat {
    pub fn baru(status: StatusCode, galat: impl Into<String>) -> Self {
        Galat {
            status,
            galat: galat.into(),
            fields: BTreeMap::new(),
        }
    }

    pub fn dengan(mut self, field: &str, pesan: impl Into<String>) -> Self {
        self.fields.insert(field.to_string(), pesan.into());
        self
    }

    pub fn tidak_valid(galat: impl Into<String>) -> Self {
        Galat::baru(StatusCode::UNPROCESSABLE_ENTITY, galat)
    }
}

impl fmt::Display for Galat {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.galat)?;
        for (field, pesan) in self.fields.iter().filter(|(_, p)| **p != self.galat) {
            write!(f, " [{field}: {pesan}]")?;
        }
        Ok(())
    }
}

impl From<rusqlite::Error> for Galat {
    fn from(e: rusqlite::Error) -> Self {
        eprintln!("galat sqlite: {e}");
        Galat::baru(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Terjadi galat pada penyimpanan data.",
        )
    }
}

impl From<std::io::Error> for Galat {
    fn from(e: std::io::Error) -> Self {
        eprintln!("galat berkas: {e}");
        Galat::baru(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Terjadi galat pada berkas workspace.",
        )
    }
}

pub fn sekarang() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs() as i64)
}

fn sipil_dari_hari(hari: i64) -> (i64, i64, i64) {
    let z = hari + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + i64::from(m <= 2), m, d)
}

pub fn iso_utc(t: i64) -> String {
    let (y, m, d) = sipil_dari_hari(t.div_euclid(86_400));
    let s = t.rem_euclid(86_400);
    format!(
        "{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z",
        s / 3600,
        s % 3600 / 60,
        s % 60
    )
}

pub fn hari_wib(t: i64) -> String {
    let (y, m, d) = sipil_dari_hari((t + 7 * 3600).div_euclid(86_400));
    format!("{y:04}-{m:02}-{d:02}")
}

pub fn tanggal_valid(s: &str) -> bool {
    let b = s.as_bytes();
    if !s.is_ascii() || b.len() != 10 || b[4] != b'-' || b[7] != b'-' {
        return false;
    }
    let angka = |r: std::ops::Range<usize>| {
        let potong = &s[r];
        potong
            .bytes()
            .all(|c| c.is_ascii_digit())
            .then(|| potong.parse::<i64>().ok())
            .flatten()
    };
    let (Some(y), Some(m), Some(d)) = (angka(0..4), angka(5..7), angka(8..10)) else {
        return false;
    };
    let kabisat = y % 4 == 0 && (y % 100 != 0 || y % 400 == 0);
    let hari = match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if kabisat => 29,
        2 => 28,
        _ => return false,
    };
    y >= 1 && (1..=hari).contains(&d)
}

pub fn buat_dir(p: &Path) -> std::io::Result<()> {
    use std::os::unix::fs::DirBuilderExt;
    std::fs::DirBuilder::new()
        .recursive(true)
        .mode(0o700)
        .create(p)
}

pub fn path_absolut(teks: &str, nama: &str) -> Result<PathBuf, Galat> {
    let p = PathBuf::from(teks);
    if teks.trim().is_empty()
        || teks.contains('\0')
        || !p.is_absolute()
        || p.components().any(|c| c == Component::ParentDir)
    {
        return Err(Galat::tidak_valid("Path harus absolut dan tanpa '..'.")
            .dengan(nama, "Isi path absolut, misalnya /Volumes/Backup/kolaris."));
    }
    Ok(p)
}

pub fn kanonik_longgar(p: &Path) -> std::io::Result<PathBuf> {
    let mut sisa = Vec::new();
    let mut sekarang = p;
    loop {
        match sekarang.canonicalize() {
            Ok(c) => return Ok(sisa.iter().rev().fold(c, |a, n| a.join(n))),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                let (Some(nama), Some(induk)) = (sekarang.file_name(), sekarang.parent()) else {
                    return Err(e);
                };
                sisa.push(nama);
                sekarang = induk;
            }
            Err(e) => return Err(e),
        }
    }
}

pub fn dalam(akar: &Path, p: &Path) -> Result<bool, Galat> {
    let Ok(md) = akar.metadata() else {
        return Ok(false);
    };
    let identitas = (md.dev(), md.ino());
    Ok(kanonik_longgar(p)?
        .ancestors()
        .filter_map(|a| a.metadata().ok())
        .any(|m| (m.dev(), m.ino()) == identitas))
}

pub fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("..")
}

fn pangkas(t: &str) -> &str {
    t.trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}')
}

fn tx_tulis(conn: &mut Connection) -> rusqlite::Result<Transaction<'_>> {
    conn.transaction_with_behavior(TransactionBehavior::Immediate)
}

pub struct Ctx {
    pub db: Mutex<Connection>, // ponytail: satu koneksi di balik mutex cukup untuk satu pengguna; ganti ke pool bila ada beban paralel.
    pub ws: PathBuf,
    pub config: PathBuf,
    pub port: u16,
    pub dev_origin: Option<String>,
}

impl Ctx {
    pub fn buka(ws: &Path, config: &Path) -> Result<Ctx, Galat> {
        if dalam(&repo(), ws)? {
            return Err(Galat::baru(
                StatusCode::UNPROCESSABLE_ENTITY,
                "Workspace harus berada di luar repositori kolaris-ops.",
            ));
        }
        for sub in ["db", "documents", "knowledge", "cache/previews"] {
            buat_dir(&ws.join(sub))?;
        }
        buat_dir(config)?;
        let db = buka_db(&ws.join(BERKAS_DB))?;
        Ok(Ctx {
            db: Mutex::new(db),
            ws: ws.canonicalize()?,
            config: config.to_path_buf(),
            port: 0,
            dev_origin: None,
        })
    }

    pub fn conn(&self) -> MutexGuard<'_, Connection> {
        self.db.lock().unwrap_or_else(|e| e.into_inner())
    }
}

pub fn versi_db(conn: &Connection) -> rusqlite::Result<u32> {
    conn.query_row("PRAGMA user_version", [], |r| r.get(0))
}

pub fn pesan_versi_baru(versi: u32) -> String {
    format!(
        "Database memakai skema {versi}, lebih baru dari skema {SKEMA_VERSI} yang didukung aplikasi ini. Perbarui kolaris-ops."
    )
}

fn buka_db(path: &Path) -> Result<Connection, Galat> {
    let tak_terbaca = |e: rusqlite::Error| {
        Galat::baru(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Database tidak dapat dibuka: {e}"),
        )
    };
    let mut conn = Connection::open(path).map_err(tak_terbaca)?;
    conn.busy_timeout(Duration::from_secs(5))?;
    let versi = versi_db(&conn).map_err(tak_terbaca)?;
    if versi > SKEMA_VERSI {
        return Err(Galat::baru(StatusCode::CONFLICT, pesan_versi_baru(versi)));
    }
    conn.pragma_update(None, "foreign_keys", true)?;
    for (indeks, sql) in MIGRASI.iter().enumerate().skip(versi as usize) {
        let tx = conn.transaction()?;
        tx.execute_batch(sql)?;
        tx.execute_batch(&format!("PRAGMA user_version = {}", indeks + 1))?;
        tx.commit()?;
    }
    Ok(conn)
}

pub fn pengaturan(conn: &Connection, kunci: &str) -> rusqlite::Result<Option<String>> {
    conn.query_row("SELECT value FROM settings WHERE key = ?1", [kunci], |r| {
        r.get(0)
    })
    .optional()
}

pub fn simpan_pengaturan(conn: &Connection, kunci: &str, nilai: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [kunci, nilai],
    )
    .map(|_| ())
}

#[derive(Serialize, Deserialize)]
pub struct Orang {
    pub id: String,
    pub nama: String,
    pub peran: String,
}

#[derive(Serialize, Deserialize)]
pub struct Proyek {
    pub id: String,
    pub nama: String,
    pub singkat: String,
    pub kode: String,
}

#[derive(Serialize, Deserialize, Clone, PartialEq)]
pub struct Sumber {
    pub jenis: String,
    pub label: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub r#ref: Option<String>,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Riwayat {
    pub jenis: String,
    pub pada: String,
    pub catatan: Option<String>,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ActionItem {
    pub id: String,
    pub key: String,
    pub judul: String,
    pub project_id: String,
    pub pic_id: String,
    pub next_actor_id: String,
    pub status: String,
    pub follow_up: String,
    pub deadline: String,
    pub holding: bool,
    pub pertanyaan: Option<String>,
    pub sumber: String,
    pub selesai_pada: Option<String>,
    pub hasil: Option<String>,
    #[serde(default)]
    pub diarsipkan: bool,
    pub daftar_sumber: Vec<Sumber>,
    pub riwayat: Vec<Riwayat>,
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct ActionInput {
    pub judul: String,
    pub project_id: String,
    pub pic_id: String,
    pub next_actor_id: String,
    pub status: String,
    pub follow_up: String,
    pub deadline: String,
    pub holding: bool,
    pub pertanyaan: Option<String>,
    pub daftar_sumber: Vec<Sumber>,
    pub catatan_riwayat: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Meta {
    pub sekarang: String,
    pub hari_ini: String,
    pub skema_versi: u32,
    pub workspace: String,
}

pub fn meta(ctx: &Ctx) -> Meta {
    let t = sekarang();
    Meta {
        sekarang: iso_utc(t),
        hari_ini: hari_wib(t),
        skema_versi: SKEMA_VERSI,
        workspace: ctx.ws.to_string_lossy().into_owned(),
    }
}

pub fn daftar_orang(ctx: &Ctx) -> Result<Vec<Orang>, Galat> {
    let conn = ctx.conn();
    let mut st = conn.prepare("SELECT id, nama, peran FROM person ORDER BY rowid")?;
    let hasil = st
        .query_map([], |r| {
            Ok(Orang {
                id: r.get(0)?,
                nama: r.get(1)?,
                peran: r.get(2)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(hasil)
}

pub fn daftar_proyek(ctx: &Ctx) -> Result<Vec<Proyek>, Galat> {
    let conn = ctx.conn();
    let mut st = conn.prepare("SELECT id, nama, singkat, kode FROM project ORDER BY rowid")?;
    let hasil = st
        .query_map([], |r| {
            Ok(Proyek {
                id: r.get(0)?,
                nama: r.get(1)?,
                singkat: r.get(2)?,
                kode: r.get(3)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(hasil)
}

fn cek_master(conn: &Connection, tabel: &str, id: &str, nama: &str) -> Result<(), Galat> {
    let salah = |pesan: &str| Galat::tidak_valid(pesan);
    if id.is_empty() || id.contains(char::is_whitespace) || id == "ari" {
        return Err(salah("Id wajib diisi, tanpa spasi, dan bukan 'ari'."));
    }
    if pangkas(nama).is_empty() {
        return Err(salah("Nama wajib diisi."));
    }
    if ada(conn, tabel, id)? {
        return Err(salah("Id sudah dipakai."));
    }
    Ok(())
}

pub fn tambah_orang(ctx: &Ctx, o: &Orang) -> Result<(), Galat> {
    let conn = ctx.conn();
    cek_master(&conn, "person", &o.id, &o.nama)?;
    conn.execute(
        "INSERT INTO person (id, nama, peran) VALUES (?1, ?2, ?3)",
        params![o.id, pangkas(&o.nama), pangkas(&o.peran)],
    )?;
    Ok(())
}

pub fn tambah_proyek(ctx: &Ctx, p: &Proyek) -> Result<(), Galat> {
    let conn = ctx.conn();
    cek_master(&conn, "project", &p.id, &p.nama)?;
    conn.execute(
        "INSERT INTO project (id, nama, singkat, kode) VALUES (?1, ?2, ?3, ?4)",
        params![
            p.id,
            pangkas(&p.nama),
            pangkas(&p.singkat),
            pangkas(&p.kode)
        ],
    )?;
    Ok(())
}

fn muat(conn: &Connection, id: Option<&str>) -> rusqlite::Result<Vec<ActionItem>> {
    let mut sumber: HashMap<String, Vec<Sumber>> = HashMap::new();
    let mut st = conn.prepare(
        "SELECT action_id, jenis, label, ref FROM action_source WHERE (?1 IS NULL OR action_id = ?1) ORDER BY id",
    )?;
    for baris in st.query_map([id], |r| {
        Ok((
            r.get::<_, String>(0)?,
            Sumber {
                jenis: r.get(1)?,
                label: r.get(2)?,
                r#ref: r.get(3)?,
            },
        ))
    })? {
        let (aksi, s) = baris?;
        sumber.entry(aksi).or_default().push(s);
    }
    let mut riwayat: HashMap<String, Vec<Riwayat>> = HashMap::new();
    let mut st = conn.prepare(
        "SELECT action_id, jenis, pada, catatan FROM action_event WHERE (?1 IS NULL OR action_id = ?1) ORDER BY id",
    )?;
    for baris in st.query_map([id], |r| {
        Ok((
            r.get::<_, String>(0)?,
            Riwayat {
                jenis: r.get(1)?,
                pada: r.get(2)?,
                catatan: r.get(3)?,
            },
        ))
    })? {
        let (aksi, e) = baris?;
        riwayat.entry(aksi).or_default().push(e);
    }
    let mut st = conn.prepare(
        "SELECT id, key, judul, project_id, pic_id, next_actor_id, status, follow_up, deadline, holding, pertanyaan, sumber, selesai_pada, hasil, diarsipkan FROM action WHERE (?1 IS NULL OR id = ?1) ORDER BY rowid",
    )?;
    let hasil = st
        .query_map([id], |r| {
            let id: String = r.get(0)?;
            Ok(ActionItem {
                key: r.get(1)?,
                judul: r.get(2)?,
                project_id: r.get(3)?,
                pic_id: r.get(4)?,
                next_actor_id: r.get(5)?,
                status: r.get(6)?,
                follow_up: r.get(7)?,
                deadline: r.get(8)?,
                holding: r.get(9)?,
                pertanyaan: r.get(10)?,
                sumber: r.get(11)?,
                selesai_pada: r.get(12)?,
                hasil: r.get(13)?,
                diarsipkan: r.get(14)?,
                daftar_sumber: sumber.remove(&id).unwrap_or_default(),
                riwayat: riwayat.remove(&id).unwrap_or_default(),
                id,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(hasil)
}

pub fn daftar_action(ctx: &Ctx) -> Result<Vec<ActionItem>, Galat> {
    Ok(muat(&ctx.conn(), None)?)
}

fn ambil(conn: &Connection, id: &str) -> Result<ActionItem, Galat> {
    muat(conn, Some(id))?
        .pop()
        .ok_or_else(|| Galat::baru(StatusCode::NOT_FOUND, "Action tidak ditemukan."))
}

fn ada(conn: &Connection, tabel: &str, id: &str) -> rusqlite::Result<bool> {
    conn.query_row(
        &format!("SELECT EXISTS (SELECT 1 FROM {tabel} WHERE id = ?1)"),
        [id],
        |r| r.get(0),
    )
}

fn pola_tiket(label: &str) -> bool {
    let Some((awalan, nomor)) = label.split_once('-') else {
        return false;
    };
    let mut huruf = awalan.chars();
    huruf.next().is_some_and(|c| c.is_ascii_uppercase())
        && huruf.all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
        && !nomor.is_empty()
        && nomor.chars().all(|c| c.is_ascii_digit())
}

fn ringkas_sumber(daftar: &[Sumber]) -> String {
    if daftar.is_empty() {
        return "Dicatat manual".into();
    }
    daftar
        .iter()
        .map(|s| {
            if s.jenis == "tiket" {
                format!("Jira {}", s.label)
            } else {
                s.label.clone()
            }
        })
        .collect::<Vec<_>>()
        .join(", ")
}

fn validasi(
    conn: &Connection,
    d: &ActionInput,
    status_awal: Option<&str>,
) -> Result<Vec<Sumber>, Galat> {
    let mut galat = Galat::tidak_valid(PESAN_PERIKSA);
    if pangkas(&d.judul).is_empty() {
        galat = galat.dengan("judul", "Judul wajib diisi.");
    }
    if !ada(conn, "project", &d.project_id)? {
        galat = galat.dengan("projectId", "Pilih satu proyek.");
    }
    if !ada(conn, "person", &d.pic_id)? {
        galat = galat.dengan("picId", "Pilih satu PIC.");
    }
    if d.next_actor_id != "ari" && !ada(conn, "person", &d.next_actor_id)? {
        galat = galat.dengan("nextActorId", "Pilih pihak yang bertindak berikutnya.");
    }
    let selesai = d.status == "selesai";
    if status_awal == Some("selesai") && !selesai {
        galat = galat.dengan(
            "status",
            "Gunakan Buka kembali untuk mengubah status action yang sudah selesai.",
        );
    } else if !(STATUS_FORM.contains(&d.status.as_str())
        || selesai && status_awal == Some("selesai"))
    {
        galat = galat.dengan(
            "status",
            if selesai {
                "Gunakan Tandai selesai agar hasil dan waktunya tersimpan."
            } else {
                "Pilih status."
            },
        );
    }
    for (nama, nilai, label) in [
        ("followUp", &d.follow_up, "Tanggal follow-up"),
        ("deadline", &d.deadline, "Deadline hasil"),
    ] {
        if nilai.is_empty() {
            galat = galat.dengan(nama, format!("{label} wajib diisi."));
        } else if !tanggal_valid(nilai) {
            galat = galat.dengan(nama, format!("{label} tidak valid."));
        }
    }
    let mut normal = Vec::with_capacity(d.daftar_sumber.len());
    for (i, s) in d.daftar_sumber.iter().enumerate() {
        let label = pangkas(&s.label);
        let baku = if s.jenis == "tiket" {
            label.to_uppercase()
        } else {
            label.to_string()
        };
        let pesan = if !JENIS_SUMBER.contains(&s.jenis.as_str()) {
            Some("Jenis sumber tidak dikenal.")
        } else if label.is_empty() {
            Some("Isi rujukan sumber atau hapus barisnya.")
        } else if s.jenis == "tiket" && !pola_tiket(&baku) {
            Some("Kunci tiket berformat seperti ATL-118.")
        } else {
            None
        };
        if let Some(pesan) = pesan {
            galat = galat.dengan(&format!("daftarSumber.{i}"), pesan);
        }
        normal.push(Sumber {
            jenis: s.jenis.clone(),
            label: baku,
            r#ref: s.r#ref.clone().filter(|r| !r.is_empty()),
        });
    }
    if galat.fields.is_empty() {
        Ok(normal)
    } else {
        Err(galat)
    }
}

fn catat_peristiwa(
    tx: &Connection,
    id: &str,
    jenis: &str,
    pada: &str,
    catatan: Option<&str>,
) -> rusqlite::Result<()> {
    tx.execute(
        "INSERT INTO action_event (action_id, jenis, pada, catatan) VALUES (?1, ?2, ?3, ?4)",
        params![id, jenis, pada, catatan],
    )
    .map(|_| ())
}

fn ganti_sumber(tx: &Connection, id: &str, daftar: &[Sumber]) -> rusqlite::Result<()> {
    tx.execute("DELETE FROM action_source WHERE action_id = ?1", [id])?;
    for s in daftar {
        tx.execute(
            "INSERT INTO action_source (action_id, jenis, label, ref) VALUES (?1, ?2, ?3, ?4)",
            params![id, s.jenis, s.label, s.r#ref],
        )?;
    }
    Ok(())
}

fn kunci_lokal(id: &str) -> String {
    let nomor: String = id.chars().skip(1).collect();
    format!("ACT-{nomor:0>3}")
}

fn teks_opsional(t: &Option<String>) -> Option<String> {
    t.as_deref()
        .map(pangkas)
        .filter(|t| !t.is_empty())
        .map(str::to_string)
}

pub fn buat_action(ctx: &Ctx, d: ActionInput) -> Result<ActionItem, Galat> {
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    let daftar = validasi(&tx, &d, None)?;
    let nomor: i64 = tx.query_row(
        "SELECT COALESCE(MAX(CAST(SUBSTR(id, 2) AS INTEGER)), 0) + 1 FROM action WHERE id GLOB 'a[0-9]*'",
        [],
        |r| r.get(0),
    )?;
    let id = format!("a{nomor:02}");
    let key = daftar
        .iter()
        .find(|s| s.jenis == "tiket")
        .map_or_else(|| format!("ACT-{nomor:03}"), |s| s.label.clone());
    tx.execute(
        "INSERT INTO action (id, key, judul, project_id, pic_id, next_actor_id, status, follow_up, deadline, holding, pertanyaan, sumber) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
        params![
            id,
            key,
            pangkas(&d.judul),
            d.project_id,
            d.pic_id,
            d.next_actor_id,
            d.status,
            d.follow_up,
            d.deadline,
            d.holding,
            teks_opsional(&d.pertanyaan),
            ringkas_sumber(&daftar)
        ],
    )?;
    ganti_sumber(&tx, &id, &daftar)?;
    catat_peristiwa(&tx, &id, "dibuat", &iso_utc(sekarang()), None)?;
    tx.commit()?;
    ambil(&conn, &id)
}

pub fn ubah_action(ctx: &Ctx, id: &str, d: ActionInput) -> Result<ActionItem, Galat> {
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    let lama = ambil(&tx, id)?;
    if lama.diarsipkan {
        return Err(Galat::baru(
            StatusCode::CONFLICT,
            "Action di arsip tidak bisa diedit. Buka kembali dulu.",
        ));
    }
    let normal = validasi(&tx, &d, Some(&lama.status))?;
    let daftar: Vec<Sumber> = normal
        .into_iter()
        .map(|s| {
            if s.r#ref.is_some() && !lama.daftar_sumber.contains(&s) {
                Sumber { r#ref: None, ..s }
            } else {
                s
            }
        })
        .collect();
    let tiket: Vec<&str> = daftar
        .iter()
        .filter(|s| s.jenis == "tiket")
        .map(|s| s.label.as_str())
        .collect();
    let kunci_dari_tiket = lama
        .daftar_sumber
        .iter()
        .any(|s| s.jenis == "tiket" && s.label == lama.key);
    let key = if !kunci_dari_tiket || tiket.contains(&lama.key.as_str()) {
        lama.key.clone()
    } else {
        tiket
            .first()
            .map_or_else(|| kunci_lokal(&lama.id), |t| (*t).to_string())
    };
    let baru = ActionItem {
        key,
        judul: pangkas(&d.judul).to_string(),
        project_id: d.project_id.clone(),
        pic_id: d.pic_id.clone(),
        next_actor_id: d.next_actor_id.clone(),
        status: d.status.clone(),
        follow_up: d.follow_up.clone(),
        deadline: d.deadline.clone(),
        holding: d.holding,
        pertanyaan: teks_opsional(&d.pertanyaan),
        daftar_sumber: daftar,
        ..lama.clone()
    };
    let perubahan: Vec<&str> = [
        ("judul", lama.judul != baru.judul),
        ("proyek", lama.project_id != baru.project_id),
        ("PIC", lama.pic_id != baru.pic_id),
        ("pihak berikutnya", lama.next_actor_id != baru.next_actor_id),
        ("status", lama.status != baru.status),
        ("follow-up", lama.follow_up != baru.follow_up),
        ("deadline", lama.deadline != baru.deadline),
        ("pertanyaan", lama.pertanyaan != baru.pertanyaan),
        ("penanda Holding", lama.holding != baru.holding),
        ("sumber", lama.daftar_sumber != baru.daftar_sumber),
    ]
    .into_iter()
    .filter_map(|(nama, beda)| beda.then_some(nama))
    .collect();
    let catatan = teks_opsional(&d.catatan_riwayat);
    if perubahan.is_empty() && catatan.is_none() {
        return Ok(lama);
    }
    if !perubahan.is_empty() {
        let sumber = if perubahan.contains(&"sumber") {
            ringkas_sumber(&baru.daftar_sumber)
        } else {
            lama.sumber.clone()
        };
        tx.execute(
            "UPDATE action SET key = ?2, judul = ?3, project_id = ?4, pic_id = ?5, next_actor_id = ?6, status = ?7, follow_up = ?8, deadline = ?9, holding = ?10, pertanyaan = ?11, sumber = ?12 WHERE id = ?1",
            params![
                id,
                baru.key,
                baru.judul,
                baru.project_id,
                baru.pic_id,
                baru.next_actor_id,
                baru.status,
                baru.follow_up,
                baru.deadline,
                baru.holding,
                baru.pertanyaan,
                sumber
            ],
        )?;
        ganti_sumber(&tx, id, &baru.daftar_sumber)?;
    }
    let catatan = catatan.unwrap_or_else(|| format!("Diubah: {}", perubahan.join(", ")));
    catat_peristiwa(&tx, id, "diubah", &iso_utc(sekarang()), Some(&catatan))?;
    tx.commit()?;
    ambil(&conn, id)
}

pub fn selesaikan(ctx: &Ctx, id: &str, hasil: &str) -> Result<ActionItem, Galat> {
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    let lama = ambil(&tx, id)?;
    if lama.diarsipkan {
        return Err(Galat::baru(
            StatusCode::CONFLICT,
            "Action di arsip. Buka kembali dulu.",
        ));
    }
    if lama.status == "selesai" {
        return Err(Galat::baru(
            StatusCode::CONFLICT,
            "Action ini sudah selesai.",
        ));
    }
    let hasil = pangkas(hasil);
    if hasil.is_empty() {
        return Err(Galat::tidak_valid("Hasil wajib diisi.").dengan("hasil", "Hasil wajib diisi."));
    }
    let pada = iso_utc(sekarang());
    tx.execute(
        "UPDATE action SET status = 'selesai', selesai_pada = ?2, hasil = ?3 WHERE id = ?1",
        params![id, pada, hasil],
    )?;
    catat_peristiwa(&tx, id, "selesai", &pada, Some(hasil))?;
    tx.commit()?;
    ambil(&conn, id)
}

pub fn buka_kembali(ctx: &Ctx, id: &str) -> Result<ActionItem, Galat> {
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    let lama = ambil(&tx, id)?;
    let pada = iso_utc(sekarang());
    if lama.diarsipkan {
        tx.execute("UPDATE action SET diarsipkan = 0 WHERE id = ?1", [id])?;
        catat_peristiwa(
            &tx,
            id,
            "dibuka-kembali",
            &pada,
            Some("Dikeluarkan dari arsip."),
        )?;
    } else if lama.status == "selesai" {
        tx.execute(
            "UPDATE action SET status = 'terbuka', selesai_pada = NULL, hasil = NULL WHERE id = ?1",
            [id],
        )?;
        let catatan = lama.hasil.map(|h| format!("Hasil sebelumnya: {h}"));
        catat_peristiwa(&tx, id, "dibuka-kembali", &pada, catatan.as_deref())?;
    } else {
        return Err(Galat::baru(StatusCode::CONFLICT, "Action ini masih aktif."));
    }
    tx.commit()?;
    ambil(&conn, id)
}

pub fn arsipkan(ctx: &Ctx, id: &str) -> Result<ActionItem, Galat> {
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    if ambil(&tx, id)?.diarsipkan {
        return Err(Galat::baru(
            StatusCode::CONFLICT,
            "Action ini sudah di arsip.",
        ));
    }
    tx.execute("UPDATE action SET diarsipkan = 1 WHERE id = ?1", [id])?;
    catat_peristiwa(&tx, id, "diarsipkan", &iso_utc(sekarang()), None)?;
    tx.commit()?;
    ambil(&conn, id)
}

#[derive(Deserialize)]
struct Seed {
    people: Vec<Orang>,
    projects: Vec<Proyek>,
    actions: Vec<ActionItem>,
}

pub fn seed_demo(ctx: &Ctx) -> Result<usize, Galat> {
    let seed: Seed = serde_json::from_str(SEED_DEMO).map_err(|e| {
        Galat::baru(
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Seed demo rusak: {e}"),
        )
    })?;
    let mut conn = ctx.conn();
    let tx = tx_tulis(&mut conn)?;
    for tabel in ["action", "person", "project"] {
        let jumlah: i64 =
            tx.query_row(&format!("SELECT COUNT(*) FROM {tabel}"), [], |r| r.get(0))?;
        if jumlah > 0 {
            return Err(Galat::baru(
                StatusCode::CONFLICT,
                "Workspace sudah berisi data; seed-demo hanya untuk workspace kosong.",
            ));
        }
    }
    for o in &seed.people {
        tx.execute(
            "INSERT INTO person (id, nama, peran) VALUES (?1, ?2, ?3)",
            params![o.id, o.nama, o.peran],
        )?;
    }
    for p in &seed.projects {
        tx.execute(
            "INSERT INTO project (id, nama, singkat, kode) VALUES (?1, ?2, ?3, ?4)",
            params![p.id, p.nama, p.singkat, p.kode],
        )?;
    }
    for a in &seed.actions {
        tx.execute(
            "INSERT INTO action (id, key, judul, project_id, pic_id, next_actor_id, status, follow_up, deadline, holding, pertanyaan, sumber, selesai_pada, hasil, diarsipkan) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)",
            params![
                a.id,
                a.key,
                a.judul,
                a.project_id,
                a.pic_id,
                a.next_actor_id,
                a.status,
                a.follow_up,
                a.deadline,
                a.holding,
                a.pertanyaan,
                a.sumber,
                a.selesai_pada,
                a.hasil,
                a.diarsipkan
            ],
        )?;
        ganti_sumber(&tx, &a.id, &a.daftar_sumber)?;
        for e in &a.riwayat {
            catat_peristiwa(&tx, &a.id, &e.jenis, &e.pada, e.catatan.as_deref())?;
        }
    }
    tx.commit()?;
    Ok(seed.actions.len())
}
