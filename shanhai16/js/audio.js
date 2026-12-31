/* 山海十六 — 全部音效與配樂皆即時合成，無外部音檔 */
const SND = (() => {
  let ac, sfx, mus, timer = 0, voices = [];
  const vol = { sfx: .8, music: .35, voice: .9 };
  function init() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      try { ac = new C(); } catch (e) { return false; }
      const cp = ac.createDynamicsCompressor(); cp.connect(ac.destination);
      sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(cp); mus.connect(cp); set(vol);
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
    return true;
  }
  function set(v) { Object.assign(vol, v); if (ac) { sfx.gain.value = vol.sfx; mus.gain.value = vol.music * .5; } if (ac && vol.music > 0) music(true); else music(false); }
  const env = (t, a, d, p) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; };
  function tone(f, t, d, p, type = 'sine', out = sfx, f2) { const o = ac.createOscillator(), g = env(t, .004, d, p); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
  let nb; function noise(t, d, p, f, q = 1, type = 'bandpass', f2) {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = env(t, .003, d, p); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; s.connect(b).connect(g).connect(sfx); s.start(t); s.stop(t + d + .05);
  }
  const S = {
    draw: t => { noise(t, .07, .12, 2600, .8); tone(2100, t + .05, .09, .09); tone(3150, t + .05, .05, .04); },
    discard: t => { tone(150, t, .12, .5, 'sine', sfx, 70); noise(t, .035, .5, 1900, 1.2); noise(t + .045, .03, .22, 3200, 1.5); tone(1250, t + .002, .05, .13); },
    pick: t => tone(1500, t, .05, .06), tap: t => { tone(620, t, .06, .1); },
    call: t => { [0, .06, .11].forEach((d, i) => { noise(t + d, .035, .4, 1700 + i * 300, 1.2); tone(180, t + d, .08, .25, 'sine', sfx, 90); }); },
    flower: t => [1319, 1568, 2093].forEach((f, i) => tone(f, t + i * .07, .35, .09)),
    ting: t => [784, 1175, 1568].forEach((f, i) => tone(f, t + i * .09, .6, .14, 'triangle')),
    shuffle: t => { for (let i = 0; i < 26; i++) noise(t + Math.random() * .9, .03, .14 + Math.random() * .16, 1500 + Math.random() * 2200, 1.4); },
    win: t => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .09, 1.1, .16, 'triangle')); tone(98, t, 1.6, .5); noise(t, 1.4, .08, 5000, .5, 'highpass'); },
    big: t => { tone(65, t, 2.4, .7); tone(130, t, 2, .3); noise(t, 2.6, .25, 300, .6, 'bandpass', 2400);[523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + .3 + i * .1, 1.6, .15, 'triangle')); },
    lose: t => [440, 392, 330].forEach((f, i) => tone(f, t + i * .16, .6, .12, 'triangle')),
    whoosh: t => noise(t, .7, .3, 300, .8, 'bandpass', 3000)
  };
  function play(n) { if (vol.sfx > 0 && ac && ac.state === 'running') try { S[n](ac.currentTime + .005); } catch (e) { } }
  // 配樂：五聲音階的隨機撥弦，每次都不同
  const SC = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3]; let step = 0, at = 4;
  function music(on) {
    if (!on || document.hidden) { clearInterval(timer); timer = 0; return; }
    if (timer || !ac) return;
    let next = ac.currentTime + .2;
    timer = setInterval(() => {
      while (next < ac.currentTime + .6) {
        const b = step++ % 16;
        if (b === 0) { tone(98, next, 3.4, .16, 'sine', mus); tone(147, next, 3, .09, 'sine', mus); }
        if (b === 8) tone([110, 130.8, 87.3][Math.random() * 3 | 0], next, 3, .13, 'sine', mus);
        if (Math.random() < (b % 4 === 0 ? .85 : b % 2 ? .16 : .5)) { at = Math.max(0, Math.min(8, at + (Math.random() * 5 | 0) - 2)); tone(SC[at], next, 1.7, .15, 'triangle', mus); tone(SC[at] * 2, next, .5, .035, 'sine', mus); }
        next += .36;
      }
    }, 200);
  }
  const loadVoices = () => { try { voices = speechSynthesis.getVoices().filter(v => /^zh|cmn/i.test(v.lang)); voices.sort((a, b) => /TW|Hant/i.test(b.lang) - /TW|Hant/i.test(a.lang)); } catch (e) { } };
  if ('speechSynthesis' in window) { loadVoices(); try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { } }
  function say(text, pitch = 1) {
    if (!vol.voice || !('speechSynthesis' in window)) return;
    if (!voices.length) loadVoices(); if (!voices.length) return; // 裝置沒有中文語音就安靜，不用外語硬念
    try { const u = new SpeechSynthesisUtterance(text); u.voice = voices[0]; u.lang = voices[0].lang; u.pitch = pitch; u.rate = 1.12; u.volume = vol.voice; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { music(false); ac.suspend().catch(() => { }); try { speechSynthesis.cancel(); } catch (e) { } } else { ac.resume().catch(() => { }); music(vol.music > 0); } });
  return { init, set, play, say, start: () => { if (init()) music(vol.music > 0); } };
})();
