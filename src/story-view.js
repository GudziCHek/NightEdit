'use strict';

NightEdit.createReader = function createReader(q, actions, badge) {
  const { sequence, chapters, mail } = NightEdit.content;
  const { chronicles, sound } = actions;
  const { unread, best } = chronicles;
  const confirm = q('.reread');
  const panel = q('.archive-panel');
  const back = q('.prev-leaf');
  const ahead = q('.next-leaf');
  const scene = q('.remember');
  let current = 0;
  let pending;

  function begin() {
    confirm.close();
    panel.close();
    actions.revisit(pending);
  }
  q('.reread-back').addEventListener('click', () => confirm.close());
  q('.reread-start').addEventListener('click', begin);
  scene.addEventListener('click', () => actions.memory.open());

  function replay(i) {
    pending = i;
    const state = actions.state();
    if (state.phase === 'aim' && (state.turn || state.rewound)) confirm.showModal();
    else begin();
  }

  function card(i, highlight) {
    const letter = mail[sequence[i]];
    const count = best[i];
    const row = document.createElement(count ? 'button' : 'div');
    row.className = 'story-card';
    const head = document.createElement('small');
    const words = document.createElement('strong');
    head.textContent = String(i + 1).padStart(2, '0') + '  ·  ';
    if (count) {
      row.type = 'button';
      row.classList.toggle('whole', count === 3);
      row.classList.toggle('fresh', unread.has(i) || highlight === i);
      head.textContent += count === 3 ? '✦ Восстановлено' : count + '/3  ·  Вернуть слова';
      words.textContent = (count < 3 ? '… ' : '') + letter[0].slice(3 - count).join(' ');
      row.title = letter[count];
      row.disabled = !['aim', 'end'].includes(actions.state().phase);
      row.addEventListener('click', () => replay(i));
    } else {
      const next = i === best.length;
      row.classList.add(next ? 'waiting' : 'sealed');
      head.textContent += next ? 'На очереди' : 'Запечатано';
      words.textContent = next && i ? letter[0][0] + ' …' : '—   ✧   —';
    }
    row.append(head, words);
    return row;
  }

  function draw(highlight) {
    const chapter = chapters[current];
    const progress = NightEdit.clamp(best.length - 4 * current, 0, 4);
    const complete = progress === 4;
    const locked = best.length < current * 4;
    q('.journal-tip').hidden = true;
    q('.journal-progress').textContent = 'Писем ' + best.length + '/12  ·  Целых ' + best.filter(h => h === 3).length + '/12';
    q('.leaf-number').textContent = 'Книга I   ✦   Глава ' + (current + 1) + ' из 3';
    back.disabled = current === 0;
    ahead.disabled = current === 2;
    q('.story-page h3').textContent = locked ? 'Под печатью' : chapter.title;
    q('.story-page p').textContent = complete ? chapter.text :
      locked ? 'Прочти предыдущую главу, чтобы снять печать.' : [
        'В углу стола лежит стопка библиотечных карточек. На первой проступает чей-то почерк. Очисти три листа и защити письмо от Переплётчика.',
        'Записка выпала из старой сказки. Я знаю этот загнутый уголок. Кажется, я даже помню, на каком слове мы остановились…',
        'Что-то красное запуталось в нитях переплёта. Я видел этот узор на детском рисунке. Нужно подойти поближе.',
      ][current];
    q('.chapter-prize').textContent = complete ? '✦ ' + chapter.reward : 'Писем в главе · ' + progress + ' / 4';
    const art = q('.plate');
    art.setAttribute('aria-label', complete ? ['Братья за столом', 'Книга с двумя именами', 'Хранитель в полосатом шарфе'][current] : 'Запечатанное письмо');
    NightEdit.storyArt.plate(art, current, complete, progress);
    q('.cards').replaceChildren(...Array.from({ length: 4 }, (_, n) => card(current * 4 + n, highlight)));
    scene.hidden = current !== 2 || !complete;
    q('.leaf-help').textContent = !best.length ? 'Спаси хотя бы одно слово. Каждые четыре письма откроют иллюстрацию и воспоминание.'
      : !['aim', 'end'].includes(actions.state().phase) ? 'Заверши текущий выбор, чтобы повторить письмо.'
        : 'Нажми на спасённое письмо для нового забега. В Хрониках останется лучший результат.';
    chronicles.markRead(current);
    badge();
  }

  function turn(delta) {
    if (!chapters[current + delta]) return;
    current += delta;
    sound('page');
    draw();
    panel.scrollTop = 0;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const page = delta > 0 ? q('.story-page') : q('.letter-page');
      page.animate?.([{ transform: 'perspective(700px) rotateY(' + delta * 58 + 'deg)', filter: 'brightness(.68)' },
        { transform: 'none', filter: 'none' }], { duration: 310, easing: 'ease-out' });
    }
  }

  back.addEventListener('click', () => turn(-1));
  ahead.addEventListener('click', () => turn(1));
  function show(index) {
    const target = index ?? [...unread].at(-1) ?? Math.min(best.length, 11);
    current = Math.floor(target / 4);
    draw(index);
    panel.scrollTop = 0;
  }
  return { show };
};

// И первый просмотр, и повтор используют один диалог. Награды здесь не выдаются.
NightEdit.createMemory = function createMemory(root, audio, equipped) {
  const q = s => root.querySelector(s);
  const panel = q('.memory');
  const next = q('.memory-next');
  const canvas = q('.memory canvas');
  const close = q('.memory-close');
  const beats = [
    ['Он тебя узнал', 'Из разорванного переплёта выступает взрослый кот. На нём потёртый шарфик с рисунка.', 'Подойти'],
    ['Братишка?..', 'За спиной хранителя со скрипом открывается дверь. Ты по старой привычке шагаешь вперёд.', 'Дальше'],
    ['«Я пойду первым. Я же старший»', 'Он мягко преграждает тебе путь лапой. Впервые за эти годы ты слышишь его настоящий голос.', 'Слушать'],
    ['«Теперь я старший»', 'Ты прижимаешься к его шарфу. Впервые за всю ночь за дверью слышно тиканье часов.', 'Закрыть книгу'],
  ];
  let step;
  let finish;
  let frame;

  function draw() {
    const [title, body, prompt] = beats[step];
    q('.memory-copy small').textContent = '✦   Книга первая    ·    ' + (step + 1) + ' / 4   ✦';
    q('#memory-title').textContent = title;
    q('.memory-copy p').textContent = body;
    next.textContent = prompt;
    close.hidden = step === beats.length - 1;
    if (step === 1) audio.schedule([{ id: 'creak', gain: .6 }], 'memory');
    if (step === 3) audio.schedule([{ id: 'tick' }], 'memory');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(frame);
    const start = performance.now();
    let last = -Infinity;
    function animate(now) {
      if (!panel.open) return;
      if (now - last >= 50) {
        const elapsed = (now - start) / 1000;
        NightEdit.storyArt.memory(canvas, step, reduced ? 1 : Math.min(1, elapsed / .95), reduced ? 0 : elapsed, equipped.cat);
        last = now;
      }
      if (!reduced) frame = requestAnimationFrame(animate);
    }
    animate(start);
  }

  function open(done) {
    if (panel.open) return;
    step = 0;
    finish = done;
    panel.showModal();
    draw();
    next.focus({ preventScroll: true });
  }
  next.addEventListener('click', () => {
    if (step === beats.length - 1) return panel.close();
    audio.ui('page');
    step++;
    draw();
  });
  close.addEventListener('click', () => panel.close());
  panel.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    audio.cancel('memory');
    finish?.();
    finish = null;
  });
  return { open };
};
