'use strict';

// Одинаковая серия для сравнения версий. Игрок смотрит на один ход,
// берёт первое предложенное усиление, пропускает вещи и не делает обменов.
const { N, fire, angles } = require('./duel.cjs');
const { game, inventory } = N;

function decide(state) {
  let score = -Infinity, angle = 0;
  // Шаг 2° моделирует грубое наведение. Полный поиск решений — в boss-balance.cjs.
  for (let i = 0; i < angles.length; i += 4) {
    const aim = game.aimAt(state, angles[i]);
    let value = (aim.bossHit ? 48 : 0) + (Number.isFinite(aim.cutAt) ? 58 : 0);
    for (let j = 0; j < state.foes.length; j++) {
      const f = state.foes[j];
      if (f.kind === 'binder' || !Number.isFinite(aim.hits[j])) continue;
      const y = f.y + (f.kind === 'swift' ? 28 : 0);
      value += 10 + (y >= 146 ? 60 : y >= 118 ? 8 : y / 30)
        + (f.kind === 'healer' ? 6 : f.kind === 'split' ? 2 : 0);
    }
    if (value > score) { score = value; angle = angles[i]; }
  }
  return angle;
}

function simulate(i, hard, relic) {
  // У каждой тройки цифр полный период 1000. Все четыре маршрута представлены поровну.
  const seed = i * 1000000 + ((i * 137 + 59) % 1000) * 1000 + ((i * 431 + 17) % 1000);
  const s = game.start(0, 0, seed, hard);
  if (relic) s.relics = [relic];
  s.path = '';
  s.branches = 2;
  const route = ['00','10','01','11'][i % 4];
  let atDoor = 0, pages = 0, full = 0;
  while (s.phase !== 'end' && s.phase !== 'chance' && s.turn < 65) {
    if (s.phase === 'aim') {
      if (s.duel?.wall?.span === 'full') full++;
      fire(s, decide(s));
    } else if (s.phase === 'pick') inventory.offer(s, inventory.powers(s.page,seed)[0]);
    else if (s.phase === 'loot') {
      inventory.take(s, null);
      if (s.duel) { atDoor = s.hp; pages = s.turn; }
    } else if (s.phase === 'fork') inventory.enterRoom(s, Number(route[s.page]));
    else throw Error(s.phase);
  }
  const win = s.phase === 'end' && s.hp > 0;
  return { reached: Number(!!atDoor), words: atDoor, pages, wins: Number(win),
    perfect: Number(win && s.hp === 3), turns: win ? s.turn : 0,
    thread: s.traces.thread, foes: s.traces.foes, full, limit: Number(s.turn >= 65) };
}

function series(hard, n, relic) {
  const sums = {};
  for (let i = 0; i < n; i++) {
    for (const [k,v] of Object.entries(simulate(i, hard, relic))) sums[k] = (sums[k] || 0) + v;
  }
  console.log(JSON.stringify({version:N.version, hard, n, relic, ...sums}));
}

if (require.main === module) series(process.argv.includes('--hard'), Number(process.argv[2]) || 1000, process.argv[3] === '--hard' ? process.argv[4] : process.argv[3]);
module.exports = { decide, simulate };
