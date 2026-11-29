/* Descomprime los .glb con EXT_meshopt_compression (los de Mesh2Motion) para que se lean sin internet ni decodificador:
   node herramientas/descomprimir_meshopt.js <carpeta o archivo.glb> ...   (reescribe en el lugar; los que no están comprimidos no se tocan) */
const fs=require("fs"),path=require("path");
const src=fs.readFileSync(path.join(__dirname,"meshopt_decoder.js"),"utf8");
const MD=new Function(src+";return MeshoptDecoder;")();
const leer=b=>{const l=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+l).toString("utf8")),o=20+l+8;return{j,bin:b.slice(o,o+b.readUInt32LE(20+l))};};
const pad=(n,m)=>(n+m-1)&~(m-1);
function escribir(j,bin){let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc(pad(js.length,4)-js.length,32)]);
  const bb=Buffer.concat([bin,Buffer.alloc(pad(bin.length,4)-bin.length)]),h=Buffer.alloc(12);h.write("glTF");h.writeUInt32LE(2,4);h.writeUInt32LE(12+8+js.length+8+bb.length,8);
  const a=Buffer.alloc(8);a.writeUInt32LE(js.length,0);a.write("JSON",4);const c=Buffer.alloc(8);c.writeUInt32LE(bb.length,0);c.write("BIN\0",4);return Buffer.concat([h,a,js,c,bb]);}
async function arreglar(f){
  const b=fs.readFileSync(f),{j,bin}=leer(b),EXT="EXT_meshopt_compression";
  if(!(j.extensionsUsed||[]).includes(EXT))return false;
  await MD.ready;
  const bufs=j.buffers,fb=bufs.findIndex(x=>x.extensions&&x.extensions[EXT]&&x.extensions[EXT].fallback);
  if(fb<0)throw new Error(f+": sin buffer de reserva");
  const salida=Buffer.alloc(bufs[fb].byteLength),comp=bin; /* solo hay un buffer con datos (el comprimido, índice 0) */
  for(const v of j.bufferViews){const e=v.extensions&&v.extensions[EXT];
    if(e){const fuente=comp.slice(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),dest=new Uint8Array(e.count*e.byteStride);
      MD.decodeGltfBuffer(dest,e.count,e.byteStride,fuente,e.mode,e.filter||"NONE");salida.set(dest,v.byteOffset||0);}
    else if(v.buffer!==fb){throw new Error(f+": vista sin comprimir en el buffer comprimido, no soportado");}
  }
  for(const v of j.bufferViews){delete v.extensions;v.buffer=0;}
  j.buffers=[{byteLength:salida.length}];
  j.extensionsUsed=j.extensionsUsed.filter(x=>x!==EXT);if(j.extensionsRequired)j.extensionsRequired=j.extensionsRequired.filter(x=>x!==EXT);
  if(!j.extensionsUsed.length)delete j.extensionsUsed;if(j.extensionsRequired&&!j.extensionsRequired.length)delete j.extensionsRequired;
  fs.writeFileSync(f,escribir(j,salida));return true;}
function* archivos(p){const s=fs.statSync(p);if(s.isDirectory()){for(const n of fs.readdirSync(p))yield*archivos(path.join(p,n));}else if(/\.glb$/i.test(p))yield p;}
(async()=>{let n=0,t=0;for(const a of process.argv.slice(2))for(const f of archivos(a)){t++;if(await arreglar(f)){n++;}}console.log("descomprimidos:",n,"de",t);})().catch(e=>{console.error(e);process.exit(1);});
