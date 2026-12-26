'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { N } = require('./duel.cjs');
const { readScore, midi } = require('../tools/export-midi.cjs');
const { songs, parts } = N.score;
const { create, rate } = N.instruments;

// Независимо читаем байты экспортированных дорожек и сверяем события,
// а не только заголовок файла. Экспортёр пишет статус для каждой ноты.
function readMidi(file) {
  let pos = 0;
  function take(n) {
    assert.ok(pos + n <= file.length);
    pos += n;
    return file.subarray(pos - n, pos);
  }
  const int = n => take(n).readUIntBE(0, n);
  function variable() {
    let n = 0, byte;
    do {
      byte = int(1);
      n = n * 128 + (byte & 127);
    } while (byte & 128);
    return n;
  }
  assert.equal(take(4).toString(), 'MThd');
  assert.equal(int(4), 6);
  assert.equal(int(2), 1);
  const count = int(2), ticks = int(2);
  const result = { notes: [], names: [], ends: [], ticks };
  for (let i = 0; i < count; i++) {
    assert.equal(take(4).toString(), 'MTrk');
    const end = int(4) + pos;
    let at = 0;
    const active = new Map();
    while (pos < end) {
      at += variable();
      const status = int(1);
      if (status === 255) {
        const type = int(1);
        const data = take(variable());
        if (type === 3) result.names.push(data.toString());
        if (type === 81) result.tempo = data.readUIntBE(0, 3);
        if (type === 88) result.meter = [...data];
        if (type === 47) {
          result.ends.push(at);
          assert.equal(pos, end);
        }
        continue;
      }
      const code = status >> 4;
      const ch = status & 15;
      const pitch = int(1);
      assert.ok(pitch < 128);
      if (code === 12) continue;
      const velocity = int(1);
      assert.ok(velocity < 128);
      if (code === 11) continue;
      if (code === 9) {
        assert.ok(velocity && !active.has(pitch));
        active.set(pitch, [at, ch, pitch, velocity]);
      } else {
        assert.equal(code, 8);
        assert.ok(active.has(pitch) && active.get(pitch)[0] < at);
        result.notes.push([...active.get(pitch), at]);
        active.delete(pitch);
      }
    }
    assert.equal(active.size, 0);
  }
  assert.equal(pos, file.length);
  return result;
}

test('Все четырнадцать MIDI совпадают с партитурой игры, у каждого инструмента своя дорожка', () => {
  const exportScore = readScore();
  assert.equal(Object.keys(songs).length, 9);
  const { editions }=require('../tools/export-midi.cjs');
  const files=editions(exportScore.songs);
  assert.equal(files.length,14);
  for (const song of editions(songs)) {
    const bytes = midi(files.find(s=>s.id===song.id), exportScore.parts);
    const result = readMidi(bytes);
    assert.equal(result.ticks, 480);
    assert.equal(result.tempo, Math.round(60000000 / song.bpm));
    assert.deepEqual(result.meter, [4, 2, 24, 8]);
    const used = new Set(song.notes.map(n => n.part));
    const names = Object.entries(parts).filter(([id]) => used.has(id)).map(([, p]) => p.name);
    assert.deepEqual(result.names.slice(1), names);
    assert.deepEqual(result.ends, result.names.map(() => song.beats * result.ticks));
    const expected = song.notes.map(n => [
      Math.round(n.at * 480), parts[n.part].channel, n.pitch, n.velocity, Math.round((n.at + n.length) * 480),
    ]);
    assert.deepEqual(result.notes.sort(), expected.sort(), song.id);
  }
});

test('Стереосинтез одинаков при разбиении на блоки. Добавочные слои действительно звучат', () => {
  const full = create(songs.library, { page: 2 }).next(rate);
  assert.notDeepEqual(full[0], full[1]);
  const blocks = create(songs.library, { page: 2 });
  const a = blocks.next(7101), b = blocks.next(rate - 7101);
  for (const i of [0, 1]) {
    assert.deepEqual(a[i], full[i].subarray(0, 7101));
    assert.deepEqual(b[i], full[i].subarray(7101));
  }
  const first = create(songs.library).next(rate);
  const second = create(songs.library, { page: 1 }).next(rate);
  assert.notDeepEqual(first[0], second[0]);
  assert.notDeepEqual(second[0], full[0]);
});

