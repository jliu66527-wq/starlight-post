/* 星星小邮差 · 《乘风送信》
 * 原创 6/8 拍乐曲。声音均由 Web Audio 现场合成，无需加载音频文件。
 * 页面只需在用户第一次点按时调用 unlock()，其他接口也可在解锁前调用。
 */
(() => {
  'use strict';

  // 每个和弦依次给出低音、分解和弦的三个音。旋律每格一个八分音符，0 为留白。
  const harmony = {
    F:  [41, 53, 57, 60], C:  [48, 55, 60, 64],
    Ce: [40, 55, 60, 64], Dm: [38, 53, 57, 60],
    Am: [45, 52, 55, 60], Bb: [46, 53, 58, 62],
    Fa: [45, 53, 57, 60], Gm: [43, 53, 58, 62],
    C7: [48, 52, 58, 60], Fc: [48, 53, 57, 60]
  };
  const score = [
    // 起飞
    ['F',  69, 0,72,74, 0,72], ['Ce', 67, 0, 0,64, 0,67],
    ['Dm', 65, 0,69,72, 0,74], ['Am', 69, 0, 0, 0, 0,67],
    ['Bb', 65, 0,70,69, 0,65], ['Fa', 72, 0,69,65, 0, 0],
    ['Gm', 67,69,70,74, 0,70], ['C7', 67, 0, 0, 0,60,64],
    // 掠过云朵
    ['F',  69, 0,72,74, 0,72], ['Ce', 67, 0,64,60, 0, 0],
    ['Dm', 62,65,69,72, 0,69], ['Am', 67, 0, 0,64, 0, 0],
    ['Bb', 62, 0,65,70, 0,69], ['Gm', 67, 0,62, 0,65,67],
    ['C7', 64, 0,67,72, 0,70], ['F',  69, 0, 0, 0, 0, 0],
    // 岛上的风
    ['Bb', 74, 0, 0,70, 0,65], ['Fa', 69, 0,72, 0,69, 0],
    ['Gm', 67, 0, 0,62,65,67], ['F',  69, 0, 0, 0, 0,72],
    ['Bb', 74, 0,77,74, 0,70], ['Dm', 69, 0,65,62, 0, 0],
    ['Gm',  0,62,65,67, 0,69], ['C7', 70, 0, 0,67, 0,64],
    // 回到邮局
    ['F',  65, 0,69,72, 0,74], ['Ce', 76, 0,72,67, 0, 0],
    ['Dm', 74, 0,72,69, 0,65], ['Am', 64, 0, 0, 0, 0,60],
    ['Bb', 62, 0,65,70, 0,69], ['Fc', 72, 0,69,65, 0, 0],
    ['C7', 67, 0,70,64, 0,67], ['F',  65, 0, 0, 0, 0, 0]
  ];
  const picking = [
    [0, 1, 2, 3, 2, 0], [0, 2, 3, 1, 0, 2],
    [0, 1, 0, 2, 3, 2], [0, 1, 3, 2, 0, 0]
  ];
  const scale = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86];

  let ctx, master, waves, noise, musicBus, effectsBus, ticker;
  let music = true, effects = true, paused = false, ducked = false;
  let location = 'home', tick = 0, nextTime = 0, beatLength = 0.26;

  function gain(target, level) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(target);
    return node;
  }

  function setup(Audio) {
    ctx = new Audio();
    master = gain(ctx.destination, 0.78);

    // 少量暗回声给近处的敲击声添一点空间感，不使用反馈环路。
    const room = ctx.createBiquadFilter();
    room.type = 'lowpass';
    room.frequency.value = 2400;
    room.connect(ctx.destination);
    for (const [seconds, volume] of [[0.083, 0.10], [0.146, 0.052]]) {
      const echo = ctx.createDelay(0.25);
      echo.delayTime.value = seconds;
      master.connect(echo);
      echo.connect(gain(room, volume));
    }

    waves = {};
    for (const [name, partials] of Object.entries({
      bass:  [0, 1, .44, .17, .08, .04],
      harp:  [0, 1, .32, .15, .05, .035, .012],
      flute: [0, 1, .08, .064, .02],
      wood:  [0, 1, .08, .03, .12, .01, 0, 0, 0, 0, .035],
      bell:  [0, 1, .17, .016, .032]
    })) {
      waves[name] = ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    }
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1;
    ctx.onstatechange = sync;
  }

  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  function tone(bus, type, midi, at, length, volume, bend = 0) {
    const source = ctx.createOscillator();
    const env = gain(bus, 0);
    if (waves[type]) source.setPeriodicWave(waves[type]);
    source.frequency.setValueAtTime(hz(midi), at);
    if (bend) source.frequency.exponentialRampToValueAtTime(hz(midi + bend), at + length * .63);
    const attack = type === 'flute' ? .064 : type === 'bass' ? .03 : .008;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + attack);
    if (type === 'flute') {
      env.gain.linearRampToValueAtTime(volume * .78, at + length * .60);
      source.detune.setValueAtTime(-11, at);
      source.detune.linearRampToValueAtTime(1, at + .08);
    }
    env.gain.exponentialRampToValueAtTime(.00005, at + length);
    source.connect(env);
    source.start(at);
    source.stop(at + length + .01);
  }

  function strike(bus, type, pitch, at, length, volume) {
    tone(bus, type, pitch, at, length, volume);
    // 敲击起音的非整数泛音很快散去，留下柔和基音。
    const bell = type === 'bell';
    tone(bus, 'sine', pitch + (bell ? 17.6 : 24.14), at, length * (bell ? .44 : .23), volume * .14);
  }

  function rustle(at, length, volume, from, to) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = .85;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = gain(effectsBus, 0);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + length * .22);
    env.gain.exponentialRampToValueAtTime(.00005, at + length);
    source.connect(filter);
    filter.connect(env);
    source.start(at, Math.random() * .15);
    source.stop(at + length);
  }

  function arrange(step, at, eighth) {
    const bar = Math.floor(step / 6);
    const pos = step % 6;
    const row = score[bar % score.length];
    const chord = harmony[row[0]];
    const quiet = location === 'play' || location === 'win';
    const alternate = bar >= score.length;
    const pick = picking[(bar + (alternate ? 2 : 0)) % 4][pos];

    if (!pos) tone(musicBus, 'bass', chord[0], at, eighth * 7, .076);
    if (pick && (!quiet || pos === 2 || pos === 3)) {
      tone(musicBus, 'harp', chord[pick], at + .012, eighth * 5.5, pos === 3 ? .066 : .05);
    }

    // 解谜时让出节奏和音域，保留低声部以及隔小节的轻柔应答。
    const pitch = row[pos + 1];
    if (!pitch || location === 'win') return;
    if (quiet) {
      if (!pos && bar % 2 === 0) tone(musicBus, 'harp', pitch, at, 1.9, .062);
      return;
    }
    const flute = (Math.floor(bar / 8) + Number(alternate) + Number(location === 'map')) % 2 === 1;
    if (flute) {
      let hold = 1;
      while (hold < 4 && pos + hold < 6 && !row[pos + hold + 1]) hold++;
      tone(musicBus, 'flute', pitch, at, eighth * hold + .086, .065);
    } else {
      strike(musicBus, 'wood', pitch, at, eighth * 4.5, pos % 3 ? .092 : .12);
    }
    if (bar % 4 === 3 && !pos) strike(musicBus, 'bell', pitch + 12, at, 1.8, .042);
  }

  // 仅提前排入约半拍，避免页面恢复时补奏积压的音符。
  function schedule() {
    if (!musicBus || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextTime < now) nextTime = now + .025;
    const target = location === 'play' ? .31 : location === 'map' ? .233 : .26;
    while (nextTime < now + .15) {
      beatLength += (target - beatLength) * .14;
      arrange(tick, nextTime, beatLength);
      tick = (tick + 1) % (score.length * 12);
      nextTime += beatLength;
    }
  }

  function adjust(bus, level) {
    if (!bus) return;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(level, now, .035);
  }

  function mix() {
    const levels = { home: .92, map: .88, play: .65, win: .42 };
    adjust(musicBus, levels[location] * (ducked ? .20 : 1));
    adjust(effectsBus, ducked ? .56 : 1);
  }

  // 切断旧总线的声音。旧音符会自行结束，再次开启时不会续播旧提示音。
  function sync() {
    if (!ctx) return;
    const active = !paused && ctx.state === 'running';
    if (active && effects) effectsBus ||= gain(master, 1);
    else if (effectsBus) {
      adjust(effectsBus, 0);
      effectsBus = null;
    }
    if (active && music) {
      if (!musicBus) {
        musicBus = gain(master, 0);
        nextTime = ctx.currentTime + .045;
        schedule();
        ticker = setInterval(schedule, 80);
      }
    } else if (musicBus) {
      clearInterval(ticker);
      adjust(musicBus, 0);
      musicBus = null;
    }
    mix();
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || paused) return;
    try {
      if (!ctx) setup(Audio);
      if (ctx.state !== 'running') ctx.resume().then(sync).catch(() => {});
      else if (!musicBus && !effectsBus) sync();
    } catch {
      // 无音频设备的环境仍然可以正常游玩。
    }
  }

  function play(name, index = 0) {
    if (!effectsBus || ctx.state !== 'running') return;
    const at = ctx.currentTime + .008;
    const ring = (note, delay, duration = .82, volume = .18, type = 'bell') =>
      strike(effectsBus, type, note, at + delay, duration, volume);
    const slide = (note, delay, duration, volume, bend) =>
      tone(effectsBus, 'sine', note, at + delay, duration, volume, bend);
    switch (name) {
      case 'tap':
        slide(69, 0, .115, .17, -7);
        break;
      case 'note':
        ring(scale[Math.abs(index | 0) % scale.length], 0, .89, .26, 'wood');
        break;
      case 'mail':
        rustle(at, .27, .17, 900, 3100);
        ring(72, .065);
        ring(77, .17, 1.15);
        break;
      case 'up':
        slide(65, 0, .19, .18, 12);
        ring(81, .11, .65, .10);
        break;
      case 'hint':
        ring(69, 0, .88, .14);
        ring(74, .145, .92, .13);
        ring(77, .29, 1.2, .14);
        break;
      case 'no':
        // 温和的下行二度，鼓励再试一次。
        slide(67, 0, .26, .16, -.65);
        ring(65, .15, .48, .14, 'wood');
        break;
      case 'yes':
        [69, 72, 77].forEach((n, i) => ring(n, i * .085, .87, .18, i ? 'bell' : 'wood'));
        break;
      case 'win':
        [65, 69, 72, 77, 76, 79, 77].forEach((n, i) =>
          ring(n, [0, .10, .20, .30, .56, .68, .84][i], i === 6 ? 1.9 : .82, .18, i < 3 ? 'wood' : 'bell'));
        [53, 60, 69].forEach(n => tone(effectsBus, 'harp', n, at + .84, 1.6, .115));
        break;
      case 'page':
        rustle(at, .21, .20, 1200, 4100);
        rustle(at + .105, .28, .14, 2900, 650);
        break;
      case 'takeoff':
        rustle(at, .82, .17, 280, 1700);
        for (let i = 0; i < 13; ++i) slide(39 + i, i * .068 - i * i * .0019, .12, .085, -4);
        [60, 65, 69, 72, 77].forEach((n, i) => ring(n, .18 + i * .084, 1, .13));
        break;
      case 'stamp':
        slide(52, 0, .2, .29, -15);
        rustle(at, .13, .29, 1750, 490);
        ring(60, .047, .24, .09, 'wood');
        break;
      case 'end':
        [65, 69, 72, 74, 77, 79, 81, 79, 77].forEach((n, i) =>
          ring(n, [0, .15, .3, .6, .75, .9, 1.2, 1.5, 1.66][i], 1.52, .15));
        [[53, 57, 60], [46, 58, 62], [48, 55, 64], [53, 57, 60]].forEach((chord, i) =>
          chord.forEach(n => tone(effectsBus, 'harp', n, at + [0, .6, 1.2, 1.66][i], 1.9, .11)));
        break;
    }
  }

  window.PostSound = Object.freeze({
    unlock, play,
    setMusic(on) { music = !!on; sync(); },
    setSfx(on) { effects = !!on; sync(); },
    duck(on) { ducked = !!on; mix(); },
    scene(name) {
      if (['home', 'map', 'play', 'win'].includes(name)) location = name;
      mix();
    },
    pause(on) {
      paused = !!on;
      sync();
      if (!paused && ctx && ctx.state !== 'running') unlock();
    }
  });
})();
