'use strict';

// Стереорендер для Web Audio и автономного прослушивания. Ноты, хвосты
// и эхо остаются живыми на стыках блоков и при повторении темы.
NightEdit.instruments = (() => {
  const rate = 24000;
  const table = Float32Array.from({ length: 8192 }, (_, i) => Math.sin(i * 2 * Math.PI / 8192));
  const sin = phase => table[Math.floor(phase * 8192) & 8191];
  const { min, max, round, exp, sqrt } = Math;

  // Атака и затухание в секундах, спад до отпускания клавиши, уровень.
  const shapes = {
    box: [.009, .65, 1.94, .245], bell: [.007, .96, 1.67, .145],
    gold: [.008, .69, 1.87, .164], piano: [.005, .42, 1.53, .225],
    pad: [.37, .61, .10, .104], bass: [.056, .28, .29, .226],
    harp: [.003, .42, 3.28, .18], pulse: [.007, .22, 6, .22],
    drums: [.003, .12, 8, .39],
  };

  function voice(note, beat, start) {
    const { part, pitch, velocity } = note;
    const [attack, release, decay, level] = shapes[part];
    const pan = NightEdit.score.parts[part].pan + (pitch % 5 - 2) * .049;
    const volume = level * velocity / 87;
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    const length = note.length * beat / rate;
    const end = start + round((length + release) * rate);
    const left = volume * sqrt(1 - pan), right = volume * sqrt(1 + pan);
    let seed = 719 * pitch;
    let last = 0;
    function drum(t) {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      const white = seed / 2147483648 - 1;
      const click = white - last;
      last = white;
      if (pitch === 42) return .28 * click * exp(-30 * t);
      const phase = (pitch === 41 ? 55 : 82.4) * t + 2.4 * (1 - exp(-32 * t));
      return sin(phase) + .36 * sin(phase * 1.51) + .39 * click * exp(-68 * t);
    }
    function timbre(t) {
      const p = t * hz;
      switch (part) {
        case 'box': case 'bell': case 'gold': {
          const glass = part !== 'box';
          const shine = sin(p * 2.01) + .47 * sin(p * 4.12) + .29 * sin(p * 5.37);
          return (.69 * sin(p) + .31 * sin(p * 1.0019))
            + shine * (glass ? .49 : .24) * exp(-4.2 * t);
        }
        case 'piano':
          return (.58 * sin(p) + .42 * sin(p * .9986)) + .33 * sin(p * 2.001)
            + (.19 * sin(p * 3.008) + .087 * sin(p * 5.026)) * exp(-4 * t);
        case 'harp': case 'pulse':
          return sin(p) + (.44 * sin(p * 2) + .27 * sin(p * 3) + .11 * sin(p * 4)) * exp(-8 * t);
        case 'bass': {
          const a = p + .029 * sin(t * 4.9);
          return .85 * sin(a) + .36 * sin(2 * a) + .195 * sin(3 * a) + .096 * sin(5 * a);
        }
        case 'pad': {
          const a = p + .032 * sin(t * 4.3);
          return (.56 * sin(a) + .29 * sin(a * .994) + .31 * sin(a * 1.004)
            + .24 * sin(a * 2.002) + .14 * sin(a * 2.99)) * (.86 + .14 * sin(t * .81));
        }
        case 'drums': return drum(t);
      }
    }
    function render(l, r, offset) {
      const through = min(l.length, end - offset);
      for (let i = max(0, start - offset); i < through; i++) {
        const t = (offset + i - start) / rate;
        const fade = min(1, (length + release - t) / release);
        const env = min(1, t / attack) * exp(-decay * t) * fade * fade;
        const v = timbre(t) * env;
        l[i] += v * left;
        r[i] += v * right;
      }
    }
    return { end, render };
  }

  function create(song, { page = 0, room, perfect = false } = {}) {
    const beat = rate * 60 / song.bpm;
    const level = { menu: 1.22, lesson: 1.10, trials: 1.08, library: 1.09, binder_phase1: .81, binder_phase2: .78, binder_phase3: .72, victory: 1.22, defeat: 1.21 }[song.id];
    const frames = round(beat * song.beats);
    const a = new Float32Array(round(beat * .75));
    const b = new Float32Array(round(beat * .5));
    const events = song.notes.map(note => ({ note, at: round(note.at * beat) }));
    let voices = [], frame = 0, cycle = 0, cursor = 0, wetL = 0, wetR = 0;

    function next(size) {
      if (!song.loop) size = min(size, frames - frame);
      if (size <= 0) return null;
      const end = frame + size;
      while (cursor < events.length && cycle + events[cursor].at < end) {
        const { note, at } = events[cursor++];
        if (note.layer <= page && (!note.room || note.room===room) && (note.part !== 'gold' || perfect)) {
          voices.push(voice(note, beat, at + cycle));
        }
        if (cursor === events.length && song.loop) {
          cycle += frames;
          cursor = 0;
        }
      }
      const l = new Float32Array(size), r = new Float32Array(size);
      for (const v of voices) v.render(l, r, frame);
      voices = voices.filter(v => v.end > end);
      // Перекрёстное эхо с приглушением верхов.
      for (let i = 0; i < size; i++) {
        const j = (frame + i) % a.length, k = (frame + i) % b.length;
        wetL += .36 * (a[j] - wetL);
        wetR += .34 * (b[k] - wetR);
        a[j] = r[i] + .29 * wetR;
        b[k] = l[i] + .33 * wetL;
        const fade = song.loop ? 1 : min(1, (frames - frame - i) / rate / .92);
        l[i] = Math.tanh((l[i] + wetL * .23) * level) * fade;
        r[i] = Math.tanh((r[i] + wetR * .2) * level) * fade;
      }
      frame = end;
      return [l, r];
    }
    return { next, frames, setPage(value, place) { page = value; room = place; } };
  }
  return { rate, create };
})();