test('Музыка боя повторяется с хвостами, победа и поражение завершаются один раз', () => {
  for (const song of Object.values(songs)) {
    // Короткое кольцо для проверки стыка без прокрутки всего трека.
    const demo = { ...song, beats: 4, notes: song.notes.filter(n => n.at < 4) };
    const stream = create(demo);
    const [l, r] = stream.next(stream.frames);
    assert.ok(l.every(n => Math.abs(n) < 1) && r.some(n => Math.abs(n) > .05), song.id);
    const next = stream.next(100);
    if (song.loop) {
      assert.ok(next[0].length === 100 && Math.abs(next[0][0] - l.at(-1)) < .1);
    } else {
      assert.equal(next, null);
      assert.ok(Math.abs(l.at(-1)) < .0001);
    }
  }
});

test('Золотой звон добавляется только в последнем такте идеальной победы', () => {
  const win = create(songs.victory), gold = create(songs.victory, { perfect: true });
  assert.deepEqual(win.next(9 * rate), gold.next(9 * rate));
  assert.notDeepEqual(win.next(3 * rate), gold.next(3 * rate));
});

function audioClock() {
  const starts = [], stops = [];
  return {
    currentTime: 0, starts, stops,
    createBuffer: (n, length, hz) => ({
      duration: length / hz, getChannelData: () => new Float32Array(length),
    }),
    createGain: () => ({ connect() {}, gain: { setTargetAtTime() {}, cancelScheduledValues() {} } }),
    createBufferSource: () => ({
      connect() {}, start(at) { starts.push({ at, loop: this.loop }); }, stop(at) { stops.push(at); },
    }),
    decodeAudioData: async () => ({ duration: 12 }),
  };
}

test('Обновление прицела и пауза не перезапускают музыку. Смена фазы и откат гасят предыдущую тему', () => {
  const ctx = audioClock();
  const player = N.createScorePlayer(ctx, {});
  try {
    player.play({ id: 'library', page: 0, run: 0 });
    const blocks = ctx.starts.length;
    assert.ok(blocks >= 2 && blocks <= 4);
    player.play({ id: 'library', page: 1, run: 0 });
    player.pause(true);
    player.pause(false);
    assert.equal(ctx.starts.length, blocks);
    assert.equal(ctx.stops.length, 0);
    for (const id of ['binder_phase1', 'binder_phase2', 'binder_phase1']) player.play({ id, run: 0 });
    assert.equal(ctx.stops.length, blocks * 3);
    assert.equal(ctx.starts.length, blocks * 4);
  } finally { player.pause(true); }
});

test('Подстановка записи, ответ после смены фазы и запасная тема для повреждённого файла', async t => {
  const ctx = audioClock();
  const player = N.createScorePlayer(ctx, {});
  const old = N.musicFiles;
  const wait = () => new Promise(resolve => setImmediate(resolve));
  let finish;
  t.mock.method(globalThis, 'fetch', path => path === 'bad.ogg' ? Promise.resolve({ ok: false, status: 404 })
    : path === 'late.ogg' ? new Promise(resolve => { finish = resolve; })
    : Promise.resolve({ ok: true, arrayBuffer() {} }));
  const warning = t.mock.method(console, 'warn', () => {});
  try {
    N.musicFiles = { library: 'custom.ogg', binder_phase1: 'late.ogg', binder_phase2: 'bad.ogg' };
    player.play({ id: 'library', run: 0 });
    await wait();
    assert.deepEqual(ctx.starts.map(s => s.loop), [true]);
    player.play({ id: 'binder_phase1', run: 0 });
    player.play({ id: 'binder_phase2', run: 0 });
    await wait();
    assert.equal(warning.mock.callCount(), 1);
    const count = ctx.starts.length;
    assert.ok(count > 1 && !ctx.starts.at(-1).loop);
    finish({ ok: true, arrayBuffer() {} });
    await wait();
    assert.equal(ctx.starts.length, count);
  } finally {
    N.musicFiles = old;
    player.pause(true);
  }
});

test('Меню и уроки звучат отдельно. После 12 писем в меню вступает шкатулка',()=>{
  assert.equal(N.audioSettings.song({phase:'menu'}),'menu');
  assert.equal(N.audioSettings.song({practice:'item',phase:'end'}),'lesson');
  assert.equal(N.audioSettings.song({phase:'aim'}),'library');
  const {menu,lesson}=songs;
  assert.ok(menu.loop && lesson.loop);
  const answer=menu.notes.filter(n=>n.layer===1);
  assert.ok(answer.length>8);
  assert.deepEqual(answer.map(n=>[n.at-32,n.pitch]),lesson.notes.filter(n=>n.part==='box' && n.at<16).map(n=>[n.at,n.pitch]));
  const pair=[0,1].map(page=>create({...menu,notes:menu.notes.filter(n=>n.at>=32).map(n=>({...n,at:n.at-32}))},{page}).next(rate));
  assert.notDeepEqual(pair[0][0],pair[1][0]);
});
