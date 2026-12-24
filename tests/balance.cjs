'use strict';

// node tests/balance.cjs --build пересобирает список проверенных кодов.
// Без флага проверяем опубликованный набор. Выполнять только в Node.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, 'src', name + '.js'), 'utf8');
const modules = ['content', 'items', 'bestiary', 'game/pages', 'game/enemies', 'game/history',
  'game/relics', 'game/inventory', 'game/items', 'game/beam', 'game/run'];
const N = new Function(modules.map(source).join('\n') + '\nreturn NightEdit;')();
const { pages, game, inventory, perk, enemies } = N;
const first = inventory.group(0);
const second = inventory.group(1);
const builds = [[[]], first.map(id => [id]), first.flatMap(a => second.map(b => [a, b]))];
const angles = Array.from({ length: 249 }, (_, i) => -62 + i * .5);
const cache = new Map();

// Для ранжирования ударов используем битовые маски контактов. Геометрию
// каждой клетки на всех углах рассчитывает штатный прицел, один раз.
function contacts(foe, perks, seal) {
  const shape = perks.includes(perk.SEAL) ? -1 : perks[0] ?? -1;
  const key = [shape, !!seal, perks.includes(perk.PIERCE), foe.x, foe.y, foe.guard, foe.mark === 'mirror', !!foe.coldSpent && perks.includes(perk.COLD)].join('/');
  if (!cache.has(key)) {
    const indices = [];
    for (let i = 0; i < angles.length; i++) {
      const aim = N.predict({ angle: angles[i], perks, seal, foes: [foe] });
      if (aim.n || Number.isFinite(aim.wounds[0])) indices.push(i);
    }
    cache.set(key, indices);
  }
  return cache.get(key);
}

function masks(foes, perks, embers = [], seal = false) {
  const hits = new Uint32Array(angles.length);
  const reach = enemies.blastRadius(perks);
  foes.forEach((foe, i) => {
    let mask = 1 << i;
    if (foe.kind === 'bomb') {
      const times = foes.map((_, j) => i === j ? 0 : Infinity);
      enemies.detonate(foes, times, reach).forEach((time, j) => {
        if (Number.isFinite(time)) mask |= 1 << j;
      });
    }
    if (foe.mark !== 'mirror' && embers.some(p => Math.hypot(p.x - foe.x, p.y - foe.y) <= enemies.radius)) {
      for (let j = 0; j < hits.length; j++) hits[j] |= mask;
    } else for (const index of contacts(foe, perks, seal)) hits[index] |= mask;
  });
  return hits;
}

function count(mask) {
  let total = 0;
  while (mask) { mask &= mask - 1; total++; }
  return total;
}

function opening(foes, page) {
  const hits = masks(foes, []);
  const min = [2, 3, 4][page];
  const cap = [5, 9, 14][page];
  let left = Infinity;
  let right = -Infinity;
  for (let i = 0; i < hits.length; i++) {
    const n = count(hits[i]);
    if (n > cap) return false;
    if (n >= min) {
      left = Math.min(left, i);
      right = i;
    }
  }
  return right - left >= 24;
}

