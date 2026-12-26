'use strict';

// Этаж — часть одного забега. Главы Хроник открывают находки, но не расширяют сумку.
NightEdit.relics = (() => {
  const catalog = {
    key: {
      name: 'Ключ архивариуса', goal: 'Впервые победи Переплётчика.',
      detail: 'После первого листа на выбор появятся четыре предмета вместо трёх.',
      lore: 'Открывает ящик, существование которого отрицают все сотрудники Академии.',
    },
    quill: {
      name: 'Перо первого хранителя', goal: 'Спаси четыре разных письма.',
      detail: 'Первый залп каждого листа получает тонкий луч под углом 8°. С Тройным отражением угол равен 16°. Сторону определяет сид.',
      lore: 'На основании пера выгравированы две буквы. Ф. А.',
    },
    clip: {
      name: 'Латунная скрепка', goal: 'Спаси восемь разных писем.',
      detail: 'Раз за лист задерживает второй шаг Стрелы или ускоренной кляксы, если он сотрёт слово. Враг остаётся у самой черты.',
      lore: 'Ею скрепляли страницы особо опасных заклинаний. Иногда этого хватало.',
    },
    scarf: {
      name: 'Лоскут красного шарфа', goal: 'Заверши первую книгу Хроник.',
      detail: 'Один раз за бой основной луч отскочит от Запретной правки. Золотой отблеск виден в прицеле. Постоянные разрывы гасят луч.',
      lore: 'Ты узнаёшь этот узор. Когда-то вы вдвоём помещались под этим шарфом.',
    },
    glass: {
      name: 'Осколок лунного стекла', goal: 'Сохрани все слова в Хардкоре.',
      detail: 'При наведении на книгу серебристая тень покажет, куда она переместится после ранения. Снятие замка не сдвигает книгу.',
      lore: 'В отражении происходящее всегда на мгновение опережает действительность.',
    },
    academy: {
      name: 'Печать древней Академии', goal: 'Победи в Хардкоре без применения предметов.',
      detail: 'Перед боссом можно заменить одно усиление. Печать открывает по одной скрытой карте из каждого выбора. Обмен в Картотеке остаётся доступен.',
      lore: 'Когда-то таких печатей было две. Обе принадлежали основателям Академии.',
    },
  };
  const ids = Object.keys(catalog);
  function capacity(floor = 1) {
    if (!Number.isInteger(floor) || floor < 1 || floor > 5) throw new RangeError('Этаж вне библиотеки');
    return { words: floor + 2, items: floor * 2, powers: floor * 2, relics: floor };
  }
  const limits = s => capacity(s.floor);
  const has = (s, id) => !!s.relics?.includes(id);
  const list = s => s.relics?.map(id => catalog[id].name).join(' · ') || 'Без реликвии';
  const canEquip = s => s.phase === 'end' || (s.phase === 'aim' && !s.page && !s.turn && !s.rewound);
  function valid(idsToWear, floor = 1) {
    return Array.isArray(idsToWear) && idsToWear.length <= capacity(floor).relics
      && idsToWear.every(id => ids.includes(id)) && new Set(idsToWear).size === idsToWear.length;
  }
  function newLog() {
    return { used: {}, phases: [0, 0, 0], thread: 0, foes: 0, feather: 0, stop: 0, rewind: 0 };
  }
  function use(s, id) {
    if (!s.traces) return;
    s.traces.used = { ...s.traces.used, [id]: (s.traces.used[id] || 0) + 1 };
  }
  function ready(s, id) {
    if (!has(s, id)) return false;
    if (id === 'quill') return !s.round;
    if (id === 'clip') return !s.clipUsed;
    if (id === 'glass') return true;
    return !s.traces?.used[id];
  }
  function offset(s) {
    const n = s.perks.includes(NightEdit.perk.TRIPLE) ? 16 : 8;
    return NightEdit.pages.random(s.seed, 704 + s.page)() < .5 ? -n : n;
  }
  function countShot(s, shot, lost) {
    if (shot.clipped >= 0 && !shot.victory) s.clipUsed = true;
    if (!s.traces) return;
    // Расход вещей учитывается даже при отмене выстрела. Всё остальное обратимо.
    const t = s.traces = { ...s.traces, phases: s.traces.phases.slice() };
    if (shot.stage) t.phases[shot.stage - 1]++;
    if (shot.used === 'clock') t.stop++;
    if (shot.autoCut && shot.cut) t.feather++;
    const torn = Number(!!(lost && shot.torn && !shot.saved));
    t.thread += torn;
    t.foes += lost - torn;
    for (const id of shot.triggered) use(s, id);
  }
  return { catalog, ids, capacity, limits, valid, list, has, canEquip, newLog, ready, offset, use, countShot };
})();

