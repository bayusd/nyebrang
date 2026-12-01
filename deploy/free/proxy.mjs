// Nyebrang free-deploy reverse proxy (single-tunnel design).
// HTTP -> API/web on 8787. WebSocket upgrades -> fnn LSP P2P WS on 8228.
// Lets ONE localhost.run tunnel serve both the demo site and browser-wallet WSS.
import http from 'node:http';
import net from 'node:net';

const PORT = Number(process.env.PROXY_PORT || 8890);
const API = { host: '127.0.0.1', port: 8787 };
const LSP = { host: '127.0.0.1', port: 8228 };

const server = http.createServer((req, res) => {
  const up = http.request({ ...API, path: req.url, method: req.method, headers: req.headers }, (ur) => {
    res.writeHead(ur.statusCode, ur.headers);
    ur.pipe(res);
  });
  up.on('error', () => { res.writeHead(502); res.end('api down'); });
  req.pipe(up);
});

server.on('upgrade', (req, socket, head) => {
  console.log(`[proxy] upgrade ${req.url} from ${req.socket.remoteAddress}`);
  const up = net.connect(LSP.port, LSP.host, () => {
    const lines = [`${req.method} ${req.url} HTTP/1.1`];
    for (const [k, v] of Object.entries(req.headers)) lines.push(`${k}: ${v}`);
    lines.push('', '');
    up.write(lines.join('\r\n'));
    if (head?.length) up.write(head);
    up.pipe(socket); socket.pipe(up);
  });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
});

server.listen(PORT, '127.0.0.1', () => console.log(`[proxy] 127.0.0.1:${PORT} -> api:${API.port} ws->lsp:${LSP.port}`));
