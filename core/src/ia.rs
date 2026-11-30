//! Módulos de IA que se descargan solo cuando la persona pulsa «Descargar» y se guardan en la carpeta de datos de la app.
//! Hoy: Real-ESRGAN (subir resolución de dibujos ×4). Todo corre en el computador, sin subir imágenes a ningún servidor.
use anyhow::{anyhow, Result};
use std::io::Read;
use std::path::{Path, PathBuf};

pub struct Modulo {
    pub id: &'static str,
    pub nombre: &'static str,
    pub detalle: &'static str,
    pub licencia: &'static str,
    pub mb: u32,
    pub accion: &'static str,
    pub url_windows: &'static str,
    pub url_linux: &'static str,
}

pub const MODULOS: &[Modulo] = &[Modulo {
    id: "realesrgan",
    nombre: "Mejorar imagen ×4 (Real-ESRGAN)",
    detalle: "Sube la resolución de dibujos y deja las líneas nítidas. Usa tu tarjeta de video (AMD, Nvidia o Intel).",
    licencia: "MIT",
    mb: 46,
    accion: "🖼 Mejorar una imagen…",
    url_windows: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip",
    url_linux: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-ubuntu.zip",
},
Modulo {
    id: "vtracer",
    nombre: "Convertir a vector (VTracer)",
    detalle: "Pasa un dibujo a SVG: se puede agrandar sin perder calidad. Ideal para dibujos de colores planos y línea gruesa.",
    licencia: "MIT",
    mb: 2,
    accion: "✏️ Convertir una imagen a vector…",
    url_windows: "https://github.com/visioncortex/vtracer/releases/download/1.0.0-alpha.4/vtracer-x86_64-pc-windows-msvc.zip",
    url_linux: "https://github.com/visioncortex/vtracer/releases/download/1.0.0-alpha.4/vtracer-x86_64-unknown-linux-musl.tar.gz",
}];

pub fn modulo(id: &str) -> Option<&'static Modulo> { MODULOS.iter().find(|m| m.id == id) }
pub fn carpeta(base: &Path, id: &str) -> PathBuf { base.join("ia").join(id) }
fn exe(base: &Path) -> PathBuf { carpeta(base, "realesrgan").join(if cfg!(windows) { "realesrgan-ncnn-vulkan.exe" } else { "realesrgan-ncnn-vulkan" }) }

fn exe_vt(base: &Path) -> PathBuf { carpeta(base, "vtracer").join(if cfg!(windows) { "vtracer.exe" } else { "vtracer" }) }

pub fn instalado(base: &Path, id: &str) -> bool {
    match id {
        "vtracer" => exe_vt(base).exists(),
        "realesrgan" => exe(base).exists() && carpeta(base, id).join("models/realesrgan-x4plus-anime.bin").exists() && carpeta(base, id).join("models/realesrgan-x4plus-anime.param").exists(),
        _ => false,
    }
}

/// Archivos del zip que sí se guardan: el programa, sus librerías y el modelo para dibujos (se omiten el video de ejemplo y los modelos grandes de fotos).
fn se_guarda(nombre: &str) -> bool {
    let n = nombre.replace('\\', "/").to_lowercase();
    if n.ends_with('/') { return false; }
    if n.starts_with("models/") { return n.starts_with("models/realesrgan-x4plus-anime."); }
    !(n.ends_with(".mp4") || n.ends_with(".jpg") || n.ends_with(".md"))
}

pub fn instalar(base: &Path, id: &str, progreso: impl FnMut(u64, u64)) -> Result<()> {
    let m = modulo(id).ok_or_else(|| anyhow!("módulo desconocido"))?;
    let url = if cfg!(windows) { m.url_windows } else { m.url_linux };
    let dir = carpeta(base, id);
    std::fs::create_dir_all(&dir)?;
    let zip_ruta = dir.join(if url.ends_with(".tar.gz") { "descarga.tar.gz" } else { "descarga.zip" });
    crate::actualizar::descargar(url, &zip_ruta, progreso)?;
    desde_zip(base, id, &zip_ruta)
}

