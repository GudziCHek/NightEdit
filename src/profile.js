'use strict';

NightEdit.createProfile = function createProfile(storage) {
  const ordinary = NightEdit.createBossCollection(storage);
  const cursed = NightEdit.createBossCollection(storage, true);
  const unlocked = () => ordinary.won.size > 0 || cursed.won.size > 0;
  let hard = false;
  try { hard = unlocked() && storage?.getItem('night-edit.mode.v1') === 'hard'; } catch { /* Без диска. */ }

  function select(state, value) {
    if (value && !unlocked()) return false;
    if (state.phase !== 'end' && (state.phase !== 'aim' || state.page || state.turn || state.rewound)) return false;
    hard = value;
    try { storage?.setItem('night-edit.mode.v1', hard ? 'hard' : 'normal'); } catch { /* На эту сессию. */ }
    if (state.phase !== 'end') state.hard = hard;
    return true;
  }
  const key = 'night-edit.heritage.v1';
  const gifts = [
    { id: 'hard', name: 'Проклятый переплёт', goal: 'Победи Переплётчика. Сложность можно выбрать перед первым выстрелом.' },
    { id: 'gold', slot: 'trail', name: 'Золотой след', goal: 'Сохрани все три слова в бою с Переплётчиком.' },
    { id: 'keeper', slot: 'cat', name: 'Кот-хранитель', goal: 'Победи Переплётчика пять раз на любой сложности.' },
    { id: 'silver', slot: 'seal', name: 'Серебряная печать', goal: 'Победи без применения предметов за весь забег. Считаются победы с v0.4.2.' },
    { id: 'crimson', slot: 'trail', name: 'Багровый след', goal: 'Победи в «Проклятом переплёте».' },
    { id: 'supreme', slot: 'cat', name: 'Верховный хранитель', goal: 'Сохрани все три слова в «Проклятом переплёте».' },
  ];
  const equipped = { cat: '', trail: '', seal: '' };
  const earned = new Set();
  const unread = new Set();
  const wins = () => ordinary.counts().wins + cursed.counts().wins;
  const results = new WeakMap();
  let stored;
  try { stored = JSON.parse(storage?.getItem(key) ?? 'null'); } catch { /* Пустая коллекция. */ }
  for (const { id, slot } of gifts) {
    if (!Array.isArray(stored?.earned) || !stored.earned.includes(id)) continue;
    earned.add(id);
    if (Array.isArray(stored.unread) && stored.unread.includes(id)) unread.add(id);
    if (slot && stored.equipped?.[slot] === id) equipped[slot] = id;
  }

  function save() {
    try { storage?.setItem(key, JSON.stringify({ earned: [...earned], unread: [...unread], equipped })); }
    catch { /* В этой вкладке коллекция продолжает работать. */ }
  }

  function award(noItems = false) {
    const normal = ordinary.counts();
    const hard = cursed.counts();
    const goals = {
      hard: unlocked(), gold: normal.perfect || hard.perfect, keeper: wins() >= 5,
      silver: noItems, crimson: hard.wins, supreme: hard.perfect,
    };
    const fresh = gifts.filter(gift => goals[gift.id] && !earned.has(gift.id));
    for (const { id } of fresh) {
      earned.add(id);
      unread.add(id);
    }
    if (fresh.length) save();
    return fresh.map(gift => gift.name);
  }

  // Старые счётчики подтверждают победы, но не расход предметов в конкретном забеге.
  award();
  function observe(state) {
    const counted = state.wonBinder;
    ordinary.observe(state);
    cursed.observe(state);
    if (!counted && state.wonBinder) {
      results.set(state, award(!state.legacy && state.stats?.used?.length === 0));
    }
  }

  function markRead() {
    if (!unread.size) return;
    unread.clear();
    save();
  }

  function toggle(id) {
    const slot = gifts.find(gift => gift.id === id)?.slot;
    if (!slot || !earned.has(id)) return false;
    equipped[slot] = equipped[slot] === id ? '' : id;
    save();
    return true;
  }
  return {
    ordinary, cursed, unlocked, select, hard: () => hard, wins,
    gifts, earned, unread, equipped, observe, toggle, markRead, rewards: state => results.get(state) || [],
  };
};

NightEdit.createModeMenu = function createModeMenu(q, actions, profile) {
  const panel = q('.mode-panel');
  const open = q('.mode-open');
  const normal = q('.mode-normal');
  const hard = q('.mode-hard');
  const icon = open.querySelector('canvas').getContext('2d');
  const { box, line, oval } = NightEdit.createPixels(icon);

  open.addEventListener('click', () => {
    const state = actions.state();
    hard.disabled = !profile.unlocked();
    normal.setAttribute('aria-pressed', String(!state.hard));
    hard.setAttribute('aria-pressed', String(!!state.hard));
    q('.mode-tip').textContent = hard.disabled ? 'Для открытия Хардкора победи Переплётчика.'
      : state.phase === 'end' ? 'Выбери сложность, чтобы начать новое письмо.'
        : 'Сид и первые три листа сохранятся. После первого выстрела выбор закроется.';
    panel.showModal();
  });
  q('.mode-close').addEventListener('click', () => panel.close());
  for (const button of [normal, hard]) button.addEventListener('click', () => {
    panel.close();
    actions.mode(button === hard);
  });

  function refresh(state) {
    const active = !!state.hard;
    open.disabled = state.phase !== 'end' && (state.phase !== 'aim' || !!state.turn || !!state.rewound);
    open.classList.toggle('cursed', active);
    open.querySelector('span').textContent = active ? 'Хардкор' : 'Обычный';
    open.title = open.disabled ? 'Сложность можно выбрать перед первым выстрелом' : 'Выбрать сложность';
    icon.clearRect(0, 0, 16, 16);
    if (active) {
      oval(8, 7, 6, 5, '#ffb49a');
      box(5, 11, 7, 3, '#fc897c');
      for (const x of [4, 9]) box(x, 6, 3, 3, '#520e29');
      for (const x of [7, 9]) line(x, 12, x, 14, '#520e29');
    } else {
      oval(8, 8, 6, 6, '#ffd179');
      oval(10, 6, 5, 5, '#302439');
      line(11, 4, 11, 8, '#fff0bd');
      line(9, 6, 13, 6, '#fff0bd');
    }
  }
  return { open, refresh };
};
