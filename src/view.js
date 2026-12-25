'use strict';

NightEdit.view = (() => {
  const paths={
    home:'M2 11 12 3 22 11 M5 9v12h5v-6h4v6h5V9',
    dice:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10M12 7h.1M6 12h.1M9 16h.1M18 13h.1M16 17h.1',
    drawer:'M2 3h20v18H2zM2 12h20M10 7h4M10 16h4',
    info:'M2 12a10 10 0 1 1 20 0 10 10 0 0 1-20 0M10 11h2v6m-2 0h4m-2-10v.4',
    book:'M12 6C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2Zm0 0v15',
    books:'M3 4h4v16H3z M9 4h4v16H9z M15 6l4-1 3 14-4 1z M4 8h2m4 8h2',
    seal:'M7 16 6 22l6-3 6 3-1-6 M5 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0ZM12 6v8M8 10h8',
    gem:'M2 9l5-6h10l5 6-10 12zM3 9h18M8 9l4 12 4-12-4-6z',
    page:'M4 3h12l4 4v14H4zM15 3v5h5M8 12h8m-8 4h6',
    bars:'M4 13h3v7H4zM11 5h3v15h-3zM18 9h3v11h-3z',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    stars:'M11 2q0 9 9 10-9 0-9 10Q10 13 2 12q8-1 9-10ZM19 2v5m-2.5-2.5h5M4 17v4m-2-2h4',
    gear:'M10 2h4l.6 2.8 2.6 1.4 2.6-.9 2 3.4-2.1 2v2.9l2.1 1.8-2 3.5-2.6-1.1-2.6 1.5L14 22h-4l-.6-2.7-2.5-1.5-2.7 1-2-3.4 2-1.8v-2.9l-2-2 2-3.4 2.6.9 2.6-1.4z M8.7 12a3.3 3.3 0 1 1 6.6 0 3.3 3.3 0 1 1-6.6 0Z',
    cross:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0ZM12 1v6m0 10v6M1 12h6m10 0h6M12 11v2',
    close:'M5 5l14 14M19 5 5 19',back:'M20 12H4M11 5l-7 7 7 7',right:'M4 12h16M13 5l7 7-7 7',next:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',plus:'M4 12h16M12 4v16',minus:'M4 12h16',tick:'M4 12l5 5L20 6',
    moon:'M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12Zm-3-13v8m-4-4h8',
    mail:'M2 5h20v14H2zM3 6l9 7 9-7M3 18l6-6m12 6-6-6',
    shield:'M12 2l8 3v7q0 5-8 10-8-5-8-10V5zM12 6v12',
    lock:'M6 10h12v10H6ZM8 10V7a4 4 0 1 1 8 0v3M12 14v2',open:'M6 10h12v10H6ZM8 10V7a4 4 0 1 1 8 0M12 14v2',
    copy:'M8 8h12v13H8zM15 5V3H4v13h1',again:'M3 4v6h6M4 9a9 9 0 1 1 0 7',
    time:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0ZM12 6v6l4 2',full:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
    drop:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13Z',
    cup:'M7 3h10v6a5 6 0 1 1-10 0ZM7 5H3v2q0 5 4 5m10-7h4v2q0 5-4 5M12 16v4m-5 1h10',
    desktop:'M2 4h20v13H2ZM12 17v4m-5 0h10',mobile:'M6 2h12v20H6zM11 19h2',wide:'M2 6h20v12H2zM19 11v2',
    play:'M7 4v16l13-8z',history:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0ZM12 6v6l4 2',
    crown:'M3 7l5 4 4-7 4 7 5-4-2 11H5zM6 21h12',
    diamond:'M12 2l7 10-7 10-7-10z',feather:'M3 21 17 7M7 17l-1-5L16 2h6v6l-5 5h-4l2 2-3 3z'
  };
  const svg=(id,sz=20)=>`<svg width="${sz}" height="${sz}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]||paths.stars}"/></svg>`;

  const el = (tag, cls = '', text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (tag === 'button') node.type = 'button';
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function icon(id, size = 20) {
    const holder = el('i');
    holder.innerHTML = svg(id, size);
    return holder.firstChild;
  }
  function sprite(kind, id, size = 32) {
    const node = el('canvas', 'sprite ' + kind);
    node.setAttribute('aria-hidden', 'true');
    node.style.setProperty('--sz', size + 'px');
    node.height = node.width = { power:24, item:26, ability:28, relic:32, seal:10, foe:26 }[kind];
    if (kind === 'power') NightEdit.icons.reward(node, id);
    if (kind === 'item') NightEdit.drawItem(node, id);
    if (kind === 'ability') NightEdit.drawAbility(node, id);
    if (kind === 'relic') NightEdit.drawRelic(node, id);
    if (kind === 'seal') NightEdit.icons.seals(node, 3, id);
    if (kind === 'foe') NightEdit.createSprites(node.getContext('2d'))[id](13,13);
    return node;
  }
  function corners(node) {
    const trim = el('i','corners');
    trim.setAttribute('aria-hidden','true');
    for(let i=0;i<4;i++) trim.append(el('b'));
    node.prepend(trim);
  }
  function info(picture, title, description, quote = '') {
    const panel = document.querySelector('.quick-info');
    panel.querySelector('.feature').replaceChildren(picture.cloneNode(true));
    if(picture.tagName === 'CANVAS') panel.querySelector('canvas').getContext('2d').drawImage(picture,0,0);
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').replaceChildren(description);
    panel.querySelector('em').textContent = quote;
    panel.showModal();
    panel.scrollTop = 0;
  }
  function markGlyph(id) {
    const glyph=el('canvas');
    glyph.width=glyph.height=9;
    NightEdit.drawMark(glyph.getContext('2d'),5,5,id);
    return glyph;
  }
  function markDetails({mark,quick}) {
    const [name, detail, color]=NightEdit.enemies.marks[mark];
    const row=el('span','mark-description');
    const title=el('strong','withpic');
    title.style.color=color;
    title.append(markGlyph(mark),name);
    row.append(title,detail+(mark==='rush' && quick ? ' Сейчас быстрый ход.' : ''));
    return row;
  }
  function mount(root) {
    const q = selector => root.querySelector(selector);
    for(const n of root.querySelectorAll('[data-icon]')) n.prepend(icon(n.dataset.icon));
    const sky = q('.sky');
    for(let i=0;i<130;i++){
      const star=el('i','',i%9?'':'✦');
      star.style.cssText = `left:${(i*283%997)/10}%;top:${(i*i*113+83)%991/10}%;opacity:${.15+(i%7)*.07}`;
      sky.append(star);
    }
    const mount=root.parentElement, book=q('.book');
    const guide=q('.pack-info');
    const tail=q('.gametail');
    const holder=q('.holder');
    function resize(){
      const w=mount.clientWidth, h=mount.clientHeight;
      if(!w||!h) return;
      const clamp=NightEdit.clamp;
      const mode=w/h<.94?'p':(h<=554 || w/h>1.92&&h<700)?'l':'d';
      let pw,ph;
      if(mode==='p'){
        pw=clamp(w,360,440);
        ph=clamp(h/w*pw,665,958);
      }else if(mode==='l'){
        ph=clamp(h,348,444);
        pw=clamp(w/h*ph,700,1030);
      }else{
        ph=900;
        pw=clamp(w/h*ph,1350,1560);
      }
      root.className=mode+(ph<748&&mode==='p'?' short':'')+(ph<379&&mode==='l'?' narrow':'');
      // На телефоне подсказка предмета занимает свободную строку в сетке.
      if (mode === 'd' && guide.parentElement !== tail) tail.insertBefore(guide, q('.help-open'));
      if (mode !== 'd' && guide.parentElement !== holder) holder.prepend(guide);
      root.style.setProperty('--vw',pw+'px');
      root.style.setProperty('--vh',ph+'px');
      q('.workshop').style.transform=book.style.transform='translate(-50%, -50%) scale('+Math.min(w/pw,h/ph)+')';
    }
    resize();
    if(window.ResizeObserver) new ResizeObserver(resize).observe(mount);
    else window.addEventListener('resize',resize);
    const menu=q('.run-menu');
    q('.menu-open').onclick=()=>{
      q('.mode-message').textContent=q('.mode-open').disabled?'Сложность можно сменить перед первым выстрелом или в конце забега.':'';
      menu.showModal();
    };
    q('.close-menu').onclick=()=>menu.close();
    q('.quick-info .dismiss').onclick=()=>q('.quick-info').close();
    for(const key of ['.mode-open','.seed-open']) q(key).addEventListener('click',()=>menu.close());
    q('.help-menu').onclick=q('.help-open').onclick=()=>{
      menu.close();
      info(icon('cross',52),'Управление','Веди луч по полю или ползунком. Чтобы прицелиться точнее, потяни ползунок вверх и двигай в сторону. Кнопки «−» и «+» меняют угол на 0,5°. Их можно удерживать. Для выстрела нажми «Выстрел». На клавиатуре используй стрелки и Enter с фокусом на ползунке. Выбирай предметы кнопками 1 и 2. Для отмены нажми Esc или выбери предмет повторно.','Поверни телефон горизонтально, чтобы освободить больше места для поля.');
    };
    corners(q('.bookframe'));
    corners(q('.chapterpic>div'));
    NightEdit.icons.stamp(q('.railmark canvas'));

    // Нельзя открыть книгу до расчёта масштаба, даже если скрипты уже загружены.
    const frame = mount.getBoundingClientRect();
    const field = book.getBoundingClientRect();
    return !!book.style.transform && field.width > 0 && field.height > 0 &&
      field.width <= frame.width + 1 && field.height <= frame.height + 1 &&
      Math.abs(field.left + field.right - frame.left - frame.right) < 2 &&
      Math.abs(field.top + field.bottom - frame.top - frame.bottom) < 2;
  }
  return {el,icon,sprite,corners,info,mount,markGlyph,markDetails};
})();
