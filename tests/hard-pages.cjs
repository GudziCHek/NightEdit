'use strict';

// node tests/hard-pages.cjs --build пересобирает номера вариантов.
// В браузере выполняется только один выбранный вариант, без поиска решений.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { N } = require('./duel.cjs');
const { route, builds } = require('./balance.cjs');
const { threat, pages } = N;
const build = process.argv.includes('--build');
const bank = [];
for (const [page,alt] of [[0,false],[1,false],[1,true],[2,false],[2,true]]) {
  const name = pages.rooms[page][Number(alt)].name;
  const [min,max] = threat.budgets[page];
  const signatures = new Set(), row = [];
  let wins = 0, turns = 0, total = 0, highest = 0;
  for (let id = 0; id < 1000; id++) {
    const seed = id * 1000 ** (2 - page);
    const branch = alt ? '11' : '00';
    const base = pages.layout(seed, page, branch);
    for (let attempt = build ? 0 : N.hardLayouts[bank.length][id]; ; attempt++) {
      if (attempt > 2000) throw Error([name,id,'слишком много попыток']);
      const foes = threat.variant(base, page, id, attempt);
      const mark = foes && pages.signature(foes);
      const paths = [];
      // В Вестибюле хотя бы одна угроза требует внимания помимо двух Бомб.
      // Если все щиты соседствуют с Бомбами, оставляем ещё и Стрелу.
      const pressure = page || (foes && (pages.isolated(foes) || foes.some(f => f.kind === 'swift')));
      if (foes && pressure && !signatures.has(mark)) {
        for (const perks of builds[page]) {
          const solution = route(foes, page, perks);
          if (!solution) break;
          paths.push(solution);
        }
      }
      if (paths.length !== builds[page].length) {
        if (build) continue;
        throw Error([name,id,attempt]);
      }
      if (!build) assert.deepEqual(pages.layout(seed, page, branch, true), foes);
      assert.ok(threat.value(foes) >= min && threat.value(foes) <= max);
      const champions = foes.filter(f => f.mark);
      assert.equal(champions.length, threat.quota(page,id));
      assert.equal(new Set(champions.map(f => f.mark)).size, Math.min(5, champions.length));
      assert.ok(champions.every(f => N.enemies.accepts(f, f.mark) && champions.filter(c => c.mark === f.mark).length <= 2));
      assert.equal(mark.replaceAll('.', '').length, foes.length);
      assert.ok(foes.filter(f => f.kind === 'swift').every(f => f.y <= 62));
      assert.equal(foes.filter(f => f.kind === 'healer').length, Number(page === 2));
      assert.deepEqual(foes.filter(f => f.y === 118).map(f => f.x).sort(), base.filter(f => f.y === 118).map(f => f.x).sort());
      total += threat.value(foes);
      highest = Math.max(highest, attempt);
      signatures.add(mark);
      row.push(attempt);
      wins += paths.length;
      turns += paths.reduce((n,p) => n + p.length, 0);
      break;
    }
  }
  bank.push(row);
  console.log(name, { layouts:row.length, wins, cost:total/row.length, mean:turns/wins, highest });
}
if (build) {
  const data = bank.map(row => {
    const lines = [];
    for (let i=0; i<row.length; i+=40) lines.push('    ' + row.slice(i,i+40).join(',') + ',');
    return '  [\n' + lines.join('\n') + '\n  ],';
  });
  const result = "'use strict';\n\n// node tests/hard-pages.cjs --build. Вестибюль, Читальный зал, Закрытый фонд, Картотека, Мастерская.\nNightEdit.hardLayouts = [\n" + data.join('\n') + '\n];\n';
  fs.writeFileSync(path.join(__dirname, '../src/game/hard-layouts.js'), result);
}
