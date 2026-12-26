'use strict';

// Испытания получают собственное состояние. Они не обращаются к архиву и очереди писем.
NightEdit.trials = (() => {
  const list = [
    {id:'word', seed:783115662, room:'hall', name:'Последнее слово',
      note:'Спаси единственное слово. Четыре листа, обычная сложность. Без восстановления, предметов и реликвий.',
      rule:'Дойди до конца с одним словом', limit:0},
    {id:'nine', seed:358229018, room:'index', name:'Девять пометок',
      note:'Очисти Картотеку за три выстрела. Девять Чемпионов, Копирка и Золотое перо. Сохрани все три слова.',
      rule:'Копирка и Золотое перо · нужны 3 слова', limit:3},
    {id:'mirror', seed:410003, room:'vault', name:'Без права на отражение',
      note:'Луч гаснет у первой стены. Взорви Бомбы рядом со щитами. У тебя три залпа и Жирный шрифт.',
      rule:'Жирный шрифт · луч без отскоков', limit:3},
  ];
  const byId = id => list.find(t=>t.id===id);
  function start(id) {
    const spec=byId(id);
    if (!spec) return null;
    const s=NightEdit.game.start(0,0,spec.seed,id==='nine',true);
    s.trial=id;
    s.branches=0;
    s.path='';
    if (id==='word') s.hp=1;
    if (id==='nine') {
      s.branches=2;
      s.path='1';
      NightEdit.game.choosePower(s,NightEdit.perk.MIRROR);
      s.path='10';
      NightEdit.game.choosePower(s,NightEdit.perk.PIERCE);
    }
    if (id==='mirror') {
      const row=(x,y,kind='plain',extra={})=>({x,y,kind,style:1,guard:false,...extra});
      s.foes=[96,160,224].flatMap((x,i)=>{
        const y=[90,34,62][i];
        return [row(x,y,'bomb'),row(x,y-28<30?y+28:y-28,'plain',{guard:true}),
          row(x+(i===2?32:-32),y,'plain',{mark:'mirror'})];
      });
      s.perks=[NightEdit.perk.WIDE];
      s.angle=18;
    }
    return s;
  }
  function finish(s) {
    const spec=byId(s.trial);
    if (!spec.limit) return; // Полный забег завершается обычным правилом.
    const won=!s.foes.length && s.hp>0 && (s.trial!=='nine' || s.hp===3);
    if (won || s.turn>=spec.limit || !s.hp || (s.trial==='nine' && s.hp<3)) {
      s.phase='end';
      s.passed=won;
    }
  }
  return {list,byId,start,finish};
})();

// Чистый лист меняет только награды. Исходная тройка определяется тем же сидом.
NightEdit.blank = {
  offers(s,page=s.page) {
    const bag=NightEdit.inventory, ids=bag.powers(page,s.seed);
    if (!s.clean || s.trial || page!==1) return ids;
    const hidden=bag.hiddenPower(page,s.seed);
    if (s.path?.[0]==='1') return [...ids,hidden];
    return s.revised ? [ids[1],ids[2],hidden] : ids;
  },
  gift(s,room) {
    if (s.clean && room.id==='reading') return 'Один раз можно заменить первую карту усиления на скрытую.';
    if (s.clean && room.id==='vault') return 'Будут доступны все четыре усиления второй группы.';
    return room.gift;
  },
  revise(s) {
    if (!s.clean || s.page!==1 || s.phase!=='pick' || s.path!=='0' || s.revised || s.trial) return false;
    s.revised=true;
    return true;
  },
};
