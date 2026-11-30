const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// ---- Persistencia simple en archivo ----
let games = {};
try { games = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch {}
// Jugadores guardados antes de existir la tienda: ya tienen cartillas, se les marca como compra hecha
for (const g of Object.values(games)) for (const j of g.jugadores || []) {
  if (j.monedas === undefined) { j.monedas = 20; j.compra = j.cartillas.length ? { cantidad: j.cartillas.length, precioUnitario: 0, total: 0, fecha: g.creada, estado: 'confirmada' } : null; j.oferta = null; }
}
const save = () => fs.writeFile(DATA_FILE, JSON.stringify(games, null, 2), () => {});

const newCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do { c = Array.from({ length: 6 }, () => abc[crypto.randomInt(abc.length)]).join(''); } while (games[c]);
  return c;
};

// Cartilla 5x5 (columnas B-I-N-G-O); el centro es libre (0)
const newCard = () => {
  const ranges = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
  const cols = ranges.map(([a, b]) => {
    const pool = Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const n = [];
    while (n.length < 5) n.push(pool.splice(crypto.randomInt(pool.length), 1)[0]);
    return n;
  });
  cols[2][2] = 0;
  return cols;
};

const MONEDAS = 20; // monedas de cada jugador por ronda
const OFERTA = 10;  // cartillas que se muestran en la tienda
const nuevaOferta = () => Array.from({ length: OFERTA }, newCard);

const MODOS = ['horizontal', 'vertical', 'diagonal', 'carton'];
const R5 = [0, 1, 2, 3, 4];
// puntos [col, fila]; card[col][row]
const HORIZ = R5.map(r => R5.map(c => [c, r]));
const VERT = R5.map(c => R5.map(r => [c, r]));
const DIAG = [R5.map(i => [i, i]), R5.map(i => [i, 4 - i])];
const LINEAS = { horizontal: HORIZ, vertical: VERT, diagonal: DIAG, linea: [...HORIZ, ...VERT, ...DIAG] };
// 0 = casilla libre
const gana = (card, drawn, modo) => {
  const ok = (c, r) => card[c][r] === 0 || drawn.includes(card[c][r]);
  return modo === 'carton'
    ? card.every((col, c) => col.every((_, r) => ok(c, r)))
    : (LINEAS[modo] || LINEAS.linea).some(line => line.every(([c, r]) => ok(c, r)));
};

// Premio = suma de lo pagado por todos. Es "final" cuando todos ya compraron o cuando empezó el sorteo (venta cerrada).
// Si hay varios ganadores (jugadores distintos), el premio se reparte en partes iguales.
const premioInfo = g => {
  const premio = g.jugadores.reduce((s, j) => s + (j.compra ? j.compra.total : 0), 0);
  const compraron = g.jugadores.filter(j => j.compra).length;
  const nGanadores = new Set(g.ganadores.map(w => w.nombre)).size;
  return {
    premio, compraron,
    premioFinal: g.sorteados.length > 0 || (g.jugadores.length > 0 && compraron === g.jugadores.length),
    premioGanador: nGanadores ? Math.floor(premio / nGanadores) : 0
  };
};

const publicInfo = g => ({
  id: g.id, modo: g.modo, ...premioInfo(g), ronda: g.ronda, estado: g.estado,
  sorteados: g.sorteados, jugadores: g.jugadores.length,
  ultimaBola: g.ultimaBola || 0, intervalo: g.intervalo || 0, ahora: Date.now(),
  ganadores: g.ganadores,
  cartillasVendidas: g.jugadores.reduce((s, j) => s + j.cartillas.length, 0)
});

const playerInfo = (g, j) => ({
  partida: publicInfo(g),
  jugador: { nombre: j.nombre, cartillas: j.cartillas, monedas: j.monedas, compra: j.compra, oferta: j.oferta }
});

// ---- Utilidades HTTP ----
const json = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
};
const readBody = req => new Promise(resolve => {
  let b = '';
  req.on('data', c => { b += c; if (b.length > 1e5) req.destroy(); });
  req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { resolve({}); } });
});