// Это поиск доказательства проходимости, а не исчерпывающий перебор.
// Разыгрываем выбранные выстрелы через настоящие beginShot и finishShot.
function route(foes, page, perks, seal = perks.includes(perk.SEAL), openingAngle) {
  const state = {
    page, foes, perks, seal, inventory: [null, null],
    hp: 3, turn: 0, round: 0, phase: 'aim', stats: game.newStats(),
  };
  const path = [];
  while (state.foes.length && path.length < 9) {
    const hits = masks(state.foes, perks, state.embers, state.seal);
    const weights = state.foes.map(foe => {
      const y = foe.y + (foe.kind === 'swift' || foe.quick || foe.mark === 'lasting' || foe.mark === 'scribe' ? 28 : 0);
      return 10 + (y >= 146 ? 100 : y >= 118 ? 8 : y / 30)
        + (foe.kind === 'healer' ? 6 : foe.kind === 'split' ? 2 : 0);
    });
    let best = -1;
    let choice = 0;
    for (let i = 0; i < hits.length; i++) {
      if (!hits[i] || hits[i] === hits[i - 1]) continue;
      let score = 0;
      for (let mask = hits[i]; mask; mask &= mask - 1) score += weights[31 - Math.clz32(mask & -mask)];
      if (score > best) { best = score; choice = i; }
    }
    if (best < 0) return null;
    if (!path.length && openingAngle !== undefined) choice = openingAngle;
    const angle = angles[choice];
    const aim = game.aimAt(state, angle);
    assert.equal(aim.n + aim.wounds.filter(Number.isFinite).length, count(hits[choice]));
    game.finishShot(state, game.beginShot(state, aim));
    path.push(angle);
    if (state.hp < 3) return null;
  }
  return state.foes.length ? null : path;
}

function validate(foes, page, building = false) {
  if (!foes || !opening(foes, page)) return false;
  const routes = [];
  for (const perks of builds[page]) {
    let path = route(foes, page, perks);
    // Восковая волна меняет цепочки. Проверяем и другие первые залпы.
    if (!path && perks.includes(perk.SEAL)) {
      for (let i = 0; i < angles.length && !path; i++) path = route(foes, page, perks, true, i);
    }
    if (!path) return false;
    routes.push(path);
  }
  // Сохраняем старые сиды. Для них проверяем границы v0.4.4 по всем сборкам.
  // При генерации нового банка отбираем поля в более узком диапазоне.
  // Сравниваем старые поля с тем же эталоном без добавочного урона Печати.
  // Все прохождения выше и публикуемая средняя учитывают урон воска.
  const turns = routes.reduce((sum, path, i) => {
    const perks = builds[page][i];
    const control = !building && perks.includes(perk.SEAL) ? route(foes, page, perks, false) : path;
    return sum + (control || path).length;
  }, 0);
  if (page === 1 && (turns < (building ? 10 : 9) || turns > (building ? 12 : 13))) return false;
  if (page === 2 && turns < (building ? 46 : 41)) return false;
  return routes;
}

function main(build, limit = 1000) {
  if (!build) new Function('NightEdit', source('game/verified'))(N);
  const bank = build ? [[], [], []] : N.verified;
  for (const [page, list] of bank.entries()) {
    const signatures = new Set();
    const length = [];
    let tries = 0;
    if (!build) assert.equal(list.length, 1000);
    for (let i = 0; i < limit; ) {
      if (++tries > 200000) throw Error('Нет подходящих полей');
      const code = build ? tries : list[i];
      const foes = pages.generate(code, page);
      const routes = validate(foes, page, build);
      const mark = foes && pages.signature(foes);
      if (!routes || signatures.has(mark)) {
        if (!build) throw Error('Проверка не пройдена: лист ' + (page + 1) + ', код ' + code);
        continue;
      }
      signatures.add(mark);
      if (build) list.push(code);
      for (const path of routes) length.push(path.length);
      i++;
    }
    const avg = length.reduce((a, b) => a + b) / length.length;
    console.log({ page: page + 1, tries, layouts: signatures.size, wins: length.length, mean: avg.toFixed(2) });
  }
  if (build && limit === 1000) {
    const data = bank.map(list => {
      const lines = [];
      for (let i = 0; i < list.length; i += 20) lines.push('    ' + list.slice(i, i + 20).join(', ') + ',');
      return '  [\n' + lines.join('\n') + '\n  ],';
    });
    const text = "'use strict';\n\n// node tests/balance.cjs --build. Порядок определяет сид v0.3.1.\nNightEdit.verified = [\n";
    fs.writeFileSync(path.join(root, 'src/game/verified.js'), text + data.join('\n') + '\n];\n');
  }
}

if (require.main === module) main(process.argv.includes('--build'), Number(process.argv[3]) || 1000);
module.exports = { route, validate, builds };
