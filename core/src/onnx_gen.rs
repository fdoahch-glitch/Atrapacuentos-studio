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

fn abrir(modelo: &Path, ort_lib: &Path) -> Result<Session> {
    let env = crate::relieve::entorno(ort_lib)?;
    let mut b = Session::builder(&env).map_err(|e| anyhow!("{e}"))?;
    #[cfg(windows)] {
        use ort::ep::DirectML;
        match b.with_execution_providers([DirectML::default().build().error_on_failure()]) { Ok(nb) => b = nb, Err(e) => b = e.recover() }
    }
    b.commit_from_file(modelo).map_err(|e| anyhow!("no pude abrir el modelo: {e}"))
}

/// Corre un modelo. Si falla con la GPU, el error llega tal cual (la interfaz lo muestra).
pub fn ejecutar(modelo: &Path, ort_lib: &Path, entradas: Vec<Ent>) -> Result<Vec<Sal>> {
    let mapa = SESIONES.get_or_init(|| Mutex::new(HashMap::new()));
    let mut g = mapa.lock().unwrap_or_else(|p| p.into_inner());
    if !g.contains_key(modelo) { let s = abrir(modelo, ort_lib)?; g.insert(modelo.to_path_buf(), s); }
    let s = g.get_mut(modelo).unwrap();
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
}
