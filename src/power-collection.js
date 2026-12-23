'use strict';

NightEdit.createPowerCollection = function createPowerCollection(storage) {
  const { powers } = NightEdit.content;
  const ids = powers.map((_, i) => i);
  const key = 'night-edit.powers.v1';
  const found = new Set();
  const mastered = new Set();
  const tips = [
    'На вертикали отражение совпадает с основным лучом. Попробуй слегка отклонить прицел.',
    'Широкий луч достаёт до целей в 18 пикселях от траектории вместо обычных 10. Замок книги выдержит прямой удар.',
    'Счётчик в прицеле показывает пробитые щиты. Серебряное перо добавит осколок от первого из них.',
    'Останавливает оба шага Стрелы. За ход до заморозки можно зажечь Свечу и выиграть два хода подряд.',
    'Боковые лучи задевают цели в радиусе 5 пикселей. Каждый отражается от стен независимо.',
    'Раз за залп основной луч взрывает воск в радиусе 32 пикселей. Воск задевает Бомбы, но не книгу. Горючие чернила не расширяют эту волну. На новом листе Печать восстановится.',
    'Волна проходит 66 пикселей вместо 44. Две Бомбы могут зажечь друг друга через одну пустую клетку. На следующем выстреле угли уничтожат кляксы в радиусе 44 пикселей. Книга парит над огнём.',
    'Ищи лёд под щитом при наведении. После первого блока прямой луч пробьёт промёрзший щит. У каждого замка лёд сработает один раз.',
  ];

  function load() {
    try {
      const data = JSON.parse(storage?.getItem(key) ?? 'null');
      for (const id of ids) {
        if (Array.isArray(data?.mastered) && data.mastered.includes(id)) mastered.add(id);
        if (mastered.has(id) || (Array.isArray(data?.found) && data.found.includes(id))) found.add(id);
      }
    } catch { /* Прогресс доступен в памяти. */ }
  }

  load();
  function observe(state) {
    load();
    const before = found.size + mastered.size;
    if (state.phase === 'loot' && state.reward.power !== null) found.add(state.reward.power);
    const won = state.phase === 'end' && state.page >= 2 && state.hp > 0 && !state.foes.length;
    for (const id of state.perks) {
      found.add(id);
      if (won) mastered.add(id);
    }
    if (before === found.size + mastered.size) return;
    try {
      storage?.setItem(key, JSON.stringify({ found: [...found], mastered: [...mastered] }));
    } catch { /* Запрет записи не мешает игре. */ }
  }

  function entry(id) {
    if (!found.has(id)) return { stage: 'unknown', name: '???', description: '???' };
    const [name, description] = powers[id];
    if (!mastered.has(id)) return { stage: 'seen', name, description };
    return { stage: 'studied', name, description: description + ' ' + tips[id] };
  }

  return { ids, found, mastered, entry, observe };
};
