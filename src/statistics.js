'use strict';

NightEdit.createStatistics = function createStatistics(q, records, profile, powers) {
  const { el, sprite } = NightEdit.view;
  const exportPanel = q('.export-panel');
  const notice = q('.report-notice');
  const manual = q('.report-text');
  const options = [...q('.export-modes').children];
  const highlights = q('.highlights');
  let selected, current, page = 0, attempt = 0, timer;
  function reset() {
    clearTimeout(timer);
    attempt++;
    manual.hidden = true;
    notice.textContent = 'В полном отчёте есть предметы, усиления, реликвии, маршруты и фазы боя.';
  }
  function choose(i) {
    selected = [false, true, undefined][i];
    options.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    reset();
  }
  const report = brief => records.report(profile.ordinary.counts(), profile.cursed.counts(), { mode:selected, brief });
  async function copy(brief) {
    reset();
    const id = attempt;
    const valid = () => id === attempt && exportPanel.open;
    const text = report(brief);
    const ok = await NightEdit.copyText(text, exportPanel, valid);
    if (!valid()) return;
    if (ok) {
      notice.textContent = brief ? '✓ Сводка скопирована' : '✓ Полный отчёт скопирован';
      timer = setTimeout(reset, 2200);
    } else {
      notice.textContent = 'Браузер заблокировал копирование. Текст выделен, его можно сохранить в файл.';
      manual.value = text;
      manual.hidden = false;
      manual.focus();
      manual.select();
      manual.setSelectionRange(0, text.length);
    }
  }
  options.forEach((b, i) => b.onclick = () => choose(i));
  q('.export-open').onclick = () => { choose(+current); exportPanel.showModal(); };
  q('.close-export').onclick = () => exportPanel.close();
  exportPanel.addEventListener('close', reset);
  q('.copy-brief').onclick = () => copy(true);
  q('.copy-report').onclick = () => copy(false);
  q('.save-report').onclick = () => {
    const link = el('a');
    link.download = 'NightEdit-046-' + (selected === undefined ? 'all' : selected ? 'hard' : 'normal') + '.txt';
    link.href = URL.createObjectURL(new Blob(['\ufeff', report(false)], { type:'text/plain;charset=utf-8' }));
    exportPanel.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
  };
  return function show(hard) {
    current = hard;
    const s = records.read(hard);
    const line = el('div', 'statline');
    for (const [kind,value,label] of [['book',s.total,'Забегов'],['cup',s.wins,'Побед'],['stars',s.perfect,'Идеальных'],['time',s.fastestFour || '—','Рекорд, ходов']]) {
      const card = el('div');
      card.append(NightEdit.view.icon(kind,22),el('b','',value),el('small','',label));
      line.append(card);
    }
    const header = el('div','stattitle');
    const tabs = el('div','tabline lighttabs');
    const caption = el('small');
    const bars = el('div','barlist');
    const footer = el('div','summary');
    const d = s.edition;
    const avg = d.battles ? (d.turns/d.battles).toFixed(1).replace('.',',') : '—';
    for (const [label,value] of [['Клякс уничтожено',s.killed],['Средний бой, ходов · с v0.4.4',avg]]) {
      const part = el('span','',label);
      part.append(el('b','',value));
      footer.append(part);
    }
    function draw(i) {
      page = i;
      [...tabs.children].forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
      caption.textContent = ['Выбрано / предложено','Применений за всё время','Забегов с реликвией · с v0.4.5'][i];
      const names = [id=>powers.entry(id).name, id=>NightEdit.items.catalog[id].name, id=>NightEdit.relics.catalog[id].name][i];
      const group = [powers.ids,NightEdit.items.ids,NightEdit.relics.ids][i];
      const kind = ['power','item','relic'][i];
      const rows = group.map(id => {
        const n = i===0 ? s.picked[id] : i===1 ? s.used[id] : s.measures.relics[id].runs;
        const max = i===0 ? s.offered[id] : i===1 ? Math.max(...Object.values(s.used)) : s.measures.total;
        return {id,n,max,rate:max ? n/max : 0};
      }).sort((a,b)=>b.rate-a.rate || b.n-a.n);
      bars.replaceChildren();
      for (const {id,n,max,rate} of rows) {
        const row = el('div','statbar');
        const meter = el('span');
        const ink = el('i');
        ink.style.width = Math.min(rate,1)*100 + '%';
        meter.append(ink);
        const pic = sprite(kind,id,32);
        if (names(id)==='???') pic.classList.add('lost');
        row.append(pic,el('b','',names(id)),meter,el('strong','',i===0?n+' / '+max:n));
        if(i===0) row.append(el('small','',max?Math.round(rate*100)+'%':'—'));
        bars.append(row);
      }
    }
    ['Усиления','Предметы','Реликвии'].forEach((name,i)=>{
      const tab = el('button','',name);
      tab.onclick=()=>draw(i);
      tabs.append(tab);
    });
    header.append(tabs,caption);
    highlights.replaceChildren(line,header,bars,footer);
    draw(page);
  };
};
