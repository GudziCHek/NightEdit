'use strict';

NightEdit.audioSettings = (() => {
  const key = 'night-edit.audio.v1';
  const defaults = { master: 60, music: 35, effects: 75, ambience: 32, ui: 50, muted: false, pause: true };
  function read(storage) {
    let source;
    try { source = JSON.parse(storage?.getItem(key) || 'null'); } catch { /* Используем исходные уровни. */ }
    const result = { ...defaults };
    for (const [id, value] of Object.entries(defaults)) {
      const n = source?.[id];
      if (typeof value === 'boolean' ? typeof n === 'boolean' : Number.isInteger(n) && n >= 0 && n <= 100) {
        result[id] = n;
      }
    }
    return result;
  }

  function song(state) {
    if (state.trial) return 'trials';
    if (state.practice) return 'lesson';
    if (state.phase === 'menu') return 'menu';
    if (state.phase === 'end') return state.hp ? 'victory' : 'defeat';
    if (!state.duel) return 'library';
    return 'binder_phase' + NightEdit.binder.phase(state.foes[0].hp, state.hard);
  }
  return { key, read, song };
})();

NightEdit.createAudio = function createAudio(root, storage) {
  const q = selector => root.querySelector(selector);
  const config = NightEdit.audioSettings;
  const settings = config.read(storage);
  const dialog = q('.sound-panel');
  const button = q('.sound-open');
  const mute = q('.sound-mute');
  const pause = q('.sound-pause');
  const meters = [...dialog.querySelectorAll('input[type=range]')];
  const Context = window.AudioContext || window.webkitAudioContext;
  const channels = {};
  const samples = new Map();
  const playing = new Set();
  let context, music, rewindGain, requested, failed = !Context;
  let variation = 0;
  let inArchive = false;
  let away = false;
  const paused = () => away || (settings.pause && document.hidden);

  function target(param, value, speed = .025) {
    param.setTargetAtTime(value, context.currentTime, speed);
  }

  function mix(immediate = false) {
    if (!context) return;
    for (const [name, node] of Object.entries(channels)) {
      let gain = settings[name] / 100;
      if (name === 'master' && settings.muted) gain = 0;
      if (name === 'music' && inArchive) gain *= .38;
      if (immediate) node.gain.value = gain;
      else target(node.gain, gain, name === 'music' ? .075 : .018);
    }
  }

  let roomTimer, rustles=0;
  function ambience() {
    clearTimeout(roomTimer);
    if(!context || paused() || !requested || !['menu','lesson','library','trials'].includes(requested.id)){
      cancel('air');
      return;
    }
    function breathe(){
      if(paused())return;
      const i=rustles++%6;
      schedule([{id:i===2?'rustle':'wick',x:38+(i*113)%250,gain:.81}],'air','ambience');
      roomTimer=setTimeout(breathe,[6600,4400,9300,5300,6100,8200][i]);
    }
    roomTimer=setTimeout(breathe,2600);
  }
  function sync(state) {
    const room=state.phase==='menu' || state.trial || state.practice || state.page==null
      ? undefined:NightEdit.pages.room(state)?.id;
    const before=requested?.id;
    requested = { id: config.song(state), page: state.page, room, perfect: state.hp === 3, run: state.run };
    if (context && !paused()) music?.play(requested);
    if(before!==requested.id) ambience();
  }

  function visibility() {
    if (!context || failed) return;
    ambience();
    if (paused()) {
      music?.pause?.(true);
      context.suspend().catch(() => {});
    } else {
      context.resume().then(() => {
        if (paused()) return;
        music?.pause?.(false);
        if (requested) music?.play(requested);
      }).catch(() => {});
    }
  }

  function unlock() {
    if (failed || paused()) return;
    if (context) {
      if (context.state !== 'running') visibility();
      return;
    }
    try {
      context = new Context();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .13;
      limiter.connect(context.destination);
      for (const id of ['master', 'effects', 'ui', 'music', 'ambience']) {
        const node = channels[id] = context.createGain();
        node.connect(id === 'master' ? limiter : channels.master);
      }
      rewindGain = context.createGain();
      rewindGain.connect(channels.music);
      music = NightEdit.createScorePlayer?.(context, rewindGain);
      mix(true);
      visibility();
    } catch {
      failed = true;
      reflect();
    }
  }

  function cancel(tag) {
    if (!context) return;
    for (const v of playing) {
      if (v.tag !== tag) continue;
      target(v.gain.gain, 0, .009);
      v.source.stop(context.currentTime + .04);
      playing.delete(v);
    }
  }

  function buffer(id) {
    if (!samples.has(id)) {
      const pcm = NightEdit.effects.render(id);
      const sample = context.createBuffer(1, pcm.length, NightEdit.effects.rate);
      sample.getChannelData(0).set(pcm);
      samples.set(id, sample);
    }
    return samples.get(id);
  }

  function schedule(events, tag = 'action', lane = 'effects') {
    if (!context || failed || settings.muted || !settings[lane] || paused()) return;
    const start = context.currentTime + .008;
    if (events.some(e => e.id === 'clock')) {
      const gain = rewindGain.gain;
      gain.cancelScheduledValues(start);
      gain.setTargetAtTime(.12, start, .045);
      gain.setTargetAtTime(1, start + .46, .14);
    }
    for (const { id, at = 0, x = 160, gain = 1 } of events) {
      const when = start + at / 1000;
      const active = [...playing].filter(v => v.start <= when && v.end > when);
      if (active.length >= 8 && ['bounce', 'pop', 'tap'].includes(id)) continue;
      if (active.length >= 12) continue;
      const source = context.createBufferSource();
      source.buffer = buffer(id);
      const pitch = [1, 1.029, .976, 1.014, .99];
      source.playbackRate.value = ['pop', 'bounce', 'bomb', 'block', 'tap'].includes(id)
        ? pitch[variation++ % pitch.length] : 1;
      const level = context.createGain();
      level.gain.value = gain / Math.sqrt(1 + .26 * active.length);
      source.connect(level);
      if (context.createStereoPanner && x !== 160) {
        const pan = context.createStereoPanner();
        pan.pan.value = NightEdit.clamp((x - 160) / 180, -.75, .75);
        level.connect(pan);
        pan.connect(channels[lane]);
      } else level.connect(channels[lane]);
      const v = { source, gain: level, tag, start: when, end: when + source.buffer.duration / source.playbackRate.value };
      playing.add(v);
      source.onended = () => playing.delete(v);
      source.start(when);
    }
  }

  function ui(id) { schedule([{ id }], 'menu', 'ui'); }

  function reflect() {
    const off = settings.muted || !settings.master;
    button.classList.toggle('silent', off);
    button.title = off ? 'Звук выключен · Настройки' : 'Настройки звука · M';
    mute.setAttribute('aria-pressed', String(settings.muted));
    mute.textContent = settings.muted ? 'Включить звук' : 'Выключить звук';
    pause.checked = settings.pause;
    q('.sound-unavailable').hidden = !failed;
    for (const canvas of root.querySelectorAll('.speaker')) {
      canvas.closest('button').title = button.title;
      paintSpeaker(canvas, off);
    }
  }

  function paintSpeaker(canvas, off) {
    const g = canvas.getContext('2d');
    const { box, line, dot } = NightEdit.createPixels(g);
    const color = off ? '#bd9ca8' : '#ffcc79';
    g.clearRect(0, 0, 20, 18);
    box(1, 7, 5, 5, color);
    for (let i = 0; i < 5; i++) box(5 + i, 7 - i, 1, 5 + i * 2, color);
    line(2, 7, 5, 7, '#fff0bd');
    if (off) {
      for (const d of [-1, 1]) line(12, 9 + d * 3, 18, 9 - d * 3, '#fc6374');
    } else {
      for (const r of [3, 6]) {
        for (let i = -10; i <= 10; i++) dot(11 + r * Math.cos(i * .11), 9 + r * Math.sin(i * .11), color);
      }
    }
  }

  function change() {
    mix();
    reflect();
    try { storage?.setItem(config.key, JSON.stringify(settings)); } catch { /* Настройки живут в памяти. */ }
  }

  function toggle() {
    settings.muted = !settings.muted;
    change();
    ui('select');
  }

  for (const meter of meters) {
    const id = meter.dataset.volume;
    const label = q('.volume-' + id);
    meter.value = settings[id];
    label.textContent = settings[id] + '%';
    meter.addEventListener('input', () => {
      settings[id] = Number(meter.value);
      label.textContent = settings[id] + '%';
      change();
    });
    meter.addEventListener('change', () => {
      if (id === 'effects') schedule([{ id: 'bounce' }]);
      else if(id==='ambience')schedule([{id:'rustle'}],'air','ambience');
      else if (id !== 'music') ui('select');
    });
  }
  for (const opener of root.querySelectorAll('.sound-open,.lesson-sound'))
    opener.addEventListener('click', () => dialog.showModal());
  q('.sound-close').addEventListener('click', () => dialog.close());
  mute.addEventListener('click', toggle);
  pause.addEventListener('change', () => {
    settings.pause = pause.checked;
    change();
    visibility();
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
    if (event.target.matches?.('input:not([type=range],[type=checkbox]), textarea, [contenteditable=true]')) return;
    unlock();
    if (event.code === 'KeyM' || event.key?.toLowerCase() === 'm') {
      event.preventDefault();
      toggle();
    }
  });
  root.addEventListener('pointerdown', unlock, true);
  root.addEventListener('click', event => {
    unlock();
    const clicked = event.target.closest('button');
    if (!clicked || clicked.matches('.fire,.slot,.sound-mute,.journal-open,.journal-close,.relic,.use-clock,.rescue')) return;
    ui('tap');
  }, true);
  q('.journal-open').addEventListener('click', () => {
    inArchive = true;
    mix();
    ui('archive');
  });
  q('.journal').addEventListener('close', () => {
    inArchive = false;
    mix();
    ui('close');
  });
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', () => { away = true; visibility(); });
  window.addEventListener('pageshow', () => { away = false; visibility(); });
  reflect();
  return { sync, schedule, cancel, ui };
};
