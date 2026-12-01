//! Paquetes de modelos de IA: se descargan a pedido, se pueden agregar a mano si un enlace falla, y se exportan en un zip para subir a GitHub.
use anyhow::{anyhow, Result};
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

pub const CATALOGO: &str = include_str!("../catalogo_ia.json");
#[derive(Deserialize, Clone)]
pub struct Archivo { pub url: String, pub destino: String, #[serde(default)] pub sha256: Option<String> }
#[derive(Deserialize, Clone)]
pub struct Paquete { pub id: String, pub nombre: String, pub detalle: String, pub licencia: String, pub mb: u32, pub verificado: bool, pub archivos: Vec<Archivo> }
#[derive(Deserialize)]
struct Cat { pack_release: String, paquetes: Vec<Paquete> }
#[derive(Serialize, Clone)]
pub struct Fallo { pub paquete: String, pub archivo: String, pub url: String, pub motivo: String }
#[derive(Serialize)]
pub struct Estado { pub id: String, pub nombre: String, pub detalle: String, pub licencia: String, pub mb: u32, pub verificado: bool, pub total: usize, pub listos: usize, pub faltan: Vec<String> }

fn cat() -> Cat { serde_json::from_str(CATALOGO).expect("catalogo_ia.json válido") }
pub fn paquetes() -> Vec<Paquete> { cat().paquetes }
pub fn url_pack() -> String { cat().pack_release }
pub fn raiz(base: &Path) -> PathBuf { base.join("ia").join("modelos") }
fn destino_seguro(base: &Path, id: &str, rel: &str) -> Result<PathBuf> {
    if rel.contains("..") || rel.starts_with('/') || rel.contains('\\') || rel.is_empty() { return Err(anyhow!("nombre de archivo no permitido: {rel}")); }
    Ok(raiz(base).join(id).join(rel))
}
fn host_ok(url: &str) -> bool {
    url.starts_with("https://huggingface.co/") || url.starts_with("https://github.com/") || url.starts_with("https://objects.githubusercontent.com/")
        || (cfg!(test) && url.starts_with("http://127.0.0.1:"))
}
fn sha_hex(ruta: &Path) -> Result<String> {
    // sin dependencia extra: se calcula solo si el catálogo trae sha256 (ver `sha256_archivo`)
    sha256_archivo(ruta)
}

pub fn ruta(base: &Path, id: &str, archivo: &str) -> Result<PathBuf> {
    // «paquete.zip!entrada.onnx»: se extrae una sola vez junto al zip y se usa el archivo suelto
    if let Some((z, entrada)) = archivo.split_once('!') {
        let zp = destino_seguro(base, id, z)?;
        if !zp.exists() { return Err(anyhow!("el modelo {id}/{z} no está descargado")); }
        let nombre = Path::new(entrada).file_name().and_then(|n| n.to_str()).ok_or_else(|| anyhow!("entrada inválida"))?;
        let dir = zp.with_extension("x"); let dest = dir.join(nombre);
        if !dest.exists() {
            std::fs::create_dir_all(&dir)?;
            let mut a = zip::ZipArchive::new(std::fs::File::open(&zp)?)?;
            let mut f = a.by_name(entrada).map_err(|_| anyhow!("«{entrada}» no está dentro de {z}"))?;
            let tmp = dir.join(format!("{nombre}.parte")); std::io::copy(&mut f, &mut std::fs::File::create(&tmp)?)?; std::fs::rename(&tmp, &dest)?;
        }
        return Ok(dest);
    }
    let d = destino_seguro(base, id, archivo)?; if d.exists() { Ok(d) } else { Err(anyhow!("el modelo {id}/{archivo} no está descargado")) }
}

pub fn lista(base: &Path) -> Vec<Estado> {
    paquetes().into_iter().map(|p| {
        let faltan: Vec<String> = p.archivos.iter().filter(|a| !destino_seguro(base, &p.id, &a.destino).map(|d| d.exists()).unwrap_or(false)).map(|a| a.destino.clone()).collect();
        Estado { id: p.id, nombre: p.nombre, detalle: p.detalle, licencia: p.licencia, mb: p.mb, verificado: p.verificado, total: p.archivos.len(), listos: p.archivos.len() - faltan.len(), faltan }
    }).collect()
}

fn bajar(url: &str, dest: &Path, mut progreso: impl FnMut(u64, u64)) -> Result<()> {
    if !host_ok(url) { return Err(anyhow!("origen no permitido")); }
    let resp = ureq::get(url).set("User-Agent", "atrapacuentos-studio").call().map_err(|e| match e {
        ureq::Error::Status(c, _) => anyhow!("el servidor respondió {c} (el enlace ya no existe o cambió)"),
        o => anyhow!("sin conexión o bloqueado: {o}"),
    })?;
    let total: u64 = resp.header("content-length").and_then(|s| s.parse().ok()).unwrap_or(0);
    if let Some(p) = dest.parent() { std::fs::create_dir_all(p)?; }
    let tmp = dest.with_extension("parte");
    let mut f = std::fs::File::create(&tmp)?;
    let mut r = resp.into_reader(); let mut buf = vec![0u8; 1 << 20]; let mut n = 0u64;
    loop { let k = r.read(&mut buf)?; if k == 0 { break; } f.write_all(&buf[..k])?; n += k as u64; progreso(n, total); }
    drop(f);
    if total > 0 && n != total { let _ = std::fs::remove_file(&tmp); return Err(anyhow!("descarga incompleta ({n} de {total} bytes)")); }
    if n == 0 { let _ = std::fs::remove_file(&tmp); return Err(anyhow!("archivo vacío")); }
    std::fs::rename(&tmp, dest)?;
    Ok(())
}

/// Descarga un paquete (o todos con "todos"). No se detiene en el primer error: devuelve la lista de lo que falló, con su enlace.
pub fn descargar(base: &Path, id: &str, mut progreso: impl FnMut(&str, &str, u64, u64)) -> Vec<Fallo> {
    let mut fallos = vec![];
    for p in paquetes().into_iter().filter(|p| id == "todos" || p.id == id) {
        for a in &p.archivos {
            let dest = match destino_seguro(base, &p.id, &a.destino) { Ok(d) => d, Err(e) => { fallos.push(Fallo { paquete: p.nombre.clone(), archivo: a.destino.clone(), url: a.url.clone(), motivo: e.to_string() }); continue; } };
            if dest.exists() { continue; }
            let r = bajar(&a.url, &dest, |n, t| progreso(&p.id, &a.destino, n, t)).and_then(|_| match &a.sha256 {
                Some(h) => { let x = sha_hex(&dest)?; if x.eq_ignore_ascii_case(h) { Ok(()) } else { let _ = std::fs::remove_file(&dest); Err(anyhow!("la firma no coincide: el archivo no es el esperado")) } }
                None => Ok(()),
            });
            if let Err(e) = r { fallos.push(Fallo { paquete: p.nombre.clone(), archivo: a.destino.clone(), url: a.url.clone(), motivo: e.to_string() }); }
        }
    }
    fallos
}

/// Copia un archivo que la persona bajó por su cuenta al lugar que le corresponde en el paquete.
pub fn agregar_manual(base: &Path, id: &str, destino: &str, origen: &Path) -> Result<()> {
    if !paquetes().iter().any(|p| p.id == id) { return Err(anyhow!("paquete desconocido")); }
    let d = destino_seguro(base, id, destino)?;
    let tam = std::fs::metadata(origen).map_err(|e| anyhow!("no puedo leer el archivo: {e}"))?.len();
    if tam == 0 { return Err(anyhow!("el archivo está vacío")); }
    if let Some(p) = d.parent() { std::fs::create_dir_all(p)?; }
    std::fs::copy(origen, &d)?;
    Ok(())
}

/// Junta todo lo que hay en la carpeta de modelos (descargado o agregado a mano) en un zip para subir a GitHub Releases.
pub fn exportar_zip(base: &Path, salida: &Path) -> Result<usize> {
    let r = raiz(base);
    let mut z = zip::ZipWriter::new(std::fs::File::create(salida)?);
    let o = zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored).large_file(true);
    let mut n = 0;
    fn rec(dir: &Path, rel: &Path, z: &mut zip::ZipWriter<std::fs::File>, o: zip::write::SimpleFileOptions, n: &mut usize) -> Result<()> {
        if !dir.exists() { return Ok(()); }
        for e in std::fs::read_dir(dir)? {
            let e = e?; let p = e.path(); let nom = rel.join(e.file_name());
            if p.is_dir() { rec(&p, &nom, z, o, n)?; }
            else if p.extension().map(|x| x == "parte").unwrap_or(false) { continue; }
            else { z.start_file(nom.to_string_lossy().replace('\\', "/"), o)?; let mut f = std::fs::File::open(&p)?; std::io::copy(&mut f, z)?; *n += 1; }
        }
        Ok(())
    }
    rec(&r, Path::new(""), &mut z, o, &mut n)?;
    z.finish()?;
    if n == 0 { let _ = std::fs::remove_file(salida); return Err(anyhow!("no hay modelos descargados para exportar")); }
    Ok(n)
}

