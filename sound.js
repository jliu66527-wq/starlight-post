// 星光邮局 • 原创配乐《风吹信笺》，6/8 拍，D 大调。
// 所有乐器和纸张拟音均由 Web Audio 在本地合成。首次手势前不创建音频上下文。
(() => {
  'use strict';

  const enabled = { music: true, fx: true, voice: true };
  const sceneVolume = { home: 1, map: 0.9, play: 0.62, win: 1 };
  const flowerNotes = [62, 64, 66, 69, 71]; // 五声音阶
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  let ctx, buses, noise, strings, harp, beatTimer, beat = 0, beatTime = 0;
  let page = 'home', unlocked = false, paused = false, speaking = null;
  let noteTimer, solo = false;
  const recent = new Map();

  function volume(parent, level) {
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(parent);
    return gain;
  }

  function target(param, value, speed = 0.03) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, speed);
  }

  function mix() {
    if (!ctx) return;
    const music = enabled.music ? sceneVolume[page] : 0;
    const duck = solo ? 0.09 : speaking ? 0.31 : 1;
    target(buses.music.gain, music * duck, duck < 1 ? 0.034 : 0.25);
    target(buses.fx.gain, !enabled.fx ? 0 : speaking ? 0.57 : 1);
  }

  function makeSpace(master) {
    // 两条错开的早期反射，加一条短混响尾音。旁白保持清晰、居中。
    const convolver = ctx.createConvolver();
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.37), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const a = ir.getChannelData(ch);
      for (let i = 0; i < a.length; i++) {
        const t = i / ctx.sampleRate;
        a[i] = t > 0.035 ? (Math.random() * 2 - 1) * Math.exp(-5.7 * t) : 0;
      }
      a[Math.floor((ch ? 0.067 : 0.051) * ctx.sampleRate)] += 6;
      a[Math.floor((ch ? 0.109 : 0.092) * ctx.sampleRate)] += 3;
    }
    convolver.buffer = ir;
    convolver.connect(volume(master, 0.36));
    buses.music.connect(convolver);
    buses.fx.connect(convolver);
  }

  function init(AudioContext) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    const master = ctx.createDynamicsCompressor();
    master.threshold.value = -6;
    master.ratio.value = 7;
    master.knee.value = 6;
    master.attack.value = 0.003;
    master.release.value = 0.22;
    master.connect(ctx.destination);
    buses = { music: volume(master, 0), fx: volume(master, enabled.fx ? 1 : 0), voice: volume(master, 0.9) };
    const wave = s => ctx.createPeriodicWave(new Float32Array(s.length), new Float32Array(s));
    strings = wave([0, 1, 0.24, 0.15, 0.055, 0.037, 0.022, 0.014, 0.008]);
    harp = wave([0, 1, 0.38, 0.20, 0.016, 0.086, 0.043, 0.008, 0.014]);
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.4), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    makeSpace(master);
    mix();
    beatTime = ctx.currentTime + 0.12;
    beatTimer = setInterval(schedule, 65);
  }

  function unlock() {
    unlocked = true;
    if (paused) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AudioContext) {
      try { init(AudioContext); }
      catch (_) {
        clearInterval(beatTimer);
        ctx?.close().catch(() => {});
        ctx = null;
      }
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function set(options) {
    for (const key in enabled) {
      if (typeof options?.[key] === 'boolean') enabled[key] = options[key];
    }
    if (!enabled.voice) hush();
    mix();
  }

  function scene(name) {
    if (!Object.hasOwn(sceneVolume, name)) return;
    page = name;
    mix();
  }

  function suspend(hidden) {
    paused = Boolean(hidden);
    if (paused) {
      hush();
      ctx?.suspend().catch(() => {});
    } else if (unlocked) {
      unlock();
    }
  }

  // 声源和包络均只存活到尾音结束，长期游玩无需维护活跃音符列表。
  function place(out, pan) {
    if (!pan || !ctx.createStereoPanner) return out;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(out);
    return panner;
  }

  function tone(out, f, time, length, level, attack = 0.005, shape = 'sine', glide = 1) {
    const osc = ctx.createOscillator();
    const envelope = volume(out, 0);
    if (typeof shape === 'string') osc.type = shape;
    else osc.setPeriodicWave(shape);
    osc.frequency.setValueAtTime(f, time);
    if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(f * glide, time + length * 0.72);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + attack);
    envelope.gain.exponentialRampToValueAtTime(level * 0.003, time + length);
    envelope.gain.linearRampToValueAtTime(0, time + length + 0.025);
    osc.connect(envelope);
    osc.start(time);
    osc.stop(time + length + 0.03);
  }

  function rustle(t, length, level, freq) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.56;
    const gain = volume(buses.fx, 0);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + length * 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter);
    filter.connect(gain);
    source.start(t, Math.random() * 0.07, length);
  }

  function bell(out, n, time, level, length, pan = 0) {
    const bus = place(out, pan), f = hz(n);
    tone(bus, f, time, length, level);
    tone(bus, f * 2.004, time, length * 0.58, level * 0.21);
    tone(bus, f * 4.073, time, length * 0.24, level * 0.09, 0.002);
    tone(bus, f * 5.397, time, 0.095, level * 0.047, 0.001);
  }

  // 每个和弦依次存储低音与四个弦音，旋律每六个八分音符为一小节。
  const chords = {
    D: [38, 50, 57, 62, 66], A: [45, 52, 57, 61, 64],
    G: [43, 50, 55, 59, 62], B: [47, 54, 59, 62, 66],
    E: [40, 52, 55, 59, 64], F: [42, 54, 57, 61, 64],
    S: [45, 52, 57, 62, 64], H: [42, 50, 57, 62, 66]
  };
  const progression = 'DHGBEGSA' + 'DFGBEGAD' + 'BFGDEBSA' + 'GHGBEGAD';
  const melody = [
    [78,0,76,74,0,69], [0,0,71,69], [71,74,0,76,0,74], [0,0,0,69],
    [67,0,69,71,0,74], [79,0,78,76,0,74], [76,0,74,69], [0,0,0,0,69,76],
    [78,0,76,74,0,69], [73,0,0,76], [79,0,78,74,76], [78,0,0,0,74],
    [76,0,71,67], [71,74,0,79,78], [76,0,0,73,0,69], [74],
    [71,0,74,78,0,81], [78,0,76,73], [74,0,71,67,0,69], [66,0,0,69],
    [67,0,71,76,0,79], [78,0,74,71,0,69], [74,0,76,81,0,78], [76],
    [79,0,78,74,0,71], [69,0,74,78], [76,0,74,71,0,67], [66,0,0,69],
    [71,0,67,64,0,67], [74,0,79,78,0,74], [76,0,73,69,0,76], [74,0,0,0,69]
  ];
  const plucks = [[1,2,4,3,2,0], [1,0,2,4,3,2], [1,3,2,4,0,3], [1,2,3,4,2,0]];

  function playBeat(index, t) {
    const bar = Math.floor(index / 6) % 32, slot = index % 6;
    const chord = chords[progression[bar]];
    const turn = Math.floor(index / 192) % 3;
    const part = plucks[(bar + turn) % plucks.length][slot];
    const soft = page === 'play';
    const out = buses.music;
    if (slot === 0) {
      tone(place(out, -0.12), hz(chord[0]), t, 2.5, 0.085, 0.036, harp);
      [2, 3, 4].forEach((i, j) => {
        const f = hz(chord[i]);
        const level = 0.019 * (soft ? 0.8 : 1);
        tone(place(out, (j - 1) * 0.34), f, t, 2.93, level, 0.74, strings);
        tone(place(out, (1 - j) * 0.32), f * 1.003, t + 0.1, 2.82, level * 0.58, 0.9, strings);
      });
    }
    if (part && (!soft || slot !== 4)) {
      const level = [0.07,0.037,0.053,0.062,0.038,0.034][slot];
      tone(place(out, -0.24), hz(chord[part]), t + 0.009, 1.53, level, 0.009, harp);
    }
    const pitch = melody[bar][slot];
    if (pitch && (!soft || slot === 0 || (bar % 4 === 3 && slot === 3))) {
      if (turn === 1 && bar < 16) {
        tone(place(out, 0.18), hz(pitch - 12), t, 1.58, 0.066, 0.037, strings);
      } else {
        bell(out, pitch, t, soft ? 0.027 : 0.044, 1.78, 0.14);
      }
    }
    if (!soft && turn === 2 && bar % 4 === 3 && slot >= 3) {
      bell(out, chord[slot-1] + 12, t, 0.017, 1.18, -0.28);
    }
  }

  function schedule() {
    if (!ctx || paused || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (beatTime < now) beatTime = now + 0.016;
    while (beatTime < now + 0.17) {
      if (enabled.music) playBeat(beat, beatTime);
      const bar = Math.floor(beat / 6) % 8;
      beatTime += (page === 'play' ? 0.363 : 0.319) * (bar === 7 ? 1.046 : 1);
      beat = (beat + 1) % (192 * 3);
    }
  }

  function note(index) {
    if (!ctx || paused || !enabled.fx || !Number.isInteger(index) || !flowerNotes[index]) return;
    solo = true;
    clearTimeout(noteTimer);
    mix();
    noteTimer = setTimeout(() => { solo = false; mix(); }, 1250);
    const time = ctx.currentTime + 0.006;
    const pitch = flowerNotes[index], pan = (index - 2) * 0.13;
    bell(buses.fx, pitch, time, 0.19, 1.08, pan);
    tone(place(buses.fx, pan), hz(pitch) * 3.98, time, 0.14, 0.021, 0.001);
  }

  function sfx(name) {
    if (!ctx || paused || !enabled.fx) return;
    const t = ctx.currentTime + 0.005, fx = buses.fx;
    if (t - (recent.get(name) ?? -10) < (name === 'hover' ? 0.19 : 0.054)) return;
    recent.set(name, t);
    function chime(notes, step, level = 0.108, duration = 0.84) {
      notes.forEach((n, i) => bell(fx, n, t + i * step, level, duration, (i / notes.length - 0.5) * 0.28));
    }
    switch (name) {
      case 'hover':
        tone(fx, 747, t, 0.106, 0.031, 0.003, 'sine', 1.15);
        break;
      case 'tap':
        tone(fx, 468, t, 0.13, 0.099, 0.004, 'sine', 1.45);
        tone(fx, 875, t + 0.011, 0.066, 0.021);
        break;
      case 'stamp':
        rustle(t, 0.095, 0.48, 990);
        tone(fx, 215, t, 0.22, 0.17, 0.002, harp, 0.46);
        tone(fx, 404, t + 0.03, 0.14, 0.06, 0.003, harp, 0.78);
        break;
      case 'open':
        rustle(t, 0.19, 0.26, 1240);
        rustle(t + 0.064, 0.27, 0.11, 2490);
        bell(fx, 76, t + 0.122, 0.069, 0.66);
        break;
      case 'wrong':
        // 像木琴的两次轻敲，避免尖锐的失败提示。
        tone(fx, hz(62), t, 0.41, 0.111, 0.008, harp, 0.95);
        tone(fx, hz(57), t + 0.153, 0.56, 0.095, 0.012, harp, 0.985);
        break;
      case 'hint': chime([71, 78], 0.17, 0.092, 1.2); break;
      case 'next': chime([62, 66, 69], 0.069); break;
      case 'right': chime([74, 81], 0.114, 0.115, 1.08); break;
      case 'sparkle': chime([81, 86, 90, 93], 0.074, 0.047, 0.96); break;
      case 'win':
        [50, 57, 62, 66].forEach((n, i) => tone(fx, hz(n), t + i * 0.067, 2.24, 0.081, 0.026, harp));
        chime([69, 74, 78, 81], 0.113, 0.103, 1.37);
        bell(fx, 83, t + 0.60, 0.074, 1.2, -0.14);
        bell(fx, 86, t + 0.88, 0.1, 1.9, 0.1);
        break;
    }
  }

  function finish(job) {
    if (speaking !== job) return;
    clearTimeout(job.timer);
    speaking = null;
    mix();
    job.resolve();
  }

  function hush() {
    const job = speaking;
    if (!job) return;
    finish(job);
    if (job.source) {
      target(job.gain.gain, 0, 0.009);
      try { job.source.stop(ctx.currentTime + 0.047); } catch (_) {}
    }
    if (job.utterance) window.speechSynthesis?.cancel();
  }

  function fallback(job, text) {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return finish(job);
    const voices = synth.getVoices().filter(v => v.localService !== false && /^zh/i.test(v.lang));
    const v = voices.find(v => /CN|Hans/i.test(v.lang)) || voices[0];
    const utterance = new SpeechSynthesisUtterance(text);
    if (v) utterance.voice = v;
    utterance.lang = v?.lang || 'zh-CN';
    utterance.rate = 0.88;
    utterance.pitch = 1.07;
    utterance.onend = utterance.onerror = () => finish(job);
    job.utterance = utterance;
    synth.speak(utterance);
  }

  // 每次仅解码当前一句，手机无需一次性载入全部 PCM。取消与自然结束都会结束等待。
  function speak(text) {
    hush();
    if (!unlocked || paused || !enabled.voice || !text) return Promise.resolve();
    return new Promise(resolve => {
      const job = { resolve };
      speaking = job;
      mix();
      job.timer = setTimeout(() => { if (speaking === job) hush(); }, Math.max(4300, text.length * 530 + 2100));
      const backup = () => {
        if (speaking !== job) return;
        try { fallback(job, text); } catch (_) { finish(job); }
      };
      const mp3 = window.GAME_VOICES?.[text];
      if (!ctx || typeof mp3 !== 'string') return backup();
      try {
        const data = Uint8Array.from(atob(mp3), c => c.charCodeAt(0));
        ctx.decodeAudioData(data.buffer).then(buffer => {
          if (speaking !== job) return;
          const source = ctx.createBufferSource();
          job.gain = volume(buses.voice, 1);
          source.buffer = buffer;
          source.connect(job.gain);
          source.onended = () => finish(job);
          job.source = source;
          source.start();
        }).catch(backup);
      } catch (_) { backup(); }
    });
  }

  window.Sound = Object.freeze({ unlock, set, scene, suspend, sfx, note, speak, hush });
})();
