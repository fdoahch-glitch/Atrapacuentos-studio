//! Voces de IA del sistema, sin internet, sin cuenta y sin costo.
//! - Windows: voces que ya trae Windows (OneCore, las de «Configuración → Hora e idioma → Voz») y las SAPI de escritorio.
//! - Linux: espeak-ng (o espeak) si está instalado.
//! Devuelve un WAV; el Studio lo convierte en la voz de cada personaje (tono y velocidad se ajustan después, en el Studio).
use serde::Serialize;
#[cfg(windows)]
use std::path::Path;
use std::path::PathBuf;
use std::process::Command;

#[derive(Serialize, Clone, Debug)]
pub struct Voz {
    /// identificador que se devuelve a `sintetizar` (lleva delante el motor: «onecore:», «sapi:», «espeak:»)
    pub id: String,
    pub nombre: String,
    /// código de idioma, ej. «es-MX»
    pub idioma: String,
    /// «mujer», «hombre» o vacío
    pub genero: String,
}

fn temporal(nombre: &str) -> PathBuf {
    let n = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    std::env::temp_dir().join(format!("atrapa_voz_{}_{}_{}", std::process::id(), n, nombre))
}

#[allow(unused_mut)]
fn comando(exe: &str) -> Command {
    let mut c = Command::new(exe);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        c.creation_flags(0x0800_0000); // sin ventana negra
    }
    c
}

