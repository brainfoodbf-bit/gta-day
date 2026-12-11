/* PORT SOLANA: skins (B), chat (T), name tag, admin mode (I). Must load WITHOUT defer. */
(() => {
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const SKINS = { Standard: 'player', 'Beach (m)': 'h00_beach_m', 'Beach (f)': 'h01_beach_f', 'Casual (m)': 'h16_casual_m', 'Casual (f)': 'h17_casual_f',
  'Business (m)': 'h34_business_m', 'Business (f)': 'h35_business_f', 'Party (f)': 'h45_nightlife_f', 'Party (m)': 'h46_nightlife_m',
  'Sport (m)': 'h54_sport_m', 'Sport (f)': 'h55_sport_f', Police: 'cop00_m' };
// swap the player's entry in the character list before the game reads it
const realFetch = window.fetch;
window.fetch = async function (input, init) {
  const res = await realFetch.call(this, input, init);
  const skin = SKINS[get('ps-skin')];
  if (!skin || skin === 'player' || !String(input.url || input).includes('humans.json')) return res;
  const data = await res.clone().json(), pick = data.people.find(p => p.id === skin);
  if (!pick) return res;
  data.people = data.people.map(p => p.id === 'player' ? { ...pick, id: 'player', zone: 'player' } : p);
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
};

let g, admin = false, firing = false, tag, tagText = '';
const css = 'position:fixed;z-index:100002;font:18px Arial,sans-serif;color:#fff;';
const make = (el, style) => { const x = document.createElement(el); x.style.cssText = css + style; return x; };
const log = make('div', 'left:14px;bottom:34vh;pointer-events:none;text-shadow:0 1px 3px #000;max-width:40vw');
const box = make('input', 'left:14px;bottom:29vh;width:320px;display:none;background:#000b;border:1px solid #fff6;padding:6px');
box.maxLength = 120; box.placeholder = 'Nachricht, dann Enter';
const menu = make('div', 'left:50%;top:50%;transform:translate(-50%,-50%);display:none;background:#1b0d33ee;padding:20px;border-radius:10px;width:300px');
menu.innerHTML = '<b>Skin</b><p><select style="width:100%">' + Object.keys(SKINS).map(s => `<option>${s}</option>`).join('') +
  '</select></p><b>Name</b><p><input maxlength="16" style="width:95%"></p><button>Speichern und neu laden</button> <p>B = schliessen</p>';
const sel = menu.querySelector('select'), nameIn = menu.querySelector('input');
sel.value = get('ps-skin') || 'Standard'; nameIn.value = get('ps-name') || 'Player';
menu.querySelector('button').onclick = () => { set('ps-skin', sel.value); set('ps-name', nameIn.value.trim() || 'Player'); location.reload(); };

function line(name, text) {
  const d = document.createElement('div'); d.textContent = `${name}: ${text}`; log.append(d);
  while (log.children.length > 6) log.firstChild.remove();
  setTimeout(() => d.remove(), 15000);
}
window.__chat = line;
const myName = () => (admin ? '[ADMIN] ' : '') + (window.__mp?.online ? window.__mp.name : get('ps-name') || 'Player');
async function toggleAdmin() {
  if (admin) { admin = false; return g.hud.notify('Admin-Modus aus', 3000); }
  document.exitPointerLock?.();
  const code = prompt('Admin-Code'); if (code === null) return;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim())))].map(b => b.toString(16).padStart(2, '0')).join('');
  admin = hash === '4b6239f4fd7edb3a1f13510e6a29024c85b9849f0128282929efdf04c4de13f4';
  g.hud.notify(admin ? 'Admin-Modus an: unsterblich + Auto-Aim' : 'Falscher Code', 4000);
}
// registered before all other scripts, so typing never triggers game keys
addEventListener('keydown', e => {
  const typing = document.activeElement === box || document.activeElement === nameIn;
  if (typing) {
    e.stopImmediatePropagation();
    if (document.activeElement === box && (e.code === 'Enter' || e.code === 'Escape')) {
      const text = box.value.trim();
      if (e.code === 'Enter' && text) { line(myName(), text); window.__mp?.send({ t: 'chat', name: myName(), text }); }
      box.value = ''; box.blur(); box.style.display = 'none';
    }
    return;
  }
  if (!g) return;
  if (e.code === 'KeyT') { e.preventDefault(); box.style.display = 'block'; box.focus(); }
  if (e.code === 'KeyB') { menu.style.display = menu.style.display === 'none' ? 'block' : 'none'; document.exitPointerLock?.(); }
  if (e.code === 'KeyI') { e.preventDefault(); toggleAdmin(); }
}, true);
addEventListener('mousedown', e => { if (e.button !== 1) firing = true; });
addEventListener('mouseup', () => firing = false);

function nameTag() {
  const text = myName();
  if (text !== tagText) {
    tagText = text;
    const c = document.createElement('canvas'); c.width = 384; c.height = 64;
    const x = c.getContext('2d'); x.font = 'bold 36px Arial'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeText(text, 192, 45);
    x.fillStyle = admin ? '#ffcc33' : '#fff'; x.fillText(text, 192, 45);
    tag.material.map?.dispose(); tag.material.map = new g.THREE.CanvasTexture(c); tag.material.needsUpdate = true;
  }
  const p = g.player.position;
  tag.position.set(p.x, p.y + 2.15, p.z); tag.visible = !g.player.state.inVehicle && !g.ui.dead;
}
function autoAim() {
  const w = g.player.weapon;
  if (!admin || !firing || g.player.state.inVehicle || g.ui.paused || !g.weapons.isGun(w)) return;
  const cam = g.camera.position, dir = g.camera.getWorldDirection(new g.THREE.Vector3()), now = Math.atan2(dir.x, dir.z);
  const players = [...(window.__mp?.others.values() || [])].map(o => ({ x: o.x, y: o.y, z: o.z }));
  const people = (g.peds.list || []).filter(p => !p.dead && p.pos).map(p => p.pos);
  let best, score = .8; // radians: only targets roughly in front
  for (const list of [players, people]) {
    for (const t of list) {
      const dx = t.x - cam.x, dz = t.z - cam.z, d = Math.hypot(dx, dz);
      if (d > 80 || d < 2) continue;
      const diff = Math.atan2(Math.sin(Math.atan2(dx, dz) - now), Math.cos(Math.atan2(dx, dz) - now));
      if (Math.abs(diff) < score) { score = Math.abs(diff); best = { diff, d, y: t.y + 1.1 }; }
    }
    if (best) break; // real players come first
  }
  if (!best) return;
  g.cameraYaw += best.diff * .6;
  g.cameraPitch += (Math.asin(dir.y) - Math.atan2(best.y - cam.y, best.d)) * .6;
}
(function wait() {
  if (!(window.game?.post && window.game.hud && window.game.weapons && !document.getElementById('loading'))) return setTimeout(wait, 300);
  g = window.game;
  document.body.append(log, box, menu);
  // in admin mode damage still counts, but health never drops below 1
  let hp = g.player.health;
  Object.defineProperty(g.player, 'health', { configurable: true, enumerable: true, get: () => hp, set: v => hp = admin ? Math.max(1, v) : v });
  tag = new g.THREE.Sprite(new g.THREE.SpriteMaterial({ depthTest: false })); tag.scale.set(2.4, .4, 1); g.scene.add(tag);
  const render = g.post.render.bind(g.post);
  g.post.render = dt => { nameTag(); autoAim(); return render(dt); };
  g.hud.notify('T Chat, B Skins, I Admin', 6000);
})();
})();
