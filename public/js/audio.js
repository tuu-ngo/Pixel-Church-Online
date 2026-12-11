'use strict';
/* =====================================================================
   ÂM THANH (WebAudio, tổng hợp hoàn toàn bằng code)
   ===================================================================== */
const SFX = (() => {
  let ac = null, master = null, muted = false, organNodes = null, ambT = 0;
  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  const MIDI = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A3: 57, G3: 55, F3: 53, E3: 52, D3: 50, C3: 48, B3: 59 };

  function tone(freq, dur, { type = 'sine', vol = .2, at = 0, attack = .01, release = .2, dest = null } = {}) {
    const a = ctx(); if (!a) return;
    const t0 = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.setValueAtTime(vol, t0 + Math.max(attack, dur - release));
    g.gain.linearRampToValueAtTime(0, t0 + dur); o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + .05);
  }
  /* chuông đồng: các bội âm không điều hòa */
  function bell(at = 0, base = 196, vol = .35) {
    const a = ctx(); if (!a) return;
    for (const [m, v, d] of [[.5, .5, 4], [1, 1, 3.5], [1.19, .6, 2.5], [1.5, .4, 2], [2, .5, 1.6], [2.74, .25, 1.1], [3.76, .15, .8]])
      tone(base * m, d, { vol: vol * v * .3, at, attack: .005, release: d * .95 });
  }
  function handbell(at = 0) { for (let i = 0; i < 3; i++) for (const m of [1, 2.76, 5.4]) tone(1320 * m / (m > 2 ? 1.6 : 1), .6, { vol: .05, at: at + i * .12, attack: .002, release: .55 }); }
  function organChord(notes, dur, at = 0, vol = .06) {
    for (const n of notes) for (const [mul, v, ty] of [[1, 1, 'sine'], [2, .5, 'sine'], [.5, .6, 'triangle'], [3, .15, 'sine']])
      tone(NOTE(n) * mul, dur, { type: ty, vol: vol * v, at, attack: .08, release: .25 });
  }
  /* Đêm Thánh Vô Cùng / Stille Nacht (F. Gruber, 1818 — phạm vi công cộng) */
  const SILENT_NIGHT = [
    ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
    ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
    ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
    ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
    ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3],
    ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 4],
  ];
  /* Joy to the World (L. Mason, 1839) và Jingle Bells (J. Pierpont, 1857) — phạm vi công cộng */
  const JOY = [
    ['C5', 1], ['B4', .75], ['A4', .25], ['G4', 1.5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 1.5],
    ['G4', .5], ['A4', 1.5], ['A4', .5], ['B4', 1.5], ['B4', .5], ['C5', 3],
    ['C5', .5], ['C5', .5], ['B4', .5], ['A4', .5], ['G4', .5], ['G4', .75], ['F4', .25], ['E4', 1],
    ['C5', .5], ['C5', .5], ['B4', .5], ['A4', .5], ['G4', .5], ['G4', .75], ['F4', .25], ['E4', 1],
    ['E4', .5], ['E4', .5], ['E4', .5], ['E4', .5], ['E4', .5], ['F4', .25], ['G4', 1.75],
    ['C5', .5], ['A4', 1], ['G4', .75], ['F4', .25], ['E4', .5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 2],
  ];
  const JINGLE = [
    ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', .5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', .5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', .5], ['E4', .5], ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 2], ['G4', 2],
    ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', .5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', .5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', .5], ['E4', .5], ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1], ['C4', 4],
  ];
  /* Deck the Halls (dân ca xứ Wales, phạm vi công cộng) — nhạc nền 8-bit ở khu trò chơi */
  const DECK_A = [['G4', 1.5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['C4', 1], ['D4', .5], ['E4', .5], ['F4', .5], ['D4', .5], ['E4', 1.5], ['D4', .5], ['C4', 1], ['B3', 1], ['C4', 2]];
  const DECK = DECK_A.concat(DECK_A, [['D4', 1.5], ['E4', .5], ['F4', 1], ['D4', 1], ['E4', 1.5], ['F4', .5], ['G4', 1], ['D4', 1], ['E4', .5], ['F4', .5], ['G4', 1], ['A4', .5], ['B4', .5], ['C5', 1], ['B4', 1], ['A4', 1], ['G4', 2]], DECK_A, [['R', 4]]);
  const CAROLS = JOY.concat([['R', 4]], SILENT_NIGHT, [['R', 4]]);
  /* Máy phát giai điệu nền: hộp nhạc ở chợ, ca đoàn hát thánh ca */
  const players = {};
  function melodyTick(name, dt, on, mel, opt) {
    const st = players[name] = players[name] || { i: 0, t: 0 };
    if (!on || muted) { st.t = 0; return; }
    st.t -= dt; if (st.t > 0) return;
    const [n, d] = mel[st.i % mel.length], beat = opt.beat || .4, f = NOTE((MIDI[n] || 60) + (opt.oct || 0));
    if (n === 'R') { }
    else if (opt.chip) { tone(f, d * beat * .8, { type: 'square', vol: opt.vol, attack: .004, release: .05 }); tone(f / 4, d * beat * .5, { type: 'triangle', vol: opt.vol * 1.6, attack: .004, release: .05 }); if (d >= 1) tone(f / 2, beat * .4, { type: 'square', vol: opt.vol * .4, at: d * beat * .5, attack: .004, release: .04 }); }
    else if (opt.box) { tone(f, d * beat + .3, { type: 'sine', vol: opt.vol, attack: .003, release: d * beat }); tone(f * 2, .25, { type: 'sine', vol: opt.vol * .3, attack: .002, release: .2 }); }
    else { tone(f, d * beat * .95, { type: 'triangle', vol: opt.vol, attack: .05, release: .12 }); tone(f / 2, d * beat * .95, { type: 'sine', vol: opt.vol * .5, attack: .06, release: .12 }); tone(f * 1.26, d * beat * .9, { type: 'sine', vol: opt.vol * .25, attack: .08, release: .12 }); }
    st.t = d * beat; st.i++;
    if (st.i % mel.length === 0) st.t += 2.5;
  }
  const CHORDS = { C: [48, 55, 64], F: [53, 60, 69], G: [55, 62, 71], Am: [57, 60, 64], Dm: [50, 57, 65], Em: [52, 59, 64] };
  const PROG = ['C', 'Am', 'F', 'G', 'C', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'C', 'F', 'C', 'G', 'C'];

  /* Nhạc đàn organ nền trong thánh lễ (hòa âm đơn giản, tự viết) */
  let organOn = false, organStep = 0, organTimer = 0;
  function organTick(dt) {
    if (!organOn || muted) return;
    organTimer -= dt; if (organTimer > 0) return;
    organTimer = 2.2; const ch = CHORDS[PROG[organStep % PROG.length]];
    organChord(ch, 2.3, 0, .035);
    const mel = ch[1] + 12 + [0, 2, 4, 2][organStep % 4] * (organStep % 3 === 0 ? 0 : 1);
    tone(NOTE(mel), 1.0, { type: 'triangle', vol: .04, attack: .05 }); tone(NOTE(ch[2] + 12), 1.0, { type: 'triangle', vol: .035, at: 1.1, attack: .05 });
    organStep++;
  }
  function phone() { for (let i = 0; i < 6; i++) { tone(1400, .08, { type: 'square', vol: .05, at: i * .2 }); tone(1800, .08, { type: 'square', vol: .05, at: i * .2 + .09 }); } }
  function chirp() { const f = 2400 + Math.random() * 1500; for (let i = 0; i < 3; i++) tone(f + i * 200, .06, { vol: .015, at: i * .08, type: 'sine', attack: .005, release: .05 }); }
  function blip(ok = true) { tone(ok ? 880 : 220, .08, { type: 'square', vol: .04 }); if (ok) tone(1320, .08, { type: 'square', vol: .03, at: .07 }); }
  function coin() { tone(988, .07, { type: 'square', vol: .04 }); tone(1319, .15, { type: 'square', vol: .04, at: .07 }); }
  function step() { tone(90 + Math.random() * 30, .04, { type: 'triangle', vol: .03, attack: .002, release: .03 }); }
  function ambient(dt, outdoors, night) {
    ambT -= dt; if (ambT > 0) return; ambT = 2 + Math.random() * 5;
    if (outdoors && !night && !muted) chirp();
  }
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; }
  return {
    ctx, tone, bell, handbell, organChord, phone, chirp, blip, coin, step, ambient, NOTE, MIDI, SILENT_NIGHT, JOY, JINGLE,
    musicBox(dt, on, vol = .03) { melodyTick('box', dt, on, JINGLE, { box: true, oct: 12, vol, beat: .32 }); },
    chip(dt, on, vol = .014) { melodyTick('chip', dt, on, DECK, { chip: true, vol, beat: .2 }); },
    hymn(dt, on, vol = .018) { melodyTick('hymn', dt, on, SILENT_NIGHT, { vol, beat: .62 }); },
    carol(dt, on, vol = .05) { melodyTick('carol', dt, on, CAROLS, { vol, beat: .45 }); },
    chime() { [76, 79, 84, 88, 91].forEach((n, i) => tone(NOTE(n), .9, { type: 'sine', vol: .05, at: i * .09, attack: .003, release: .8 })); },
    organ(on) { if (on && !organOn) { organTimer = 0; } organOn = on; }, organTick,
    get muted() { return muted; }, setMuted,
    ringBells(n = 5, gap = 1.6) { for (let i = 0; i < n; i++) bell(i * gap, i % 2 ? 165 : 196, .35); },
    angelus() { let t = 0; for (const grp of [3, 3, 3]) { for (let i = 0; i < grp; i++) { bell(t, 220, .3); t += 1.3; } t += 2.5; } for (let i = 0; i < 9; i++) { bell(t, 220, .3); t += 1.1; } },
  };
})();
