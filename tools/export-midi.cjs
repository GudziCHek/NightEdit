'use strict';

// node tools/export-midi.cjs [папка] — по одному SMF 1 на каждую тему.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function readScore() {
  const N = {};
  const code = fs.readFileSync(path.resolve(__dirname, '../src/audio/score.js'), 'utf8');
  vm.runInNewContext(code, { NightEdit: N });
  return N.score;
}

const ticks = 480;
const tick = beat => Math.round(beat * ticks);
function variable(n) {
  const bytes = [n & 127];
  while ((n >>>= 7)) bytes.unshift(128 | (n & 127));
  return bytes;
}

function track(name, events, end) {
  const bytes = [0, 0xff, 3, ...variable(name.length), ...Buffer.from(name, 'ascii')];
  let at = 0;
  events.sort((a, b) => a[0] - b[0]);
  for (const [time, ...data] of events) {
    bytes.push(...variable(time - at), ...data);
    at = time;
  }
  bytes.push(...variable(end - at), 0xff, 47, 0);
  const header = Buffer.alloc(8);
  header.write('MTrk');
  header.writeUInt32BE(bytes.length, 4);
  return Buffer.concat([header, Buffer.from(bytes)]);
}

function midi(song, parts) {
  const end = tick(song.beats);
  const tempo = Math.round(60000000 / song.bpm);
  const tracks = [track('Night Edit - ' + song.id, [
    [0, 0xff, 81, 3, tempo >> 16, tempo >> 8 & 255, tempo & 255],
    [0, 0xff, 88, 4, 4, 2, 24, 8],
  ], end)];
  for (const [id, part] of Object.entries(parts)) {
    const notes = song.notes.filter(n => n.part === id);
    if (!notes.length) continue;
    const ch = part.channel;
    const events = [];
    if (ch !== 9) events.push([0, 0xc0 | ch, part.program]);
    events.push([0, 0xb0 | ch, 10, Math.round(64 + part.pan * 63)]);
    for (const n of notes) {
      events.push([tick(n.at), 0x90 | ch, n.pitch, n.velocity]);
      events.push([tick(n.at + n.length), 0x80 | ch, n.pitch, 0]);
    }
    tracks.push(track(part.name, events, end));
  }
  const header = Buffer.alloc(14);
  header.write('MThd');
  header.writeUInt32BE(6, 4);
  header.writeUInt16BE(1, 8);
  header.writeUInt16BE(tracks.length, 10);
  header.writeUInt16BE(ticks, 12);
  return Buffer.concat([header, ...tracks]);
}

// Базовая тема и пять вариантов отдельно. В одном файле звучит одна комната.
function editions(songs){
  const files=Object.values(songs).filter(s=>s.id!=='library');
  const tune=songs.library;
  for(const [page,room] of [[2,null],[0,'hall'],[1,'vault'],[1,'reading'],[2,'index'],[2,'studio']]){
    files.push({...tune,id:room?'library_'+room:'library',
      notes:tune.notes.filter(n=>n.layer<=page && (!n.room || n.room===room))});
  }
  return files;
}

if (require.main === module) {
  const folder = path.resolve(process.argv[2] || 'music/midi');
  const { songs, parts } = readScore();
  fs.mkdirSync(folder, { recursive: true });
  for (const song of editions(songs)) {
    const file = path.join(folder, song.id + '.mid');
    fs.writeFileSync(file, midi(song, parts));
    console.log(file, '·', song.bpm, 'BPM ·', song.beats / 4, 'такт.');
  }
}
module.exports = { readScore, midi, editions };
