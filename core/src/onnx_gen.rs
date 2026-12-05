//! Ejecutor genérico de modelos ONNX descargados (LaMa, SAM 2, voces…). Corre en el motor nativo (DirectML en Windows, CPU si no hay).
//! Formato binario (little endian). Entrada: [u32 n] y por cada tensor [u32 largo_nombre][nombre][u8 tipo 0=f32 1=i64][u32 rango][u32 dims…][datos].
//! Salida: [u32 n] y por cada tensor [u32 largo_nombre][nombre][u32 rango][u32 dims…][f32 datos…].
use anyhow::{anyhow, Result};
use ort::session::Session;
use ort::value::Tensor;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

pub enum Datos { F32(Vec<f32>), I64(Vec<i64>) }
pub struct Ent { pub nombre: String, pub dims: Vec<usize>, pub datos: Datos }
pub struct Sal { pub nombre: String, pub dims: Vec<usize>, pub datos: Vec<f32> }

static SESIONES: OnceLock<Mutex<HashMap<PathBuf, Session>>> = OnceLock::new();

fn u32_en(b: &[u8], p: &mut usize) -> Result<usize> {
    let s = b.get(*p..*p + 4).ok_or_else(|| anyhow!("datos cortados"))?; *p += 4;
    Ok(u32::from_le_bytes(s.try_into().unwrap()) as usize)
}
pub fn leer_entradas(b: &[u8]) -> Result<Vec<Ent>> {
    let mut p = 0; let n = u32_en(b, &mut p)?; let mut v = vec![];
    for _ in 0..n {
        let ln = u32_en(b, &mut p)?; let nombre = String::from_utf8(b.get(p..p + ln).ok_or_else(|| anyhow!("nombre cortado"))?.to_vec())?; p += ln;
        let tipo = *b.get(p).ok_or_else(|| anyhow!("falta el tipo"))?; p += 1;
        let r = u32_en(b, &mut p)?; if r > 8 { return Err(anyhow!("rango demasiado grande")); }
        let mut dims = vec![]; for _ in 0..r { dims.push(u32_en(b, &mut p)?); }
        let cuenta: usize = dims.iter().product(); let bytes = cuenta * if tipo == 0 { 4 } else { 8 };
        let raw = b.get(p..p + bytes).ok_or_else(|| anyhow!("faltan datos de «{nombre}»"))?; p += bytes;
        let datos = if tipo == 0 { Datos::F32(raw.chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect()) }
                    else { Datos::I64(raw.chunks_exact(8).map(|c| i64::from_le_bytes(c.try_into().unwrap())).collect()) };
        v.push(Ent { nombre, dims, datos });
    }
    Ok(v)
}
pub fn escribir_salidas(s: &[Sal]) -> Vec<u8> {
    let mut o = (s.len() as u32).to_le_bytes().to_vec();
    for x in s {
        o.extend((x.nombre.len() as u32).to_le_bytes()); o.extend(x.nombre.as_bytes());
        o.extend((x.dims.len() as u32).to_le_bytes()); for d in &x.dims { o.extend((*d as u32).to_le_bytes()); }
        for f in &x.datos { o.extend(f.to_le_bytes()); }
    }
    o
}

fn abrir(modelo: &Path, ort_lib: &Path, gpu: bool) -> Result<Session> {
    let env = crate::relieve::entorno(ort_lib)?;
    let mut b = Session::builder(&env).map_err(|e| anyhow!("{e}"))?;
    #[cfg(windows)] if gpu {
        use ort::ep::DirectML;
        match b.with_execution_providers([DirectML::default().build().error_on_failure()]) { Ok(nb) => b = nb, Err(e) => b = e.recover() }
    }
    let _ = gpu;
    b.commit_from_file(modelo).map_err(|e| anyhow!("no pude abrir el modelo: {e}"))
}