async function api(req, res, url) {
  const parts = url.split('/').filter(Boolean); // ['api','games',id,...]
  if (req.method === 'GET' && parts[1] === 'config')
    return json(res, 200, { publicUrl: (process.env.PUBLIC_URL || '').replace(/\/+$/, '') });
  if (parts[1] !== 'games') return json(res, 404, { error: 'Ruta no encontrada.' });

  // Crear sala: no se pide ningún dato del anfitrión
  if (req.method === 'POST' && parts.length === 2) {
    const d = await readBody(req);
    const g = { id: newCode(), modo: MODOS.includes(d.modo) ? d.modo : 'horizontal', ronda: 1, estado: 'abierta',
      sorteados: [], ganadores: [], jugadores: [], hostToken: crypto.randomBytes(16).toString('hex'), creada: Date.now() };
    games[g.id] = g; save();
    return json(res, 201, { ...publicInfo(g), hostToken: g.hostToken });
  }

  const g = games[(parts[2] || '').toUpperCase()];
  if (!g) return json(res, 404, { error: 'No existe una sala con ese código.' });
  const host = async () => {
    const d = await readBody(req);
    if (d.hostToken !== g.hostToken) { json(res, 403, { error: 'Solo el anfitrión puede hacer esto.' }); return null; }
    return d;
  };

  if (req.method === 'GET' && parts.length === 3) return json(res, 200, publicInfo(g));

  if (req.method === 'POST' && parts[3] === 'draw') {
    const d = await host(); if (!d) return;
    if (g.estado === 'finalizada') return json(res, 409, { error: 'La partida ya finalizó. Inicia una nueva ronda.' });
    if (g.ganadores.length) return json(res, 409, { error: 'Ya hay ganador. Inicia una nueva ronda.' });
    if (g.sorteados.length >= 75) return json(res, 409, { error: 'Ya salieron las 75 bolas.' });
    let n;
    do { n = crypto.randomInt(1, 76); } while (g.sorteados.includes(n));
    g.sorteados.push(n); g.estado = 'jugando';
    g.ultimaBola = Date.now(); g.intervalo = Math.min(Math.max(+d.intervalo || 0, 0), 60000);
    for (const j of g.jugadores)
      j.cartillas.forEach((c, i) => { if (gana(c, g.sorteados, g.modo)) g.ganadores.push({ nombre: j.nombre, cartilla: i + 1 }); });
    if (g.ganadores.length) g.estado = 'terminada';
    save(); notify(g);
    return json(res, 200, publicInfo(g));
  }

  if (req.method === 'POST' && parts[3] === 'finish') {
    if (!(await host())) return;
    g.estado = 'finalizada'; save(); notify(g);
    return json(res, 200, publicInfo(g));
  }

  // El navegador del anfitrión avisa al cerrarse la ventana (sendBeacon), sin esperar a que caiga el socket
  if (req.method === 'POST' && parts[3] === 'leave') {
    if (!(await host())) return;
    hostConn(g).n = 0;
    programarCierre(g);
    return json(res, 200, {});
  }

  if (req.method === 'POST' && parts[3] === 'reset') {
    const d = await host(); if (!d) return;
    if (MODOS.includes(d.modo)) g.modo = d.modo;
    g.ronda++; g.sorteados = []; g.ganadores = []; g.ultimaBola = 0; g.intervalo = 0; g.estado = 'abierta';
    for (const j of g.jugadores) Object.assign(j, { cartillas: [], monedas: MONEDAS, compra: null, oferta: nuevaOferta() });
    save(); notify(g);
    return json(res, 200, publicInfo(g));
  }

  if (req.method === 'POST' && parts[3] === 'mode') {
    const d = await host(); if (!d) return;
    if (!MODOS.includes(d.modo)) return json(res, 400, { error: 'Modo no válido.' });
    if (g.estado === 'finalizada') return json(res, 409, { error: 'La partida ya finalizó. Inicia una nueva ronda.' });
    if (g.sorteados.length) return json(res, 409, { error: 'Cambia el modo antes de sacar bolas o inicia nueva ronda.' });
    g.modo = d.modo; save(); notify(g);
    return json(res, 200, publicInfo(g));
  }

  if (req.method === 'POST' && parts[3] === 'join') {
    const d = await readBody(req);
    const nombre = String(d.nombre || '').trim().slice(0, 60);
    const telefono = String(d.telefono || '').trim();
    if (!nombre) return json(res, 400, { error: 'Escribe tu nombre.' });
    if (!/^\+?[\d\s-]{7,15}$/.test(telefono)) return json(res, 400, { error: 'Número de contacto no válido.' });
    const j = { token: crypto.randomBytes(12).toString('hex'), nombre, telefono,
      cartillas: [], monedas: MONEDAS, compra: null, oferta: nuevaOferta() };
    g.jugadores.push(j); save(); notify(g);
    return json(res, 201, { token: j.token });
  }

  // Compra de cartillas: el jugador elige de la oferta y pone el precio por cartilla
  if (req.method === 'POST' && parts[3] === 'buy') {
    const d = await readBody(req);
    const j = g.jugadores.find(x => x.token === d.token);
    if (!j) return json(res, 404, { error: 'Jugador no encontrado.' });
    if (g.estado === 'finalizada' || g.sorteados.length)
      return json(res, 409, { error: 'La venta está cerrada: ya empezó el sorteo.' });
    if (j.compra) return json(res, 409, { error: 'Ya compraste tus cartillas en esta ronda.' });
    const precio = d.precio;
    if (!Number.isInteger(precio) || precio < 1 || precio > j.monedas)
      return json(res, 400, { error: `El precio debe ser un número entero entre 1 y ${j.monedas}.` });
    const idx = d.indices;
    if (!Array.isArray(idx) || !idx.length || new Set(idx).size !== idx.length ||
        !idx.every(i => Number.isInteger(i) && i >= 0 && i < j.oferta.length))
      return json(res, 400, { error: 'Selecciona al menos una cartilla válida.' });
    const total = idx.length * precio;
    if (total > j.monedas)
      return json(res, 400, { error: `No te alcanzan las monedas (total ${total}, tienes ${j.monedas}).` });
    j.cartillas = idx.map(i => j.oferta[i]);
    j.monedas -= total;
    j.compra = { cantidad: idx.length, precioUnitario: precio, total, fecha: Date.now(), estado: 'confirmada' };
    j.oferta = null;
    save(); notify(g);
    return json(res, 200, playerInfo(g, j));
  }

  // Estado del jugador: cartillas + estado de la sala
  if (req.method === 'GET' && parts[3] === 'player') {
    const j = g.jugadores.find(x => x.token === parts[4]);
    if (!j) return json(res, 404, { error: 'Jugador no encontrado.' });
    return json(res, 200, playerInfo(g, j));
  }
  json(res, 404, { error: 'Ruta no encontrada.' });
}

