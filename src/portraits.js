'use strict';

// Держим декодированные картинки рядом с игрой, в том числе когда на телефоне
// портрет скрыт до победы. Ни одна загрузка не блокирует первый выстрел.
NightEdit.portraits = (() => {
  const cache = new Map();
  const catFile = cat => cat ? 'portraits' : 'cat';

  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const image = new Image();
    const entry = { image, ready:false };
    cache.set(name, entry);
    entry.done = new Promise(resolve => {
      image.onerror = () => resolve(false);
      image.onload = async () => {
        try { await image.decode?.(); } catch { /* Изображение уже загружено. */ }
        entry.ready = !!image.naturalWidth;
        resolve(entry.ready);
      };
      image.src = 'art/' + name + '.webp?v=' + NightEdit.version;
    }).then(ok => {
      if (!ok) cache.delete(name);
      return ok;
    });
    return entry;
  }

  function show(root, cat) {
    if (root.dataset.cat === cat && !root.hasAttribute('data-art-error')) return;
    root.dataset.cat = cat;
    delete root.dataset.artError;
    const entry = load(catFile(cat));
    const frames = root.querySelectorAll('.catart,.resultart');
    for (const frame of frames) {
      frame.replaceChildren();
      if (entry.ready) continue;
      const fallback = document.createElement('canvas');
      fallback.width = 32;
      fallback.height = 26;
      fallback.setAttribute('aria-hidden', 'true');
      NightEdit.drawCat(fallback.getContext('2d'), 16, 13, cat);
      frame.append(fallback);
    }
    if (entry.ready) return;
    entry.done.then(ok => {
      if (root.dataset.cat !== cat) return;
      if (!ok) root.dataset.artError = '';
      else for (const frame of frames) frame.replaceChildren();
    });
  }

  function book(figure, stage, hard) {
    const entry = load('binder-phases');
    if (entry.ready) return;
    const fallback = document.createElement('canvas');
    fallback.width = 72;
    fallback.height = 50;
    fallback.setAttribute('aria-hidden', 'true');
    const hp = (hard ? [12,8,4] : [6,3])[stage - 1];
    NightEdit.binderPortrait(fallback, hp, false, hard);
    figure.append(fallback);
    entry.done.then(ok => { if (ok) fallback.remove(); });
  }

  function archive(profile) {
    load('library');
    if (profile.unlocked()) load('binder-phases');
    if (profile.earned.has('keeper') || profile.earned.has('supreme')) load('portraits');
  }

  return { show, book, archive, prepare: cat => load(catFile(cat)) };
})();