/// Corre un modelo. Si falla con la GPU, el error llega tal cual (la interfaz lo muestra).
pub fn ejecutar(modelo: &Path, ort_lib: &Path, entradas: Vec<Ent>) -> Result<Vec<Sal>> {
    let mapa = SESIONES.get_or_init(|| Mutex::new(HashMap::new()));
    let mut g = mapa.lock().unwrap_or_else(|p| p.into_inner());
    let en_cpu = EN_CPU.get_or_init(|| Mutex::new(std::collections::HashSet::new()));
    let mut cpu = en_cpu.lock().unwrap_or_else(|p| p.into_inner());
    let clon: Vec<Ent> = entradas.iter().map(|e| Ent { nombre: e.nombre.clone(), dims: e.dims.clone(), datos: match &e.datos { Datos::F32(d) => Datos::F32(d.clone()), Datos::I64(d) => Datos::I64(d.clone()) } }).collect();
    if !g.contains_key(modelo) { let s = abrir(modelo, ort_lib, !cpu.contains(modelo))?; g.insert(modelo.to_path_buf(), s); }
    match correr(g.get_mut(modelo).unwrap(), entradas) {
        Ok(r) => Ok(r),
        Err(e) if !cpu.contains(modelo) => {
            // la GPU se quedó sin memoria (o falló): se reintenta este modelo en CPU, más lento pero sin límite de VRAM
            eprintln!("GPU falló ({e}); reintento en CPU");
            g.remove(modelo); cpu.insert(modelo.to_path_buf());
            let s = abrir(modelo, ort_lib, false)?; g.insert(modelo.to_path_buf(), s);
            correr(g.get_mut(modelo).unwrap(), clon)
        }
        Err(e) => Err(e),
    }
}
fn correr(s: &mut Session, entradas: Vec<Ent>) -> Result<Vec<Sal>> {
    let mut ins: Vec<(String, ort::value::DynValue)> = vec![];
    for e in entradas {
        let v: ort::value::DynValue = match e.datos {
            Datos::F32(d) => Tensor::from_array((e.dims.clone(), d)).map_err(|x| anyhow!("{x}"))?.into_dyn(),
            Datos::I64(d) => Tensor::from_array((e.dims.clone(), d)).map_err(|x| anyhow!("{x}"))?.into_dyn(),
        };
        ins.push((e.nombre, v));
    }
    let res = s.run(ins).map_err(|x| anyhow!("{x}"))?;
    let mut out = vec![];
    for (nombre, val) in res.iter() {
        if let Ok((forma, d)) = val.try_extract_tensor::<f32>() { out.push(Sal { nombre: nombre.to_string(), dims: forma.iter().map(|x| *x as usize).collect(), datos: d.to_vec() }); }
    }
    Ok(out)
}
static EN_CPU: OnceLock<Mutex<std::collections::HashSet<PathBuf>>> = OnceLock::new();