const server = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/api/')) return api(req, res, url).catch(() => json(res, 500, { error: 'Error del servidor.' }));

  // /p/CODIGO -> la misma página, que abre la vista de "unirse"
  const rel = url === '/' || url.startsWith('/p/') ? 'index.html' : url;
  const file = path.join(__dirname, path.normalize(rel));
  if (!file.startsWith(__dirname) || ['server.js', 'data.json', 'package.json'].includes(path.basename(file)))
    { res.writeHead(403); return res.end('Prohibido'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

// Tiempo real: cada sala es un "room" de Socket.IO. Al cambiar el estado se avisa a todos los conectados;
// los datos personales (cartillas, monedas) cada cliente los pide por su ruta con token.
const io = new Server(server);
const hostConns = new Map(); // fuera de `games` para que no se guarde en el JSON
const hostConn = g => { if (!hostConns.has(g.id)) hostConns.set(g.id, { n: 0, timer: null }); return hostConns.get(g.id); };
io.on('connection', socket => {
  socket.on('sala', (codigo, hostToken) => {
    const g = games[String(codigo || '').toUpperCase()];
    if (!g) return;
    socket.join(g.id);
    if (hostToken && hostToken === g.hostToken) { socket.hostGame = g; const h = hostConn(g); h.n++; clearTimeout(h.timer); }
    socket.emit('cambio', publicInfo(g));
  });
  // Si el anfitrión cierra la ventana (y no vuelve en unos segundos, p. ej. al refrescar), la partida termina.
  socket.on('disconnect', () => {
    const g = socket.hostGame; if (!g) return;
    const h = hostConn(g); h.n = Math.max(0, h.n - 1);
    programarCierre(g);
  });
});
// Anfitrión ausente: la partida termina en ~0.5 s salvo que vuelva (p. ej. al refrescar la página).
function programarCierre(g) {
  const h = hostConn(g);
  clearTimeout(h.timer);
  h.timer = setTimeout(() => {
    if (h.n > 0 || g.estado === 'finalizada') return;
    g.estado = 'finalizada'; save(); notify(g);
  }, 500);
}
function notify(g) { io.to(g.id).emit('cambio', publicInfo(g)); }

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Bingo listo en http://localhost:${PORT}`);
  startTunnel();
});

// Túnel público automático (Cloudflare) para que funcione desde cualquier red.
// Se omite si ya hay PUBLIC_URL (hosting) o si TUNNEL=off.
function startTunnel() {
  if (process.env.PUBLIC_URL || process.env.TUNNEL === 'off') return;
  try {
    const cf = require('cloudflared');
    const run = () => {
      const t = cf.Tunnel.quick(`http://localhost:${PORT}`);
      t.once('url', u => {
        process.env.PUBLIC_URL = u;
        console.log(`\n>>> URL PÚBLICA (válida en cualquier red): ${u}\n>>> Abre esa dirección para crear partidas y compartir el enlace.\n`);
      });
      t.on('error', e => console.log('Túnel:', e.message || e));
      t.on('exit', c => console.log('Túnel cerrado (código ' + c + ')'));
      process.on('exit', () => t.stop());
    };
    if (require('fs').existsSync(cf.bin)) run();
    else cf.install(cf.bin).then(run).catch(e => console.log('No se pudo instalar el túnel:', e.message));
  } catch (e) { console.log('Túnel no disponible:', e.message); }
}
