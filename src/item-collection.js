'use strict';

NightEdit.createCollection = function createCollection(storage) {
  const { ids, catalog, tiers } = NightEdit.items;
  const key = 'night-edit.items.v1';
  const found = new Set();
  const used = new Set();

  function load() {
    try {
      const record = JSON.parse(storage?.getItem(key) ?? 'null');
      for (const id of ids) {
        if (Array.isArray(record?.used) && record.used.includes(id)) used.add(id);
        if (used.has(id) || (Array.isArray(record?.found) && record.found.includes(id))) found.add(id);
      }
    } catch { /* Журнал остаётся в памяти вкладки. */ }
  }

  load();
  function observe(inventory, spent) {
    load();
    const total = found.size + used.size;
    for (const id of ids) {
      if (spent === id) used.add(id);
      if (spent === id || inventory.includes(id)) found.add(id);
    }
    if (total === found.size + used.size) return;
    try {
      storage?.setItem(key, JSON.stringify({ found: [...found], used: [...used] }));
    } catch { /* В том числе при открытии с диска без доступа к хранилищу. */ }
  }

  function entry(id) {
    if (!found.has(id)) return { stage: 'unknown', name: '???', description: '???' };
    const { name, action, tier, detail, quote } = catalog[id];
    const complete = used.has(id);
    return {
      stage: complete ? 'studied' : 'seen', name, tier, rarity: tiers[tier].name,
      description: complete ? action + ' ' + detail : action,
      quote: complete ? quote : null,
    };
  }

  return { found, used, observe, entry };
};
