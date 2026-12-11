/* PORT SOLANA graphics modes, simulation distance and cosmetics. Press O. */
(() => {
let g, player = null, wear, glow, shown = {}, tick = 0;
// res: render scale, far: draw distance (m), sim: people/cars distance, fog: minimum haze
const MODES = {
  Potato: { res: .5, far: 1100, sim: 60, fog: .0035, sh: false, bloom: false, aa: false, ao: false },
  Low: { res: .7, far: 1600, sim: 90, fog: .0022, sh: false, bloom: false, aa: true, ao: false },
  Medium: { res: .85, far: 2800, sim: 130, fog: .0014, sh: true, bloom: false, aa: true, ao: false },
  High: { res: 1, far: 8000, sim: 190, fog: 0, sh: true, bloom: true, aa: true, ao: false },
  Ultra: { res: 1.2, far: 8000, sim: 300, fog: 0, sh: true, bloom: true, aa: true, ao: true },
};
const save = { mode: 'Medium', sim: 130, hat: 'None', glasses: 'None', back: 'None', outfit: 'None', glow: 'None' };
try { Object.assign(save, JSON.parse(localStorage.getItem('ps-extras'))); } catch {}
const store = () => { try { localStorage.setItem('ps-extras', JSON.stringify(save)); } catch {} };
let scale = MODES[save.mode].res;
const OPT = { hat: ['None', 'Cap', 'Top hat', 'Crown'], glasses: ['None', 'Shades', 'Neon visor'], back: ['None', 'Backpack', 'Cape'],
  outfit: ['None', 'Red', 'Blue', 'Gold', 'Pink', 'Shadow'], glow: ['None', 'Red', 'Blue', 'Gold', 'Pink'] };
const COL = { Red: 0xff5555, Blue: 0x5599ff, Gold: 0xffcc44, Pink: 0xff77cc, Shadow: 0x333340 };

const panel = document.createElement('div');
panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100001;display:none;background:#1b0d33ee;color:#fff;padding:22px 28px;border-radius:10px;font:20px "Barlow Condensed",Arial,sans-serif;min-width:320px;max-height:90vh;overflow:auto';
const row = (label, key, list) => `<p style="display:flex;justify-content:space-between;gap:16px">${label}<select data-k="${key}">${list.map(v => `<option>${v}</option>`).join('')}</select></p>`;
panel.innerHTML = '<b style="font-size:28px">Settings</b>' + row('Graphics', 'mode', Object.keys(MODES)) +
  '<p>Simulation distance: <span></span> m<br><input type="range" min="40" max="300" step="10" data-k="sim" style="width:100%"></p>' +
  row('Hat', 'hat', OPT.hat) + row('Glasses', 'glasses', OPT.glasses) + row('Back', 'back', OPT.back) + row('Outfit tint', 'outfit', OPT.outfit) + row('Car underglow', 'glow', OPT.glow) + '<p>Press O to close</p>';
document.body.append(panel);
const sync = () => { panel.querySelectorAll('[data-k]').forEach(el => el.value = save[el.dataset.k]); panel.querySelector('span').textContent = save.sim; };

function graphics() {
  const m = MODES[save.mode], r = g.renderer;
  scale = m.res;
  r.setPixelRatio(r.getPixelRatio()); g.post.composer?.setPixelRatio(r.getPixelRatio());
  if (g.post.bloom) g.post.bloom.enabled = m.bloom;
  if (g.post.smaa) g.post.smaa.enabled = m.aa;
  g.settings.quality = m.ao ? 'ultra' : 'high';
  if (r.shadowMap.enabled !== m.sh) {
    r.shadowMap.enabled = m.sh; r.shadowMap.needsUpdate = true;
    g.scene.traverse(o => [].concat(o.material || []).forEach(x => x.needsUpdate = true));
  }
  g.camera.far = m.far; g.camera.updateProjectionMatrix();
}
function mesh(group, geo, color, x, y, z, basic) {
  const T = g.THREE, o = new T.Mesh(geo, new (basic ? T.MeshBasicMaterial : T.MeshStandardMaterial)({ color, side: 2 }));
  o.position.set(x, y, z); group.add(o); return o;
}
function dress() {
  const T = g.THREE;
  [...wear.children].forEach(c => { wear.remove(c); c.geometry.dispose(); c.material.dispose(); });
  const h = save.hat, cyl = (a, b, c) => new T.CylinderGeometry(a, b, c, 16), box = (a, b, c) => new T.BoxGeometry(a, b, c);
  if (h === 'Cap') { mesh(wear, cyl(.12, .13, .09), 0xcc2233, 0, 1.82, 0); mesh(wear, box(.16, .02, .12), 0xcc2233, 0, 1.79, .15); }
  if (h === 'Top hat') { mesh(wear, cyl(.2, .2, .02), 0x111111, 0, 1.8, 0); mesh(wear, cyl(.12, .12, .24), 0x111111, 0, 1.93, 0); }
  if (h === 'Crown') mesh(wear, new T.CylinderGeometry(.14, .12, .11, 8, 1, true), 0xffcc33, 0, 1.84, 0);
  if (save.glasses !== 'None') mesh(wear, box(.19, .045, .02), save.glasses === 'Shades' ? 0x050505 : 0x33ffee, 0, 1.68, .13, save.glasses !== 'Shades');
  if (save.back === 'Backpack') mesh(wear, box(.32, .42, .17), 0x2f5d50, 0, 1.25, -.23);
  if (save.back === 'Cape') mesh(wear, new T.PlaneGeometry(.55, 1), 0x7a1fd1, 0, .95, -.24).rotation.x = .18;
  glow.material.color.setHex(COL[save.glow] || 0);
  tint();
}
function findPlayer() {
  const p = g.player.position, others = new Set((g.peds.list || []).map(x => x.root));
  return g.scene.children.find(o => {
    if (others.has(o) || Math.hypot(o.position.x - p.x, o.position.z - p.z) > .4) return false;
    let skin = false; o.traverse(c => skin ||= !!c.isSkinnedMesh); return skin;
  });
}
function tint() {
  player?.traverse(o => {
    if (!o.isMesh) return;
    if (!o.userData.base) { o.material = [].concat(o.material).length > 1 ? o.material.map(m => m.clone()) : o.material.clone(); o.userData.base = [].concat(o.material).map(m => m.color?.clone()); }
    [].concat(o.material).forEach((m, i) => { const b = o.userData.base[i]; if (b) m.color.copy(b); if (b && COL[save.outfit]) m.color.multiply(new g.THREE.Color(COL[save.outfit])); });
  });
}
function limit(obj, pos) {
  if (!obj || !pos) return;
  const p = g.player.position, far = Math.hypot(pos.x - p.x, pos.z - p.z) > save.sim;
  if (far && obj.visible) { obj.visible = false; obj.userData.psHidden = true; }
  else if (!far && obj.userData.psHidden) { obj.visible = true; obj.userData.psHidden = false; }
}
function frame() {
  const m = MODES[save.mode], s = g.player.state, p = g.player.position;
  if (m.fog && g.scene.fog) g.scene.fog.density = Math.max(g.scene.fog.density, m.fog);
  for (const x of g.peds.list || []) limit(x.root, x.pos);
  for (const v of g.vehicles.list || []) if (v !== s.vehicle) limit(v.mesh, v.mesh?.position);
  if (!player && tick++ % 60 === 0) { player = findPlayer(); tint(); }
  wear.visible = !s.inVehicle && !g.ui.dead; wear.position.copy(p); wear.rotation.y = g.player.heading;
  glow.visible = !!(s.inVehicle && COL[save.glow]); glow.position.set(p.x, p.y + .12, p.z);
}
panel.addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return;
  save[k] = k === 'sim' ? +e.target.value : e.target.value;
  if (k === 'mode') { save.sim = MODES[save.mode].sim; graphics(); } else if (k !== 'sim') dress();
  store(); sync();
});
addEventListener('keydown', e => {
  if (!g || e.code !== 'KeyO') return;
  const open = panel.style.display === 'none'; panel.style.display = open ? 'block' : 'none';
  if (open) document.exitPointerLock?.();
});
(function wait() {
  if (!(window.game?.post?.composer && window.game.hud && !document.getElementById('loading'))) return setTimeout(wait, 300);
  g = window.game;
  const r = g.renderer, set = r.setPixelRatio.bind(r), get = r.getPixelRatio.bind(r), cs = g.post.composer.setPixelRatio.bind(g.post.composer);
  const base = get();
  // the game keeps its own dynamic resolution; we scale underneath it
  let wanted = base;
  r.setPixelRatio = v => { wanted = v; set(v * scale); }; r.getPixelRatio = () => wanted;
  g.post.composer.setPixelRatio = v => cs(v * scale);
  wear = new g.THREE.Group(); g.scene.add(wear);
  glow = new g.THREE.Mesh(new g.THREE.RingGeometry(1.2, 2.5, 32), new g.THREE.MeshBasicMaterial({ transparent: true, opacity: .6, side: 2, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; g.scene.add(glow);
  const render = g.post.render.bind(g.post);
  g.post.render = dt => { frame(); return render(dt); };
  graphics(); dress(); sync();
  g.hud.notify('Press O for graphics and cosmetics', 5000);
})();
})();