/// Instala desde un zip ya descargado (lo usa `instalar`, y las pruebas).
pub fn desde_zip(base: &Path, id: &str, zip_ruta: &Path) -> Result<()> {
    let dir = carpeta(base, id);
    std::fs::create_dir_all(&dir)?;
    let r = if zip_ruta.to_string_lossy().ends_with(".tar.gz") { extraer_tgz(zip_ruta, &dir) } else { extraer(zip_ruta, &dir) };
    let _ = std::fs::remove_file(zip_ruta);
    r?;
    if !instalado(base, id) { let _ = std::fs::remove_dir_all(&dir); return Err(anyhow!("el archivo descargado no traía lo esperado")); }
    Ok(())
}

fn extraer(zip_ruta: &Path, dir: &Path) -> Result<()> {
    let mut za = zip::ZipArchive::new(std::fs::File::open(zip_ruta)?)?;
    for i in 0..za.len() {
        let mut f = za.by_index(i)?;
        if f.is_dir() { continue; }
        let Some(rel) = f.enclosed_name() else { continue };
        if !se_guarda(&rel.to_string_lossy()) { continue; }
        let destino = dir.join(&rel);
        if let Some(p) = destino.parent() { std::fs::create_dir_all(p)?; }
        let mut buf = Vec::with_capacity(f.size() as usize);
        f.read_to_end(&mut buf)?;
        std::fs::write(&destino, &buf)?;
        #[cfg(unix)] { use std::os::unix::fs::PermissionsExt; let _ = std::fs::set_permissions(&destino, std::fs::Permissions::from_mode(0o755)); }
    }
    Ok(())
}

fn extraer_tgz(ruta: &Path, dir: &Path) -> Result<()> {
    let mut a = tar::Archive::new(flate2::read::GzDecoder::new(std::fs::File::open(ruta)?));
    for e in a.entries()? {
        let mut e = e?;
        if !e.header().entry_type().is_file() { continue; }
        let Some(nombre) = e.path()?.file_name().map(|n| n.to_owned()) else { continue };
        let destino = dir.join(nombre);
        let mut buf = Vec::new(); e.read_to_end(&mut buf)?;
        std::fs::write(&destino, &buf)?;
        #[cfg(unix)] { use std::os::unix::fs::PermissionsExt; let _ = std::fs::set_permissions(&destino, std::fs::Permissions::from_mode(0o755)); }
    }
    Ok(())
}

/// Convierte `entrada` en SVG. `fiel` = más colores y degradados (archivo más pesado); si no, colores planos.
pub fn vectorizar(base: &Path, entrada: &Path, salida: &Path, fiel: bool) -> Result<()> {
    if !instalado(base, "vtracer") { return Err(anyhow!("Falta descargar el módulo «Convertir a vector»")); }
    if !entrada.exists() { return Err(anyhow!("no encuentro la imagen")); }
    let mut c = std::process::Command::new(exe_vt(base));
    c.arg("-i").arg(entrada).arg("-o").arg(salida).args(["-m", "spline"]);
    if fiel { c.args(["-f", "3", "-p", "8", "-g", "8"]); } else { c.args(["-f", "8", "-p", "6", "-g", "16"]); }
    #[cfg(windows)] { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    let o = c.output()?;
    if !o.status.success() || !salida.exists() {
        let t = String::from_utf8_lossy(&o.stderr);
        return Err(anyhow!("no se pudo convertir a vector: {}", t.lines().last().unwrap_or("error desconocido")));
    }
    Ok(())
}

pub fn borrar(base: &Path, id: &str) -> Result<()> {
    let d = carpeta(base, id);
    if d.exists() { std::fs::remove_dir_all(&d)?; }
    Ok(())
}

