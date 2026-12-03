mod api;
mod backup;
mod store;
#[cfg(test)]
mod tests;

use std::env;
use std::path::{Path, PathBuf};
use std::process::{Command, ExitCode};
use std::sync::Arc;
use store::Ctx;

const BANTUAN: &str = "Pemakaian:
  kolaris-ops [serve] [--workspace <dir>] [--port <n>] [--web <dir>] [--no-open] [--dev-origin <origin>]
  kolaris-ops seed-demo [--workspace <dir>]
  kolaris-ops backup [--workspace <dir>] [--tujuan <dir>]
  kolaris-ops restore <paket> <direktori-baru> [--aktifkan]
  kolaris-ops tambah-orang <id> <nama> <peran> [--workspace <dir>]
  kolaris-ops tambah-proyek <id> <nama> <singkat> <kode> [--workspace <dir>]";

struct Opsi {
    workspace: Option<String>,
    port: u16,
    web: Option<String>,
    no_open: bool,
    dev_origin: Option<String>,
    tujuan: Option<String>,
    aktifkan: bool,
    posisi: Vec<String>,
}

fn urai(args: &[String], boleh: &[&str]) -> Result<Opsi, String> {
    let mut o = Opsi {
        workspace: None,
        port: 4310,
        web: None,
        no_open: false,
        dev_origin: None,
        tujuan: None,
        aktifkan: false,
        posisi: Vec::new(),
    };
    let mut it = args.iter();
    while let Some(a) = it.next() {
        if !a.starts_with("--") {
            o.posisi.push(a.clone());
            continue;
        }
        if !boleh.contains(&a.as_str()) {
            return Err(format!("Opsi {a} tidak berlaku untuk perintah ini.\n{BANTUAN}"));
        }
        match a.as_str() {
            "--no-open" => o.no_open = true,
            "--aktifkan" => o.aktifkan = true,
            _ => {
                let nilai = it.next().ok_or(format!("Opsi {a} butuh nilai."))?.clone();
                match a.as_str() {
                    "--workspace" => o.workspace = Some(nilai),
                    "--web" => o.web = Some(nilai),
                    "--dev-origin" => o.dev_origin = Some(nilai),
                    "--tujuan" => o.tujuan = Some(nilai),
                    _ => {
                        o.port = nilai
                            .parse()
                            .map_err(|_| "Port harus angka 0-65535.".to_string())?;
                    }
                }
            }
        }
    }
    Ok(o)
}

fn dir_config() -> Result<PathBuf, String> {
    let home = env::var("HOME").map_err(|_| "HOME tidak diset.".to_string())?;
    Ok(PathBuf::from(home).join("Library/Application Support/kolaris-ops"))
}

fn tentukan(arg: Option<&str>, config: &Path) -> Result<PathBuf, String> {
    backup::tentukan_workspace(arg, env::var("KOLARIS_WORKSPACE").ok().as_deref(), config)
}

fn lokasi(arg: Option<&str>) -> Result<(PathBuf, PathBuf), String> {
    let config = dir_config()?;
    Ok((tentukan(arg, &config)?, config))
}

fn absolut(p: &str) -> Result<String, String> {
    let a = std::path::absolute(p).map_err(|e| e.to_string())?;
    let k = store::kanonik_longgar(&a).map_err(|e| e.to_string())?;
    Ok(k.to_string_lossy().into_owned())
}

fn cari_web(arg: Option<String>) -> Result<Option<PathBuf>, String> {
    if let Some(a) = arg {
        let p = PathBuf::from(a);
        return if p.is_dir() {
            Ok(Some(p))
        } else {
            Err(format!("Folder --web tidak ditemukan: {}", p.display()))
        };
    }
    let kandidat = [
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../web/dist"),
        PathBuf::from("web/dist"),
    ];
    let ketemu = kandidat.into_iter().find(|p| p.is_dir());
    if ketemu.is_none() {
        eprintln!("web/dist tidak ditemukan; hanya API yang dilayani. Jalankan ./mulai.sh atau pnpm build di web/.");
    }
    Ok(ketemu)
}

fn normal_origin(o: &str) -> Result<String, String> {
    let o = o.trim_end_matches('/').to_ascii_lowercase();
    let host = o
        .strip_prefix("http://")
        .or_else(|| o.strip_prefix("https://"))
        .unwrap_or("");
    if host.is_empty() || host.contains(['/', ' ']) {
        return Err("--dev-origin harus berbentuk http://host:port.".into());
    }
    Ok(o)
}

fn serve(o: Opsi) -> Result<(), String> {
    let (ws, config) = lokasi(o.workspace.as_deref())?;
    let web = cari_web(o.web)?;
    let dev_origin = o.dev_origin.as_deref().map(normal_origin).transpose()?;
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    runtime.block_on(async {
        let listener = tokio::net::TcpListener::bind(("127.0.0.1", o.port))
            .await
            .map_err(|e| format!("Port {} tidak dapat dipakai: {e}", o.port))?;
        let port = listener.local_addr().map_err(|e| e.to_string())?.port();
        let dibersihkan = backup::bersihkan_staging(&config);
        if dibersihkan > 0 {
            eprintln!("{dibersihkan} direktori staging sisa operasi terputus dibersihkan.");
        }
        let mut ctx = Ctx::buka(&ws, &config).map_err(|e| e.to_string())?;
        ctx.port = port;
        ctx.dev_origin = dev_origin;
        let url = format!("http://127.0.0.1:{port}");
        println!("kolaris-ops berjalan di {url} (workspace: {})", ctx.ws.display());
        if !o.no_open && Command::new("open").arg(&url).spawn().is_err() {
            eprintln!("Browser tidak dapat dibuka otomatis; buka {url} secara manual.");
        }
        axum::serve(listener, api::router(Arc::new(ctx), web))
            .await
            .map_err(|e| e.to_string())
    })
}

