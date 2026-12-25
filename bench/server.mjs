// A fake Discord for benchmarks: enough of the HTTP API and gateway for a real library to log in, then a flood of one event.
// SCENARIO=message|presence|start|rest, COUNT=events. In `rest` the client sends COUNT messages itself. Prints its port. Frames are built before the first client connects, so
// the server never does per-event work and isn't what gets measured.
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { BOT, GUILD, dispatch, guild, message, presence } from './fixtures.mjs';

const count = Number(process.env.COUNT ?? 200_000);
const scenario = process.env.SCENARIO ?? 'message';
const members = Number(process.env.MEMBERS ?? 900);
const me = { id: BOT, username: 'acme-bot', discriminator: '0', global_name: null, avatar: null, bot: true, verified: true, mfa_enabled: true, flags: 0, email: null };
const application = { id: BOT, name: 'acme-bot', icon: null, description: '', summary: '', bot_public: true, bot_require_code_grant: false, verify_key: '00', flags: 0, owner: me, team: null, bot: me };

const frame = (text) => {
  const body = Buffer.from(text);
  const head = body.length < 126 ? Buffer.from([0x81, body.length])
    : body.length < 65536 ? Buffer.from([0x81, 126, body.length >> 8, body.length & 255])
    : Buffer.concat([Buffer.from([0x81, 127, 0, 0, 0, 0]), Buffer.from(Uint32Array.of(body.length).buffer).reverse()]);
  return Buffer.concat([head, body]);
};
const event = (n) => frame(scenario === 'presence' ? dispatch('PRESENCE_UPDATE', 4 + n, presence(n)) : dispatch('MESSAGE_CREATE', 4 + n, message(n)));
const PER_CHUNK = 1024;
const chunk = Buffer.concat(Array.from({ length: PER_CHUNK }, (_, n) => event(n)));
const begin = frame(dispatch('MESSAGE_CREATE', 3, message(1_000_000, '!start')));
const end = frame(dispatch('MESSAGE_CREATE', 5, message(1_000_001, '!done')));
const guildFrame = frame(dispatch('GUILD_CREATE', 2, guild(members)));

const server = createServer((req, res) => {
  const { port } = server.address();
  const path = req.url.replace(/^\/api(\/v\d+)?/, '').split('?')[0];
  const url = `ws://127.0.0.1:${port}/`;
  const send = (body) => { req.resume(); req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json', 'x-ratelimit-limit': '1000000', 'x-ratelimit-remaining': '999999', 'x-ratelimit-reset-after': '1.0', 'x-ratelimit-reset': String(Date.now() / 1000 + 1), 'x-ratelimit-bucket': 'bench' });
    res.end(body);
  }); };
  if (path === '/gateway/bot') return send(JSON.stringify({ url, shards: 1, session_start_limit: { total: 1000, remaining: 1000, reset_after: 0, max_concurrency: 1 } }));
  if (path === '/gateway') return send(JSON.stringify({ url }));
  if (path === '/users/@me') return send(JSON.stringify(me));
  if (/\/messages$/.test(path) && req.method === 'POST') return send(created);
  if (/applications\/@me$/.test(path)) return send(JSON.stringify(application));
  send('{}');
});
const created = JSON.stringify(message());

server.on('upgrade', (req, socket) => {
  const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.write(frame(JSON.stringify({ t: null, s: null, op: 10, d: { heartbeat_interval: 41250 } })));
  socket.on('error', () => {});
  let rx = Buffer.alloc(0);
  socket.on('data', (data) => {
    rx = Buffer.concat([rx, data]);
    for (;;) {
      if (rx.length < 2) return;
      let len = rx[1] & 127, at = 2;
      if (len === 126) { if (rx.length < 4) return; len = rx.readUInt16BE(2); at = 4; }
      if (rx.length < at + 4 + len) return;
      const body = Buffer.alloc(len);
      for (let i = 0; i < len; i++) body[i] = rx[at + 4 + i] ^ rx[at + (i & 3)];
      const text = (rx[0] & 15) === 1 || (rx[0] & 15) === 2;
      rx = rx.subarray(at + 4 + len);
      if (!text) continue;
      const { op } = JSON.parse(body.toString());
      if (op === 1) socket.write(frame('{"t":null,"s":null,"op":11,"d":null}'));
      if (op === 2) identify(socket);
    }
  });
});

function identify(socket) {
  socket.write(frame(dispatch('READY', 1, {
    v: 10, user: me, guilds: [{ id: GUILD, unavailable: true }], session_id: 'session', session_type: 'normal', shard: [0, 1],
    resume_gateway_url: `ws://127.0.0.1:${server.address().port}/`, application: { id: BOT, flags: 0 },
    private_channels: [], presences: [], relationships: [], user_settings: {}, geo_ordered_rtc_regions: [], _trace: [],
  })));
  socket.write(guildFrame);
  // Long enough for every library to finish its own startup.
  setTimeout(() => {
    socket.write(begin);
    if (scenario === 'start') return socket.write(end);
    if (scenario === 'rest') return;
    let left = Math.ceil(count / PER_CHUNK);
    const pump = () => {
      while (left > 0) { left--; if (!socket.write(chunk)) return socket.once('drain', pump); }
      socket.write(end);
    };
    pump();
  }, 2500);
}
server.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => console.log(server.address().port));
