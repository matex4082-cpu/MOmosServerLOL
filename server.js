const http = require('http');
const { WebSocketServer } = require('ws');

const web = http.createServer((req, res) => res.end('Momos Duelo: servidor activo'));
const wss = new WebSocketServer({ server: web, maxPayload: 1024 });
let espera = null;

const enviar = (ws, datos) => { if (ws && ws.readyState === 1) ws.send(datos); };

wss.on('connection', (ws) => {
  ws.vivo = true;
  ws.on('pong', () => (ws.vivo = true));
  ws.on('error', () => {});
  ws.on('message', (m) => {
    const texto = m.toString();
    if (ws.rival) return enviar(ws.rival, texto);
    if (texto !== 'buscar') return;
    if (espera && espera !== ws && espera.readyState === 1) {
      const otro = espera;
      espera = null;
      ws.rival = otro;
      otro.rival = ws;
      const arena = Math.floor(Math.random() * 3);
      enviar(otro, JSON.stringify({ t: 'inicio', lado: 0, arena }));
      enviar(ws, JSON.stringify({ t: 'inicio', lado: 1, arena }));
    } else espera = ws;
  });
  ws.on('close', () => {
    if (espera === ws) espera = null;
    if (ws.rival) {
      enviar(ws.rival, JSON.stringify({ t: 'salio' }));
      ws.rival.rival = null;
    }
  });
});

// Quita conexiones muertas
setInterval(() => wss.clients.forEach((ws) => {
  if (!ws.vivo) return ws.terminate();
  ws.vivo = false;
  ws.ping();
}), 15000);

web.listen(process.env.PORT || 8080, () => console.log('listo'));