NightEdit.createRelicBook = function createRelicBook(storage, profile, chronicles, records) {
  const key = 'night-edit.relics.v1';
  const { ids, canEquip, valid } = NightEdit.relics;
  const earned = new Set();
  const unread = new Set();
  const rewards = new WeakMap();
  let selected = [];
  let stored;
  try { stored = JSON.parse(storage?.getItem(key) || 'null'); } catch { /* Пустая витрина. */ }
  for (const id of ids) {
    if (!Array.isArray(stored?.earned) || !stored.earned.includes(id)) continue;
    earned.add(id);
    if (Array.isArray(stored.unread) && stored.unread.includes(id)) unread.add(id);
  }
  if (valid(stored?.selected)) selected = stored.selected.filter(id => earned.has(id));
  function save() {
    try { storage?.setItem(key, JSON.stringify({ earned: [...earned], unread: [...unread], selected })); }
    catch { /* На время сессии. */ }
  }
  function award(s) {
    const letters = chronicles.best.length;
    const hard = profile.cursed.counts();
    const log = records.read(true);
    const goals = {
      key: profile.wins() || letters || profile.earned.has('hard') || log.wins || records.read().fastestFour,
      quill: letters >= 4, clip: letters >= 8, scarf: chronicles.complete(),
      glass: hard.perfect || log.perfect || profile.earned.has('supreme'),
      academy: log.edition.bare || (s?.hard && !s.legacy && s.stats?.used?.length === 0),
    };
    const fresh = ids.filter(id => goals[id] && !earned.has(id));
    for (const id of fresh) { earned.add(id); unread.add(id); }
    if (s) rewards.set(s, fresh);
    if (fresh.length) save();
  }
  award();
  function observe(s) {
    if (s.practice || s.trial) return;
    if (s.phase === 'end' && s.wonBinder && s.hp > 0 && !rewards.has(s)) award(s);
  }
  function apply(s, chosen = selected) {
    if (s.clean && chosen===selected) chosen=chosen.filter(id=>id!=='key');
    if (s.trial || s.practice || !canEquip(s) || (s.clean && chosen?.includes?.('key')) || s.phase === 'end' || !valid(chosen, s.floor)
        || !chosen.every(id => earned.has(id))) return false;
    s.traces ??= NightEdit.relics.newLog();
    s.relics = chosen.slice();
    return true;
  }
  function toggle(s, id) {
    if (!canEquip(s) || !earned.has(id)) return false;
    const equipped = s.phase === 'end' ? selected : s.relics || [];
    const next = equipped.includes(id) ? equipped.filter(x => x !== id)
      : [...equipped.slice(0, NightEdit.relics.limits(s).relics - 1), id];
    if (s.phase !== 'end' && !apply(s, next)) return false;
    selected = next;
    save();
    return true;
  }
  function markRead() {
    if (!unread.size) return;
    unread.clear();
    save();
  }
  return { earned, unread, observe, toggle, apply, markRead, selected: () => selected.slice(), rewards: s => rewards.get(s) || [] };
};