/* ---------------- Windows ---------------- */
#[cfg(windows)]
const PS_COMUN: &str = r#"
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
function OneCore(){
  [void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  return New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
}
function Esperar($op,$tipo){
  $m=([System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
  $t=$m.MakeGenericMethod($tipo).Invoke($null,@($op)); [void]$t.Wait(-1); return $t.Result
}
"#;

#[cfg(windows)]
const PS_LISTA: &str = r#"
try{ $s=OneCore(); foreach($v in $s.AllVoices){ $g=if("$($v.Gender)" -eq 'Female'){'mujer'}else{'hombre'}; Write-Output ("onecore:"+$v.Id+"`t"+$v.DisplayName+"`t"+$v.Language+"`t"+$g) } }catch{}
try{ Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
  foreach($v in $s.GetInstalledVoices()){ if(-not $v.Enabled){continue}; $i=$v.VoiceInfo; $g=if("$($i.Gender)" -eq 'Female'){'mujer'}elseif("$($i.Gender)" -eq 'Male'){'hombre'}else{''}; Write-Output ("sapi:"+$i.Name+"`t"+$i.Name+"`t"+$i.Culture.Name+"`t"+$g) }
  $s.Dispose() }catch{}
"#;

#[cfg(windows)]
const PS_HABLAR: &str = r#"
$texto=[IO.File]::ReadAllText($env:ATR_TXT,[Text.Encoding]::UTF8)
$voz="$env:ATR_VOZ"
if($voz.StartsWith('onecore:')){
  $id=$voz.Substring(8); $s=OneCore()
  $v=$s.AllVoices|Where-Object{$_.Id -eq $id}|Select-Object -First 1
  if($v){$s.Voice=$v}
  $st=Esperar ($s.SynthesizeTextToStreamAsync($texto)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $r=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st)
  $f=[IO.File]::Create($env:ATR_OUT); $r.CopyTo($f); $f.Close(); $r.Dispose()
}else{
  Add-Type -AssemblyName System.Speech
  $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
  if($voz.StartsWith('sapi:')){ $s.SelectVoice($voz.Substring(5)) }
  $s.SetOutputToWaveFile($env:ATR_OUT); $s.Speak($texto); $s.SetOutputToNull(); $s.Dispose()
}
"#;

#[cfg(windows)]
fn powershell(script: &str, envs: &[(&str, &Path)], voz: &str) -> anyhow::Result<String> {
    let todo = format!("{}{}", PS_COMUN, script);
    let u16: Vec<u8> = todo.encode_utf16().flat_map(|c| c.to_le_bytes()).collect();
    let b64 = base64(&u16);
    let mut c = comando("powershell.exe");
    c.args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", &b64]).env("ATR_VOZ", voz);
    for (k, v) in envs { c.env(k, v); }
    let o = c.output()?;
    if !o.status.success() {
        anyhow::bail!("Windows no pudo usar la voz: {}", String::from_utf8_lossy(&o.stderr).lines().next().unwrap_or("error desconocido"));
    }
    Ok(String::from_utf8_lossy(&o.stdout).into_owned())
}

#[cfg(windows)]
fn base64(b: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut s = String::with_capacity(b.len() * 4 / 3 + 4);
    for ch in b.chunks(3) {
        let n = (ch[0] as u32) << 16 | (*ch.get(1).unwrap_or(&0) as u32) << 8 | *ch.get(2).unwrap_or(&0) as u32;
        for i in 0..4 {
            if i <= ch.len() { s.push(T[(n >> (18 - 6 * i) & 63) as usize] as char); } else { s.push('='); }
        }
    }
    s
}

/* ---------------- Linux / otros ---------------- */
#[cfg(not(windows))]
fn espeak() -> Option<&'static str> {
    ["espeak-ng", "espeak"].into_iter().find(|e| comando(e).arg("--version").output().map(|o| o.status.success()).unwrap_or(false))
}

/// Lista de voces instaladas en el equipo. Primero las de español.
pub fn voces() -> Vec<Voz> {
    let mut v: Vec<Voz> = Vec::new();
    #[cfg(windows)]
    {
        if let Ok(t) = powershell(PS_LISTA, &[], "") {
            for l in t.lines() {
                let p: Vec<&str> = l.trim_end().split('\t').collect();
                if p.len() >= 4 && !v.iter().any(|x| x.id == p[0]) {
                    v.push(Voz { id: p[0].into(), nombre: p[1].into(), idioma: p[2].into(), genero: p[3].into() });
                }
            }
        }
    }
    #[cfg(not(windows))]
    {
        if let Some(e) = espeak() {
            if let Ok(o) = comando(e).arg("--voices").output() {
                for l in String::from_utf8_lossy(&o.stdout).lines().skip(1) {
                    // Pty Language Age/Gender VoiceName File Other
                    let p: Vec<&str> = l.split_whitespace().collect();
                    if p.len() < 5 { continue; }
                    let g = if p[2].ends_with('F') { "mujer" } else if p[2].ends_with('M') { "hombre" } else { "" };
                    v.push(Voz { id: format!("espeak:{}", p[4]), nombre: p[3].replace('_', " "), idioma: p[1].into(), genero: g.into() });
                }
            }
        }
    }
    // si hay voces en español, solo esas (la lista completa de espeak trae más de 100 idiomas)
    let es = |x: &Voz| x.idioma.to_lowercase().starts_with("es");
    if v.iter().any(es) { v.retain(es); }
    v
}

/// Convierte el texto en voz con la voz `id` (de `voces()`); vacío = la voz por defecto. Devuelve los bytes de un WAV.
pub fn sintetizar(texto: &str, id: &str) -> anyhow::Result<Vec<u8>> {
    let texto = texto.trim();
    if texto.is_empty() { anyhow::bail!("No hay texto para decir"); }
    let txt = temporal("texto.txt");
    let out = temporal("voz.wav");
    std::fs::write(&txt, texto.as_bytes())?;
    let r = (|| -> anyhow::Result<Vec<u8>> {
        #[cfg(windows)]
        {
            powershell(PS_HABLAR, &[("ATR_TXT", &txt), ("ATR_OUT", &out)], id)?;
        }
        #[cfg(not(windows))]
        {
            let e = espeak().ok_or_else(|| anyhow::anyhow!("Este equipo no tiene voces instaladas (instala espeak-ng)"))?;
            let voz = id.strip_prefix("espeak:").filter(|x| !x.is_empty()).unwrap_or("es");
            let o = comando(e).arg("-v").arg(voz).arg("-f").arg(&txt).arg("-w").arg(&out).output()?;
            if !o.status.success() { anyhow::bail!("espeak no pudo hablar: {}", String::from_utf8_lossy(&o.stderr)); }
        }
        let b = std::fs::read(&out)?;
        if b.len() < 44 || &b[0..4] != b"RIFF" { anyhow::bail!("La voz no devolvió sonido"); }
        Ok(b)
    })();
    let _ = std::fs::remove_file(&txt);
    let _ = std::fs::remove_file(&out);
    r
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn voces_del_sistema() {
        let v = voces();
        println!("voces encontradas: {}", v.len());
        for x in v.iter().take(12) { println!("  {} | {} | {} | {}", x.id, x.nombre, x.idioma, x.genero); }
        if v.is_empty() { println!("(este equipo no tiene voces: la prueba no puede hablar)"); return; }
        // al menos una voz de cada motor encontrado debe producir un WAV
        let mut motores: Vec<&str> = v.iter().map(|x| x.id.split(':').next().unwrap_or("")).collect();
        motores.sort();
        motores.dedup();
        for m in motores {
            let x = v.iter().find(|x| x.id.starts_with(m)).unwrap();
            match sintetizar("Hola, soy el primer cerdito. ¿Quién teme al lobo feroz?", &x.id) {
                Ok(b) => { println!("motor {}: {} bytes con {}", m, b.len(), x.nombre); assert!(b.len() > 4000); }
                Err(e) => panic!("motor {} falló con {}: {}", m, x.nombre, e),
            }
        }
        assert!(sintetizar("   ", "").is_err());
    }
}
