/* PORT SOLANA mode menu + multiplayer. Open the menu with the 0 (zero) key. */
(() => {
let g, peer, conns = [], me, isHost = false, code = '', name = 'Player', kills = 0;
const others = new Map();
const GUNS = { pistol: 20, revolver: 40, microsmg: 10, smg: 13, rifle: 25, carbine: 22, shotgun: 60, sawnoff: 70, sniper: 90 };
const css = document.createElement('style');
css.textContent = `#modes{position:fixed;inset:0;z-index:100000;display:none;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:#1b0d33dd;font-family:'Barlow Condensed','Arial Narrow',sans-serif;color:#fff}
#modes h2{font:italic 800 56px 'Barlow Condensed',sans-serif;margin:0}#modes button{width:320px;padding:14px;font:700 24px inherit;border:0;border-radius:6px;background:#ff7a4f;color:#1b0d33;cursor:pointer}
#mp{position:fixed;right:14px;top:40%;z-index:99998;font:18px 'Arial Narrow',sans-serif;color:#fff;text-shadow:0 1px 4px #000;white-space:pre;pointer-events:none;text-align:right}`;
document.head.append(css);
const menu = document.createElement('div'); menu.id = 'modes';
menu.innerHTML = '<h2>PORT SOLANA</h2><button data-m="1">1  Story mode</button><button data-m="2">2  Freeplay</button><button data-m="3">3  Multiplayer: host</button><button data-m="4">4  Multiplayer: join</button><p>Press 0 to open this menu</p>';
const board = document.createElement('div'); board.id = 'mp';
document.body.append(menu, board);
const show = on => { menu.style.display = on ? 'flex' : 'none'; if (on) document.exitPointerLock?.(); };
const note = t => g.hud.notify(t, 4000);

window.__mp = { others, send, get name() { return name; }, get online() { return !!me; } };
function pick(m) {
  show(false);
  if (m === 1) { if (peer) return note('Reload the page to leave multiplayer first'); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' })); note('Story mode: click the game'); }
  if (m === 2) note(peer ? 'Still online. Reload the page to leave' : 'Freeplay: have fun');
  if (m >= 3) online(m === 3);
}
function library() {
  return window.Peer ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = ok; s.onerror = no; document.head.append(s);
  });
}
async function online(host) {
  if (peer) return note('Already online. Room ' + code);
  const n = prompt('Your name', localStorage.getItem('ps-name') || 'Player'); if (n === null) return;
  const c = host ? Math.random().toString(36).slice(2, 7).toUpperCase() : prompt('Room code')?.trim().toUpperCase();
  if (!c) return;
  try { await library(); } catch { return note('Could not load the network library'); }
  name = n.slice(0, 16) || 'Player'; code = c; isHost = host;
  peer = host ? new Peer('portsolana-' + code) : new Peer();
  peer.on('error', e => { note('Connection failed: ' + e.type); if (!conns.length) { peer.destroy(); peer = null; } });
  peer.on('open', id => {
    me = id; for (const w of ['bat', 'pistol', 'smg', 'shotgun']) g.weapons.give(w, 300, { select: false });
    if (host) note('Room code: ' + code); else wire(peer.connect('portsolana-' + code));
  });
  peer.on('connection', wire);
}
function wire(c) {
  c.on('open', () => { conns.push(c); note('Connected'); });
  c.on('data', d => { if (isHost) send(d, c); receive(d); });
  c.on('close', () => {
    conns = conns.filter(x => x !== c);
    if (isHost) { const d = { t: 'bye', id: c.peer }; send(d); receive(d); } else { [...others.keys()].forEach(drop); note('The host left'); }
  });
}
const send = (d, skip) => conns.forEach(c => c !== skip && c.open && c.send(d));

function avatar(label) {
  const T = g.THREE, root = new T.Group(), body = new T.Group(), color = new T.Color().setHSL(Math.random(), .8, .5);
  const part = (geo, col, x, y) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col })); m.position.set(x, y, 0); body.add(m); };
  part(new T.BoxGeometry(.55, .7, .3), color, 0, 1.15); part(new T.SphereGeometry(.18, 12, 10), 0xd9a27a, 0, 1.7);
  for (const s of [-1, 1]) { part(new T.BoxGeometry(.2, .8, .22), 0x222233, s * .15, .4); part(new T.BoxGeometry(.15, .65, .18), color, s * .37, 1.15); }
  const car = new T.Mesh(new T.BoxGeometry(2, 1.2, 4.4), new T.MeshStandardMaterial({ color })); car.position.y = .8;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const x = cv.getContext('2d'); x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeText(label, 128, 45); x.fillStyle = '#fff'; x.fillText(label, 128, 45);
  const tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv) })); tag.scale.set(2.4, .6, 1); tag.position.y = 2.4; tag.material.depthTest = false;
  root.add(body, car, tag); g.scene.add(root);
  return { root, body, car };
}
function drop(id) { const o = others.get(id); if (o) { g.scene.remove(o.root); others.delete(id); } }
function receive(d) {
  if (d.t === 'chat') window.__chat?.(d.name, d.text);
  else if (d.t === 's') {
    let o = others.get(d.id);
    if (!o) others.set(d.id, o = { ...avatar(d.name), id: d.id });
    Object.assign(o, d); o.root.position.set(d.x, d.y, d.z); o.root.rotation.y = d.h; o.body.visible = !d.car; o.car.visible = d.car;
  } else if (d.t === 'bye') drop(d.id);
  else if (d.t === 'hit' && d.to === me && !g.ui.dead && g.player.health > 0) {
    const p = g.player, soak = Math.min(p.armor, d.dmg); p.armor -= soak; p.health = Math.max(0, p.health - (d.dmg - soak));
    if (p.health <= 0) { const k = { t: 'kill', to: d.from, who: name }; send(k); receive(k); note('You were taken out by ' + d.by); }
  } else if (d.t === 'kill' && d.to === me) { kills++; note('You took out ' + d.who); }
}
const hit = (o, dmg) => { const d = { t: 'hit', to: o.id, from: me, by: name, dmg }; send(d); receive(d); };

