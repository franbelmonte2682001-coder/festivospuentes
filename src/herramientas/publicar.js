// Ayuda para publicar desde el navegador (pestaña abierta en la propia web).
// La web guarda una copia de su código en /src/. Esto la descarga, cambia solo los archivos que se le pasan,
// monta el zip (sin comprimir) y lo manda al sistema de compilación de Netlify.
// Uso en la consola de la pestaña:
//   eval(await (await fetch('/src/herramientas/publicar.js', {cache:'no-store'})).text());
//   await __pub.preparar({'data/municipios-2027.json': '...texto nuevo...'});   // devuelve tamaños y sha256
//   await __pub.publicar(PROXY, SITE_ID, 'título');  await __pub.estado(PROXY, DEPLOY_ID);
(() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  const zip = archivos => {
    const enc = new TextEncoder(), partes = [], central = []; let pos = 0, n = 0;
    for (const [nombre, datos] of archivos) {
      const nb = enc.encode(nombre), crc = crc32(datos);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, datos.length, true); h.setUint32(22, datos.length, true); h.setUint16(26, nb.length, true);
      partes.push(new Uint8Array(h.buffer), nb, datos);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, datos.length, true); c.setUint32(24, datos.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, pos, true);
      central.push(new Uint8Array(c.buffer), nb);
      pos += 30 + nb.length + datos.length; n++;
    }
    const tam = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, tam, true); e.setUint32(16, pos, true);
    return new Blob([...partes, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
  };
  const P = window.__pub = {
    archivos: null, blob: null,
    // cambios: {ruta: texto}; quitar: [rutas]. Devuelve lo que hay que comprobar antes de publicar.
    async preparar(cambios = {}, quitar = []) {
      const m = await (await fetch('/src/manifest.json', { cache: 'no-store' })).json();
      const a = new Map();
      for (const ruta of m.archivos) {
        const r = await fetch('/src/' + ruta, { cache: 'no-store' });
        if (!r.ok) throw new Error('No se pudo leer /src/' + ruta + ': ' + r.status);
        a.set(ruta, new Uint8Array(await r.arrayBuffer()));
      }
      const viejo = {}; for (const [k, v] of a) viejo[k] = (await sha(v)).slice(0, 12);
      for (const [ruta, texto] of Object.entries(cambios)) a.set(ruta, new TextEncoder().encode(texto));
      for (const ruta of quitar) a.delete(ruta);
      if (!a.has('build.js') || !a.has('netlify.toml')) throw new Error('Falta build.js o netlify.toml');
      P.archivos = a; P.blob = zip(a);
      const out = { archivos: a.size, bytes: P.blob.size, zip: (await sha(await P.blob.arrayBuffer())).slice(0, 16), cambiados: {} };
      for (const ruta of Object.keys(cambios)) out.cambiados[ruta] = { bytes: a.get(ruta).length, sha256: await sha(a.get(ruta)), antes: viejo[ruta] || 'nuevo' };
      return out;
    },
    // Aplica un parche de texto (el mismo formato que herramientas/aplicar-parche.js) sobre /src/ y prepara el zip.
    async parche(texto) {
      const leer = async r => { const x = await fetch('/src/' + r, { cache: 'no-store' }); if (!x.ok) throw new Error('No existe /src/' + r); return x.text(); };
      const M = '@@' + '@', cambios = {}, quitar = []; let ruta = null, n = 0, m;
      const re = new RegExp(M + 'ARCHIVO (.+)\\n|' + M + 'BORRAR (.+)(?:\\n|$)|' + M + 'CREAR (.+)\\n([\\s\\S]*?)\\n' + M + 'FIN|' + M + 'VIEJO\\n([\\s\\S]*?)\\n' + M + 'NUEVO\\n([\\s\\S]*?)\\n' + M + 'FIN', 'g');
      while ((m = re.exec(texto))) {
        if (m[1]) { ruta = m[1].trim(); if (!(ruta in cambios)) cambios[ruta] = await leer(ruta); }
        else if (m[2]) quitar.push(m[2].trim());
        else if (m[3]) cambios[m[3].trim()] = m[4] + '\n';
        else { const t = cambios[ruta], k = t.split(m[5]).length - 1; if (k !== 1) throw new Error('Trozo ' + (n + 1) + ': aparece ' + k + ' veces en ' + ruta); cambios[ruta] = t.replace(m[5], () => m[6]); n++; }
      }
      return P.preparar(cambios, quitar);
    },
    async publicar(proxy, sitio, titulo) {
      if (!P.blob) throw new Error('Primero preparar()');
      const fd = new FormData(); fd.append('title', titulo); fd.append('zip', P.blob, 'deploy.zip');
      const r = await fetch(proxy + '/api/v1/sites/' + sitio + '/builds', { method: 'POST', body: fd });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
      return { status: r.status, id: j && j.id, deploy_id: j && j.deploy_id, deploy_state: j && j.deploy_state, texto: j ? undefined : t.slice(0, 400) };
    },
    async estado(proxy, deploy) {
      const r = await fetch(proxy + '/api/v1/deploys/' + deploy); const j = await r.json();
      return { status: r.status, state: j.state, context: j.context, error: j.error_message, summary: j.summary && j.summary.messages && j.summary.messages.map(x => x.title + ': ' + x.description), published_at: j.published_at };
    },
  };
})();
