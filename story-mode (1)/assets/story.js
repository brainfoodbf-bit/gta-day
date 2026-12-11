/* PORT SOLANA story mode: "Saltwater Debt". Press J in game. */
(() => {
if (window.__story) return; window.__story = true;
const KEY = 'ps-story-v1';
const P = { LAUNDRY: [2887, 367], LOT: [2983, 474], MARINA: [-1934, 184], HOME: [3432, -112] };
const T = 'Teo', D = 'Dez', M = 'Mama Pilar', S = 'Victor Sable', R = 'Inez Ward';
// shot: [angleFrom, angleTo, distFrom, distTo, heightFrom, heightTo] around the player
const WIDE = [0, 1.2, 120, 70, 90, 45], ORBIT = [2, 3.4, 9, 7, 3, 2.4], LOW = [-.6, .2, 5, 3.5, 1, 1.6], RISE = [4, 5, 6, 90, 2, 80];
const CH = [
 { title: 'Homecoming', goal: "Get to Pilar's laundry on Meridian Avenue", at: P.LAUNDRY,
   intro: [[WIDE, D, 'Four years away. Port Solana still smells like salt and exhaust.'],
     [ORBIT, T, "Voicemail: Dez, if you're hearing this, I messed up. Don't trust the man in the white suit."],
     [LOW, D, 'My little brother. That message is nine days old.'],
     [LOW, D, 'Pilar practically raised us. If anyone knows where he is, she does.']] },
 { title: 'Borrowed Wheels', goal: 'Get in any car', vehicle: true,
   intro: [[ORBIT, M, 'Look who remembered the address. Sit. No, don’t sit. There’s no time.'],
     [LOW, M, 'Teo drove for Victor Sable. Sable buys blocks. Folks who won’t sell, their buildings burn.'],
     [ORBIT, D, 'And Teo?'],
     [LOW, M, 'Teo started writing it down. Names, dates, payments. Then he stopped coming home.']] },
 { title: 'The Ledger', goal: "Drive to Teo's rental lot on 5th Street", at: P.LOT, car: true,
   intro: [[LOW, M, 'He rented a bay on 5th Street. Whatever he hid, it’s there. Go quietly.'],
     [RISE, D, 'Quiet. Sure.']] },
 { title: 'Heat', goal: 'Lose the police', heat: 2,
   intro: [[ORBIT, D, 'A ledger, taped under the spare tyre. Every fire. Every payoff.'],
     [LOW, S, 'Mr. Marlowe. You have your brother’s habit of picking up things that aren’t his.'],
     [ORBIT, S, 'Half the precinct is on my payroll. I’ve just reported a stolen car. Yours.'],
     [RISE, D, 'He’s watching me. Move.']] },
 { title: 'The Crossing', goal: 'Cross the bay to the Miamarina before Sable does', at: P.MARINA, car: true, limit: 330,
   intro: [[ORBIT, R, 'Inez Ward, Solana Ledger. Teo called me. He’s alive, and he’s on my boat.'],
     [LOW, R, 'We cast off in five and a half minutes. Sable’s men are already driving over.'],
     [RISE, D, 'Then I’ll drive faster.']] },
];
const FINALE = [[WIDE, D, 'The Miamarina. For once in my life, I’m on time.'],
  [ORBIT, T, 'You came back. I figured you’d just delete the message.'],
  [LOW, D, 'I almost did. I’m done almost doing things.'],
  [ORBIT, S, 'Two hundred thousand dollars for the book, Mr. Marlowe. Your brother lives well. Everyone goes home.']];
const ENDINGS = [
 { name: 'Front Page', pay: 5000, lines: [[ORBIT, D, 'Inez. Print all of it.'],
   [LOW, R, 'Three arrests by morning. Sable was number one.'],
   [RISE, M, 'The block is still standing, baby. Come home and eat.']] },
 { name: 'White Suit', pay: 200000, lines: [[ORBIT, D, 'Count it out.'],
   [LOW, T, 'You sold them, Dez. Pilar’s building is on page six.'],
   [RISE, D, 'The money was real. So was the smoke over Meridian Avenue, a week later.']] },
];

const css = document.createElement('style');
css.textContent = `#story{position:fixed;inset:0;pointer-events:none;z-index:99999;font-family:'Barlow Condensed','Arial Narrow',sans-serif;color:#fff}
#story .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s}#story .t{top:0}#story .b{bottom:0}
#story.cine .bar{height:12vh}
#story .sub{position:absolute;bottom:14vh;left:10%;right:10%;text-align:center;font-size:clamp(18px,2.6vw,30px);text-shadow:0 2px 8px #000}
#story .sub b{display:block;color:#ffb38a;font-size:.75em}
#story .card{position:absolute;top:36%;width:100%;text-align:center;font:italic 800 clamp(36px,7vw,90px) 'Barlow Condensed',sans-serif;text-shadow:0 6px 30px #000;opacity:0;transition:opacity .8s}
#story .hint{position:absolute;right:20px;bottom:3vh;font-size:16px;opacity:.75}
#story .info{position:absolute;left:50%;top:14px;transform:translateX(-50%);font-size:22px;text-shadow:0 2px 6px #000;white-space:nowrap}
body.story-cine>*:not(#game):not(#story){visibility:hidden!important}`;
document.head.append(css);
const ui = document.createElement('div'); ui.id = 'story';
ui.innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="card"></div><div class="sub"></div><div class="info">Press J for story mode</div><div class="hint"></div>';
document.body.append(ui);
const $ = c => ui.querySelector('.' + c);

let g, scene = null, run = null, beacon, voice = true;
const save = i => { try { localStorage.setItem(KEY, i); } catch {} };
const load = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };

function say(who, text) {
  try { speechSynthesis.cancel(); if (!voice || !who) return;
    const u = new SpeechSynthesisUtterance(text.replace('Voicemail: ', ''));
    u.pitch = { [S]: .6, [M]: 1.2, [R]: 1.35, [T]: 1.05, [D]: .85 }[who]; speechSynthesis.speak(u);
  } catch {}
}
function card(text, ms = 2600) { const c = $('card'); c.textContent = text; c.style.opacity = 1; clearTimeout(c.t); c.t = setTimeout(() => c.style.opacity = 0, ms); }
function play(lines, done) {
  g.hud.setMission(null); g.waypoint = null; beacon.visible = false; $('info').textContent = '';
  scene = { lines, done, i: -1, t: 0, health: g.player.health }; nextLine();
}
function nextLine() {
  const s = scene; if (++s.i >= s.lines.length) return endScene();
  const [shot, who, text] = s.lines[s.i];
  s.shot = shot; s.t = 0; s.text = text; s.dur = 2.5 + text.length * .06;
  $('sub').innerHTML = '<b></b><span></span>'; $('sub').firstChild.textContent = who; say(who, text);
}
function freeze(on) {
  g.ui.phoneOpen = on; ui.classList.toggle('cine', on); document.body.classList.toggle('story-cine', on);
  $('hint').textContent = on ? 'Enter: next   Backspace: skip scene   V: voice' : '';
}
function endScene() { const d = scene.done; scene = null; say(); $('sub').textContent = ''; freeze(false); d(); }

function chapter(i) {
  const c = CH[i]; save(i); run = null;
  card(`${i + 1}. ${c.title}`);
  play(c.intro, () => {
    run = { i, c, left: c.limit };
    g.hud.setMission(c.goal);
    if (c.at) { g.waypoint = { x: c.at[0], z: c.at[1] }; beacon.position.set(c.at[0], 20, c.at[1]); beacon.visible = true; }
    if (c.heat) for (let n = 0; n < 500 && g.wanted.level < c.heat; n++) g.wanted.add(1);
  });
}
function finale() {
  save(0); card('The Last Boat');
  play(FINALE, () => { run = { choose: true }; freeze(true); $('hint').textContent = '';
    card('1  Expose him     2  Take the money', 1e8); });
}
function ending(n) {
  const e = ENDINGS[n]; run = null; $('card').style.opacity = 0;
  play(e.lines, () => { g.player.money += e.pay; card(`Ending: ${e.name}  +$${e.pay.toLocaleString()}`, 6000); $('info').textContent = 'Press J to replay'; });
}
function tick(dt) {
  if (!run || run.choose || g.ui.dead || g.ui.arrested) return;
  const { c } = run, p = g.player.position, inCar = g.player.state.inVehicle;
  if (c.limit) {
    run.left -= dt;
    if (run.left <= 0) { card('The boat left. Retrying.'); return chapter(run.i); }
  }
  let dist = c.at ? Math.hypot(p.x - c.at[0], p.z - c.at[1]) : 0, done;
  if (c.vehicle) done = inCar;
  else if (c.heat) done = g.wanted.level === 0;
  else done = dist < 18 && (!c.car || inCar);
  // the game clears its own waypoint on arrival, so restore it while we're still needed
  if (c.at && !g.waypoint && dist > 18) g.waypoint = { x: c.at[0], z: c.at[1] };
  $('info').textContent = (c.at ? `${Math.round(dist)} m` : '') +
    (c.limit ? `   ${Math.floor(run.left / 60)}:${String(Math.floor(run.left % 60)).padStart(2, '0')}` : '') +
    (c.car && !inCar && dist < 40 ? '   You need a car' : '');
  if (done) { const n = run.i + 1; run = null; n < CH.length ? chapter(n) : finale(); }
}
function camera() {
  const s = scene, k = Math.min(1, s.t / s.dur), e = k * k * (3 - 2 * k), v = s.shot, mix = n => v[n] + (v[n + 1] - v[n]) * e;
  const p = g.player.position, a = mix(0) + g.player.heading, d = mix(2);
  g.camera.position.set(p.x + Math.sin(a) * d, p.y + mix(4), p.z + Math.cos(a) * d);
  g.camera.lookAt(p.x, p.y + 1.3, p.z); g.camera.updateMatrixWorld();
}
function init() {
  g = window.game;
  beacon = new g.THREE.Mesh(new g.THREE.CylinderGeometry(2, 2, 40, 24, 1, true),
    new g.THREE.MeshBasicMaterial({ color: 0xff7a4f, transparent: true, opacity: .35, side: 2, depthWrite: false }));
  beacon.visible = false; g.scene.add(beacon);
  const render = g.post.render.bind(g.post);
  g.post.render = dt => { if (scene && !g.ui.paused) camera(); return render(dt); };
  let last = performance.now();
  (function loop(now) {
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
    if (g.ui.paused) document.body.classList.remove('story-cine');
    else if (scene) {
      document.body.classList.add('story-cine'); g.ui.phoneOpen = true; g.player.health = scene.health;
      scene.t += dt; $('sub').lastChild.textContent = scene.text.slice(0, Math.floor(scene.t * 45));
      if (scene.t > scene.dur) nextLine();
    } else tick(dt);
    requestAnimationFrame(loop);
  })(last);
  addEventListener('keydown', ev => {
    const k = ev.code;
    if (k === 'KeyV') { voice = !voice; if (!voice) say(); }
    if (scene && (k === 'Enter' || k === 'Backspace')) { ev.preventDefault(); ev.stopImmediatePropagation(); k === 'Enter' ? nextLine() : endScene(); }
    else if (run?.choose && (k === 'Digit1' || k === 'Digit2')) { ev.stopImmediatePropagation(); ending(k === 'Digit1' ? 0 : 1); }
    else if (k === 'KeyJ' && !scene && !run && !g.ui.paused) chapter(load());
    else if (k === 'KeyN' && ev.shiftKey && !scene) { save(0); chapter(0); }
  }, true);
}
(function wait() { window.game?.post && window.game.hud && !document.getElementById('loading') ? init() : setTimeout(wait, 300); })();
})();