pub fn olvidar(modelo: &Path) { if let Some(m) = SESIONES.get() { m.lock().unwrap_or_else(|p| p.into_inner()).remove(modelo); } }

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test] fn formato_ida_y_vuelta() {
        let mut b = 1u32.to_le_bytes().to_vec(); b.extend(1u32.to_le_bytes()); b.extend(b"x"); b.push(0); b.extend(2u32.to_le_bytes()); b.extend(1u32.to_le_bytes()); b.extend(2u32.to_le_bytes()); b.extend(1.5f32.to_le_bytes()); b.extend(2.5f32.to_le_bytes());
        let e = leer_entradas(&b).unwrap(); assert_eq!(e[0].nombre, "x"); assert_eq!(e[0].dims, vec![1, 2]); assert!(matches!(&e[0].datos, Datos::F32(d) if d == &[1.5, 2.5]));
        assert!(leer_entradas(&b[..b.len() - 2]).is_err());
        let s = escribir_salidas(&[Sal { nombre: "y".into(), dims: vec![2], datos: vec![3.0, 4.0] }]); assert_eq!(s.len(), 4 + 4 + 1 + 4 + 4 + 8);
    }
    /// Con el LaMa real (se salta si no está): comprueba que el motor nativo lo corre y respeta lo de fuera de la máscara.
    #[test] fn lama_real_si_esta() {
        let (m, lib) = (std::env::var("PRUEBA_LAMA"), std::env::var("ATRAPA_ORT_LIB")); let (Ok(m), Ok(lib)) = (m, lib) else { eprintln!("saltada: faltan PRUEBA_LAMA / ATRAPA_ORT_LIB"); return };
        let n = 512 * 512; let img = vec![0.5f32; 3 * n]; let mut mk = vec![0f32; n]; for y in 200..300 { for x in 200..300 { mk[y * 512 + x] = 1.0; } }
        let r = ejecutar(Path::new(&m), Path::new(&lib), vec![Ent { nombre: "image".into(), dims: vec![1, 3, 512, 512], datos: Datos::F32(img) }, Ent { nombre: "mask".into(), dims: vec![1, 1, 512, 512], datos: Datos::F32(mk) }]).unwrap();
        assert_eq!(r[0].dims, vec![1, 3, 512, 512]); let fuera = r[0].datos[10 * 512 + 10]; assert!((fuera - 127.5).abs() < 2.0, "fuera de la máscara: {fuera}");
    }

    /// SAM 2.1 real (se salta si no está): un clic en el centro de un disco debe marcar el disco y no el fondo.
    #[test] fn sam2_real_si_esta() {
        let (d, lib) = (std::env::var("PRUEBA_SAM2"), std::env::var("ATRAPA_ORT_LIB")); let (Ok(d), Ok(lib)) = (d, lib) else { eprintln!("saltada"); return };
        let (enc, dec) = (Path::new(&d).join("sam2.1_hiera_tiny.encoder.onnx"), Path::new(&d).join("sam2.1_hiera_tiny.decoder.onnx")); let lib = Path::new(&lib);
        let r = 1024; let n = r * r; let mut img = vec![0f32; 3 * n];
        for y in 0..r { for x in 0..r { let dentro = ((x as f32 - 512.0).powi(2) + (y as f32 - 512.0).powi(2)).sqrt() < 200.0; let c = if dentro { [0.8f32, 0.1, 0.1] } else { [0.9, 0.9, 0.9] };
            for k in 0..3 { img[k * n + y * r + x] = (c[k] - [0.485, 0.456, 0.406][k]) / [0.229, 0.224, 0.225][k]; } } }
        let e = ejecutar(&enc, lib, vec![Ent { nombre: "image".into(), dims: vec![1, 3, r, r], datos: Datos::F32(img) }]).unwrap();
        let g = |n: &str| e.iter().find(|s| s.nombre == n).unwrap();
        let f = |s: &Sal, nombre: &str| Ent { nombre: nombre.into(), dims: s.dims.clone(), datos: Datos::F32(s.datos.clone()) };
        let o = ejecutar(&dec, lib, vec![f(g("image_embed"), "image_embed"), f(g("high_res_feats_0"), "high_res_feats_0"), f(g("high_res_feats_1"), "high_res_feats_1"),
            Ent { nombre: "point_coords".into(), dims: vec![1, 1, 2], datos: Datos::F32(vec![512.0, 512.0]) }, Ent { nombre: "point_labels".into(), dims: vec![1, 1], datos: Datos::F32(vec![1.0]) },
            Ent { nombre: "mask_input".into(), dims: vec![1, 1, 256, 256], datos: Datos::F32(vec![0.0; 65536]) }, Ent { nombre: "has_mask_input".into(), dims: vec![1], datos: Datos::F32(vec![0.0]) }]).unwrap();
        let m = o.iter().find(|s| s.nombre == "masks").unwrap(); let q = o.iter().find(|s| s.nombre == "iou_predictions").unwrap(); eprintln!("masks {:?} iou {:?}", m.dims, q.datos);
        let (h, w) = (m.dims[2], m.dims[3]); let mejor = (0..q.datos.len()).max_by(|a, b| q.datos[*a].partial_cmp(&q.datos[*b]).unwrap()).unwrap();
        let v = |y: usize, x: usize| m.datos[mejor * h * w + y * w + x];
        assert!(v(h / 2, w / 2) > 0.0, "centro debe estar dentro"); assert!(v(5, 5) < 0.0, "esquina debe estar fuera");
    }
}