/// Sube la resolución ×4 de `entrada` (png/jpg/webp) y guarda un PNG en `salida`.
pub fn mejorar(base: &Path, entrada: &Path, salida: &Path) -> Result<()> {
    if !instalado(base, "realesrgan") { return Err(anyhow!("Falta descargar el módulo «Mejorar imagen»")); }
    if !entrada.exists() { return Err(anyhow!("no encuentro la imagen")); }
    let dir = carpeta(base, "realesrgan");
    let lanzar = |gpu: Option<&str>| -> Result<std::process::Output> {
        let mut c = std::process::Command::new(exe(base));
        c.current_dir(&dir).arg("-i").arg(entrada).arg("-o").arg(salida).args(["-n", "realesrgan-x4plus-anime", "-s", "4", "-f", "png", "-t", "200", "-m"]).arg(dir.join("models"));
        if let Some(g) = gpu { c.args(["-g", g]); }
        #[cfg(windows)] { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
        Ok(c.output()?)
    };
    let mut o = lanzar(None)?;
    if !o.status.success() || !salida.exists() { let _ = std::fs::remove_file(salida); o = lanzar(Some("0"))?; }
    if !o.status.success() || !salida.exists() {
        let t = String::from_utf8_lossy(&o.stderr);
        let fin: String = t.lines().rev().take(3).collect::<Vec<_>>().into_iter().rev().collect::<Vec<_>>().join(" | ");
        return Err(anyhow!("no se pudo mejorar la imagen (¿tu tarjeta de video no admite Vulkan?). Detalle: {fin}"));
    }
    Ok(())
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test] fn filtra_el_zip() {
        assert!(se_guarda("realesrgan-ncnn-vulkan.exe")); assert!(se_guarda("vcomp140.dll"));
        assert!(se_guarda("models/realesrgan-x4plus-anime.bin")); assert!(se_guarda("models/realesrgan-x4plus-anime.param"));
        assert!(!se_guarda("models/realesrgan-x4plus.bin")); assert!(!se_guarda("onepiece_demo.mp4")); assert!(!se_guarda("input.jpg")); assert!(!se_guarda("models/"));
    }
    #[test] fn sin_modulo_no_mejora() {
        let d = std::env::temp_dir().join("atr_ia_vacio");
        assert!(!instalado(&d, "realesrgan")); assert!(mejorar(&d, Path::new("x.png"), Path::new("y.png")).is_err());
        assert!(instalar(&d, "otro", |_, _| {}).is_err());
    }
    /// Prueba real con internet: ATRAPA_PRUEBA_RED=1 ATRAPA_TGZ=v.tar.gz ATRAPA_ZIP=x.zip ATRAPA_IMG=y.png cargo test ia_real -- --nocapture
    #[test] fn ia_real() {
        if std::env::var("ATRAPA_PRUEBA_RED").is_err() { return; }
        let d = std::env::temp_dir().join("atr_ia_real"); let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap(); let z = d.join("copia.zip"); std::fs::copy(std::env::var("ATRAPA_ZIP").unwrap(), &z).unwrap();
        desde_zip(&d, "realesrgan", &z).unwrap();
        assert!(instalado(&d, "realesrgan"));
        let ent = std::env::var("ATRAPA_IMG").unwrap(); let sal = d.join("sal.png");
        mejorar(&d, Path::new(&ent), &sal).unwrap();
        assert!(std::fs::metadata(&sal).unwrap().len() > 1000);
        borrar(&d, "realesrgan").unwrap(); assert!(!instalado(&d, "realesrgan"));
        let tz = d.join("v.tar.gz"); std::fs::create_dir_all(&d).unwrap(); std::fs::copy(std::env::var("ATRAPA_TGZ").unwrap(), &tz).unwrap();
        desde_zip(&d, "vtracer", &tz).unwrap(); assert!(instalado(&d, "vtracer"));
        let svg = d.join("s.svg"); vectorizar(&d, Path::new(&ent), &svg, false).unwrap();
        assert!(std::fs::read_to_string(&svg).unwrap().contains("<svg"));
        let svg2 = d.join("s2.svg"); vectorizar(&d, Path::new(&ent), &svg2, true).unwrap(); assert!(svg2.exists());
    }
}