function shot(s) {
  if (!s.byPlayer || !others.size) return;
  const o = s.origin, v = s.dir; let best, far = 150;
  try { const R = g.RAPIER, w = g.world.castRay(new R.Ray(o, v), far, true, R.QueryFilterFlags.EXCLUDE_SENSORS | R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, undefined, g.player.state.vehicle?.body); if (w) far = w.timeOfImpact ?? w.toi; } catch {}
  for (const p of others.values()) for (const h of [.4, 1, 1.6]) {
    const x = p.x - o.x, y = p.y + h - o.y, z = p.z - o.z, t = x * v.x + y * v.y + z * v.z;
    if (t > 0 && t < far && Math.hypot(x - v.x * t, y - v.y * t, z - v.z * t) < (p.car ? 1.5 : .5)) { best = p; far = t; }
  }
  if (best) hit(best, GUNS[s.weapon] || 15);
}
function punch(s) {
  for (const p of others.values()) {
    const x = p.x - s.position.x, z = p.z - s.position.z, d = Math.hypot(x, z);
    if (d < 2.2 && (x * Math.sin(s.heading) + z * Math.cos(s.heading)) > d * .4) return hit(p, g.player.weapon === 'knife' ? 35 : g.player.weapon === 'bat' ? 30 : 12);
  }
}
function tick() {
  if (!me) return;
  const p = g.player.position;
  g.player.wanted = 0;
  send({ t: 's', id: me, name, kills, x: p.x, y: p.y, z: p.z, h: g.player.heading, car: !!g.player.state.inVehicle });
  board.textContent = [`Room ${code}`, `${name}: ${kills}`, ...[...others.values()].map(o => `${o.name}: ${o.kills}  (${Math.round(Math.hypot(o.x - p.x, o.z - p.z))} m)`)].join('\n');
}
addEventListener('keydown', e => {
  if (!g) return;
  const open = menu.style.display === 'flex', n = +e.code.replace(/^(Digit|Numpad)/, '');
  if (e.code === 'Digit0' || e.code === 'Numpad0') { e.stopImmediatePropagation(); show(!open); }
  else if (open && n >= 1 && n <= 4) { e.stopImmediatePropagation(); pick(n); }
  else if (peer && e.code === 'KeyJ') e.stopImmediatePropagation();
}, true);
menu.onclick = e => { const m = +e.target.dataset.m; if (m) pick(m); };
(function wait() {
  if (!(window.game?.weapons && window.game.hud && !document.getElementById('loading'))) return setTimeout(wait, 300);
  g = window.game; g.on('shot', shot); g.on('punch', punch); setInterval(tick, 66); show(true);
})();
})();