fn cetak<T: serde::Serialize>(nilai: &T) {
    println!("{}", serde_json::to_string_pretty(nilai).unwrap_or_default());
}

fn jalankan(args: Vec<String>) -> Result<(), String> {
    let (perintah, sisa) = match args.split_first() {
        Some((p, sisa)) if !p.starts_with("--") => (p.as_str(), sisa),
        _ => ("serve", &args[..]),
    };
    match perintah {
        "serve" => {
            let o = urai(
                sisa,
                &["--workspace", "--port", "--web", "--no-open", "--dev-origin"],
            )?;
            serve(o)
        }
        "seed-demo" => {
            let o = urai(sisa, &["--workspace"])?;
            let (ws, config) = lokasi(o.workspace.as_deref())?;
            let ctx = Ctx::buka(&ws, &config).map_err(|e| e.to_string())?;
            let n = store::seed_demo(&ctx).map_err(|e| e.to_string())?;
            println!("{n} action demo dimuat ke {}", ctx.ws.display());
            Ok(())
        }
        "backup" => {
            let o = urai(sisa, &["--workspace", "--tujuan"])?;
            let (ws, config) = lokasi(o.workspace.as_deref())?;
            let ctx = Ctx::buka(&ws, &config).map_err(|e| e.to_string())?;
            let tujuan = o.tujuan.as_deref().map(absolut).transpose()?;
            let run = backup::backup(&ctx, tujuan.as_deref()).map_err(|e| e.to_string())?;
            cetak(&run);
            if run.status == "terverifikasi" {
                Ok(())
            } else {
                Err(format!("Backup {}.", run.status))
            }
        }
        "restore" => {
            let o = urai(sisa, &["--aktifkan"])?;
            let [paket, baru] = o.posisi.as_slice() else {
                return Err(format!("restore butuh <paket> dan <direktori-baru>.\n{BANTUAN}"));
            };
            let config = dir_config()?;
            // restore harus tetap bisa jalan bila workspace aktif hilang (drive terlepas).
            let ws = tentukan(None, &config).unwrap_or_else(|_| config.join("workspace"));
            let hasil = backup::restore(&ws, &config, &absolut(paket)?, &absolut(baru)?)
                .map_err(|e| e.to_string())?;
            cetak(&hasil);
            if o.aktifkan {
                let dir = backup::aktifkan(&config, &hasil.direktori).map_err(|e| e.to_string())?;
                println!("Workspace aktif berikutnya: {}. Mulai ulang kolaris-ops.", dir.display());
            }
            Ok(())
        }
        "tambah-orang" => {
            let o = urai(sisa, &["--workspace"])?;
            let [id, nama, peran] = o.posisi.as_slice() else {
                return Err(format!("tambah-orang butuh <id> <nama> <peran>.\n{BANTUAN}"));
            };
            let (ws, config) = lokasi(o.workspace.as_deref())?;
            let ctx = Ctx::buka(&ws, &config).map_err(|e| e.to_string())?;
            let orang = store::Orang {
                id: id.clone(),
                nama: nama.clone(),
                peran: peran.clone(),
            };
            store::tambah_orang(&ctx, &orang).map_err(|e| e.to_string())?;
            println!("Orang {id} ditambahkan ke {}", ctx.ws.display());
            Ok(())
        }
        "tambah-proyek" => {
            let o = urai(sisa, &["--workspace"])?;
            let [id, nama, singkat, kode] = o.posisi.as_slice() else {
                return Err(format!(
                    "tambah-proyek butuh <id> <nama> <singkat> <kode>.\n{BANTUAN}"
                ));
            };
            let (ws, config) = lokasi(o.workspace.as_deref())?;
            let ctx = Ctx::buka(&ws, &config).map_err(|e| e.to_string())?;
            let proyek = store::Proyek {
                id: id.clone(),
                nama: nama.clone(),
                singkat: singkat.clone(),
                kode: kode.clone(),
            };
            store::tambah_proyek(&ctx, &proyek).map_err(|e| e.to_string())?;
            println!("Proyek {id} ditambahkan ke {}", ctx.ws.display());
            Ok(())
        }
        "--help" | "-h" | "help" => {
            println!("{BANTUAN}");
            Ok(())
        }
        lain => Err(format!("Perintah tidak dikenal: {lain}\n{BANTUAN}")),
    }
}

fn main() -> ExitCode {
    match jalankan(env::args().skip(1).collect()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(pesan) => {
            eprintln!("kolaris-ops: {pesan}");
            ExitCode::FAILURE
        }
    }
}