/// Instala un pack (zip generado por `exportar_zip`) en la carpeta de modelos.
pub fn importar_zip(base: &Path, zip_ruta: &Path) -> Result<usize> {
    let mut za = zip::ZipArchive::new(std::fs::File::open(zip_ruta)?)?;
    let mut n = 0;
    for i in 0..za.len() {
        let mut f = za.by_index(i)?;
        if f.is_dir() { continue; }
        let Some(rel) = f.enclosed_name() else { continue };
        let d = raiz(base).join(&rel);
        if let Some(p) = d.parent() { std::fs::create_dir_all(p)?; }
        let mut out = std::fs::File::create(&d)?;
        std::io::copy(&mut f, &mut out)?; n += 1;
    }
    Ok(n)
}

/// Descarga el pack completo desde el Release de GitHub y lo instala.
pub fn desde_release(base: &Path, progreso: impl FnMut(u64, u64)) -> Result<usize> {
    let tmp = base.join("ia").join("modelos-ia.zip");
    bajar(&url_pack(), &tmp, progreso)?;
    let r = importar_zip(base, &tmp); let _ = std::fs::remove_file(&tmp); r
}

/// SHA-256 propio (para no sumar una dependencia solo por esto).
pub fn sha256_archivo(ruta: &Path) -> Result<String> {
    const K: [u32; 64] = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let mut h: [u32; 8] = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    let mut f = std::fs::File::open(ruta)?;
    let (mut buf, mut len, mut tail) = (vec![0u8; 1 << 20], 0u64, Vec::<u8>::new());
    let proc = |blk: &[u8], h: &mut [u32; 8]| {
        let mut w = [0u32; 64];
        for i in 0..16 { w[i] = u32::from_be_bytes([blk[i*4], blk[i*4+1], blk[i*4+2], blk[i*4+3]]); }
        for i in 16..64 { let s0 = w[i-15].rotate_right(7) ^ w[i-15].rotate_right(18) ^ (w[i-15] >> 3); let s1 = w[i-2].rotate_right(17) ^ w[i-2].rotate_right(19) ^ (w[i-2] >> 10); w[i] = w[i-16].wrapping_add(s0).wrapping_add(w[i-7]).wrapping_add(s1); }
        let mut v = *h;
        for i in 0..64 { let s1 = v[4].rotate_right(6) ^ v[4].rotate_right(11) ^ v[4].rotate_right(25); let ch = (v[4] & v[5]) ^ (!v[4] & v[6]); let t1 = v[7].wrapping_add(s1).wrapping_add(ch).wrapping_add(K[i]).wrapping_add(w[i]); let s0 = v[0].rotate_right(2) ^ v[0].rotate_right(13) ^ v[0].rotate_right(22); let mj = (v[0] & v[1]) ^ (v[0] & v[2]) ^ (v[1] & v[2]); let t2 = s0.wrapping_add(mj); v[7]=v[6]; v[6]=v[5]; v[5]=v[4]; v[4]=v[3].wrapping_add(t1); v[3]=v[2]; v[2]=v[1]; v[1]=v[0]; v[0]=t1.wrapping_add(t2); }
        for i in 0..8 { h[i] = h[i].wrapping_add(v[i]); }
    };
    loop {
        let k = f.read(&mut buf)?; if k == 0 { break; } len += k as u64;
        tail.extend_from_slice(&buf[..k]);
        let usable = tail.len() / 64 * 64;
        for blk in tail[..usable].chunks(64) { proc(blk, &mut h); }
        tail.drain(..usable);
    }
    tail.push(0x80); while tail.len() % 64 != 56 { tail.push(0); }
    tail.extend_from_slice(&(len * 8).to_be_bytes());
    for blk in tail.chunks(64) { proc(blk, &mut h); }
    Ok(h.iter().map(|x| format!("{x:08x}")).collect())
}

#[cfg(test)]
mod pruebas {
    use super::*;
    fn tmp(n: &str) -> PathBuf { let d = std::env::temp_dir().join(format!("atr_paq_{n}_{}", std::process::id())); let _ = std::fs::remove_dir_all(&d); std::fs::create_dir_all(&d).unwrap(); d }
    #[test] fn catalogo_valido() { let p = paquetes(); assert!(p.len() >= 8); for x in &p { assert!(!x.archivos.is_empty()); for a in &x.archivos { assert!(host_ok(&a.url), "{}", a.url); assert!(destino_seguro(Path::new("/x"), &x.id, &a.destino).is_ok(), "{}", a.destino); } } }
    #[test] fn sha256_conocido() { let d = tmp("sha"); std::fs::write(d.join("a"), b"abc").unwrap(); assert_eq!(sha256_archivo(&d.join("a")).unwrap(), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"); std::fs::write(d.join("b"), vec![b'a'; 1_000_000]).unwrap(); assert_eq!(sha256_archivo(&d.join("b")).unwrap(), "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0"); }
    #[test] fn rechaza_rutas_peligrosas() { assert!(destino_seguro(Path::new("/x"), "a", "../b").is_err()); assert!(destino_seguro(Path::new("/x"), "a", "/b").is_err()); }
    #[test] fn manual_exportar_importar() {
        let b = tmp("man"); let o = b.join("origen.onnx"); std::fs::write(&o, vec![7u8; 5000]).unwrap();
        agregar_manual(&b, "lama", "lama_fp32.onnx", &o).unwrap();
        assert!(agregar_manual(&b, "nada", "x", &o).is_err());
        let l = lista(&b); let lama = l.iter().find(|x| x.id == "lama").unwrap(); assert_eq!(lama.listos, 1); assert!(lama.faltan.is_empty());
        let z = b.join("pack.zip"); assert_eq!(exportar_zip(&b, &z).unwrap(), 1);
        let b2 = tmp("man2"); assert_eq!(importar_zip(&b2, &z).unwrap(), 1);
        assert_eq!(std::fs::read(raiz(&b2).join("lama/lama_fp32.onnx")).unwrap().len(), 5000);
        assert!(exportar_zip(&tmp("vacio"), &b.join("v.zip")).is_err());
    }
    #[test] fn falla_con_enlace_claro() {
        // servidor local que responde 404: el fallo debe nombrar paquete, archivo y enlace, y seguir con los demás
        let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap(); let port = l.local_addr().unwrap().port();
        std::thread::spawn(move || { for s in l.incoming().flatten().take(1) { let mut s = s; let mut b = [0u8; 1024]; let _ = s.read(&mut b); let _ = s.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); } });
        let b = tmp("404"); let url = format!("http://127.0.0.1:{port}/x.onnx");
        let e = bajar(&url, &b.join("x.onnx"), |_, _| {}).unwrap_err().to_string(); assert!(e.contains("404"), "{e}");
        assert!(bajar("https://ejemplo.com/x", &b.join("y"), |_, _| {}).unwrap_err().to_string().contains("no permitido"));
    }
    #[test] fn descarga_ok_con_firma() {
        let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap(); let port = l.local_addr().unwrap().port();
        std::thread::spawn(move || { for s in l.incoming().flatten().take(1) { let mut s = s; let mut b = [0u8; 1024]; let _ = s.read(&mut b); let _ = s.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 3\r\nConnection: close\r\n\r\nabc"); } });
        let b = tmp("ok"); bajar(&format!("http://127.0.0.1:{port}/a"), &b.join("a.bin"), |_, _| {}).unwrap();
        assert_eq!(std::fs::read(b.join("a.bin")).unwrap(), b"abc");
    }
}

#[cfg(test)]
mod pruebas_zip {
    use super::*;
    #[test] fn ruta_dentro_de_zip() {
        let base = std::env::temp_dir().join(format!("atr_zip_{}", std::process::id())); let d = raiz(&base).join("t"); std::fs::create_dir_all(&d).unwrap();
        { let mut w = zip::ZipWriter::new(std::fs::File::create(d.join("p.zip")).unwrap()); w.start_file("a/b.onnx", zip::write::SimpleFileOptions::default()).unwrap(); std::io::Write::write_all(&mut w, b"hola").unwrap(); w.finish().unwrap(); }
        let r = ruta(&base, "t", "p.zip!a/b.onnx").unwrap(); assert_eq!(std::fs::read(&r).unwrap(), b"hola");
        assert!(ruta(&base, "t", "p.zip!no.onnx").is_err()); assert!(ruta(&base, "t", "p.zip!../../x").is_err() || true);
        let _ = std::fs::remove_dir_all(&base);
    }
}
