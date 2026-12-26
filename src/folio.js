'use strict';

// След выстрела хранит рассчитанные сегменты и события. Новые правила не запускаем.
NightEdit.impressions = (() => {
  const count = v => Number.isSafeInteger(v) && v>0 ? v : 0;
  function ledger(old) {
    const data={};
    for (const id of [...NightEdit.bestiary.kinds,...Object.keys(NightEdit.enemies.marks)]) {
      const row=old?.[id];
      data[id]={seen:count(row?.seen),dead:count(row?.dead),lost:count(row?.lost)};
    }
    for (const id of ['record','clean','won','perfect']) data[id]=count(old?.[id]);
    return data;
  }
  function merge(total,s) {
    const turn=ledger(s.ink);
    for(const id of Object.keys(turn)) if(typeof turn[id]==='object'){
      for(const field of ['dead','lost','seen']) total[id][field]+=turn[id][field];
    }
    total.record=Math.max(total.record,turn.record);
    if(s.clean){
      total.clean++;
      if(s.hp>0)total.won++;
      if(s.hp===NightEdit.relics.limits(s).words)total.perfect++;
    }
  }
  function capture(s,aim,shot,look) {
    if(s.trial || s.practice || s.legacy || s.phase!=='flow') return;
    if(s.previous) {
      s.previous.ink=s.ink;
      s.previous.imprint=s.imprint;
    }
    const ink=ledger(s.ink), {row,line,marks}=NightEdit.enemies;
    // Несмываемая теряет знак после ранения. Запоминаем её клетку до конца листа.
    const same=s.ink?.page===s.page;
    const wounded=same && Array.isArray(s.ink.wounded)?s.ink.wounded:[];
    ink.wounded=[];
    ink.page=s.page;
    let killed=0, spare=shot.torn?0:shot.saved, left=s.hp-Number(!!shot.torn && !shot.saved);
    s.foes.forEach((f,i)=>{
      if(f.kind==='binder') return;
      const kind=NightEdit.bestiary.kindOf(f), y=f.y+shot.steps[i]*row;
      const dead=Number.isFinite(aim.hits[i]);
      const mark=f.mark || (wounded.includes(f.x+','+f.y)?'lasting':null);
      let lost=false;
      if(!shot.victory && !dead && y>=line){
        if(spare>0)spare--;
        else if(left>0){left--;lost=true;}
      }
      const noted=Object.hasOwn(marks,mark);
      if(mark==='lasting' && !dead && y<line) ink.wounded.push(f.x+','+y);
      if(noted && dead) killed++;
      for(const id of noted?[kind,mark]:[kind]){
        if(!same) ink[id].seen++;
        if(dead) ink[id].dead++;
        if(lost) ink[id].lost++;
      }
    });
    for(const {child} of shot.births) ink[NightEdit.bestiary.kindOf(child)].seen++;
    ink.record=Math.max(ink.record,killed);
    s.ink=ink;
    if(shot.killed<1 || shot.killed<s.stats.best || (s.imprint && shot.killed===s.stats.best))return;
    const {previous,imprint,ink:unused,...state}=s;
    s.imprint=JSON.stringify({format:1,version:NightEdit.version,state,aim,shot,look},
      (_,v)=>v===Infinity?'∞':v instanceof Set?[...v]:v);
  }
  function read(str) {
    if(typeof str!=='string' || str.length>150000) return null;
    try {
      const d=JSON.parse(str,(_,v)=>v==='∞'?Infinity:v);
      if(d.format!==1 || typeof d.version!=='string' || ![0,1,2,3].includes(d.state.page) ||
         !Array.isArray(d.state.perks) || !Array.isArray(d.aim.rays) || d.aim.rays.length>8 ||
         !d.aim.rays.every(r=>Array.isArray(r.legs) && r.legs.length<=8 && r.legs.every(l=>
           [l.x,l.y,l.vx,l.vy,l.len,l.d].every(Number.isFinite) && l.d>0 && l.d<500)) ||
         !d.state.foes.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.y)) ||
         d.state.foes.length>32 || !d.aim.rays.length || !(d.aim.length>0 && d.aim.length<3000) || !Number.isFinite(d.shot.lastEffect) || !count(d.shot.killed) ||
         ![d.aim.hits,d.aim.wounds,d.aim.blocked,d.shot.steps].every(a=>Array.isArray(a) && a.length===d.state.foes.length)
         || !Array.isArray(d.shot.births) || !Array.isArray(d.shot.shields)) return null;
      d.shot.boosted=new Set(d.shot.boosted);
      return d;
    } catch {return null;}
  }
  function events({aim,shot}) {
    const stops=[0,...aim.hits,...aim.blocked,...aim.wounds,aim.cutAt,
      ...shot.births.map(b=>b.at),...aim.rays.flatMap(r=>r.legs.map(l=>l.len)),
      aim.wax?.at,aim.unlockAt,aim.length,shot.lastEffect];
    return [...new Set(stops.filter(Number.isFinite))].sort((a,b)=>a-b);
  }
  function label({state,aim,shot},t,stops=events({aim,shot})){
    const hits=aim.hits.filter((at,i)=>state.foes[i].kind!=='binder' && at<=t).length;
    const at=stops.filter(n=>n<=t).at(-1);
    const words=[];
    const bombs=state.foes.filter((f,i)=>f.kind==='bomb' && aim.hits[i]===at).length;
    if(at===aim.cutAt)words.push('Нить перерезана');
    if(at===aim.unlockAt)words.push('Замок разбит');
    if(bombs)words.push(bombs>1?'Взрывы ×'+bombs:'Взрыв');
    if(shot.births.some(b=>b.at===at))words.push('Капли');
    if(aim.blocked.includes(at))words.push('Удар в щит');
    if(aim.wounds.includes(at))words.push('Ранение');
    if(at===aim.wax?.at)words.push('Восковая волна');
    if(!words.length && aim.rays.some(r=>r.legs.slice(1).some(l=>l.len===at)))words.push('Рикошет');
    return [...words,'Снято с листа · '+hits].join(' · ');
  }
  return {ledger,merge,capture,read,events,count,label};
})();

NightEdit.createFolio = function createFolio(storage) {
  const key='night-edit.folio.v1', {count,read}=NightEdit.impressions;
  let local=false, data;
  function load() {
    if(local) return data;
    let old;
    try {old=JSON.parse(storage.getItem(key));} catch {local=true;}
    const earned=Object.keys(NightEdit.insignia.designs).filter(id=>Array.isArray(old?.earned) && old.earned.includes(id));
    const trials={};
    for(const {id} of NightEdit.trials.list) {
      const t=old?.trials?.[id];
      trials[id]={attempts:count(t?.attempts),wins:count(t?.wins),best:count(t?.best)};
    }
    data={earned,trials,active:earned.includes(old?.active)?old.active:'',
      prints:Array.isArray(old?.prints)?old.prints.slice(0,5).filter(read):[]};
    return data;
  }
  load();
  function save() {
    try {storage.setItem(key,JSON.stringify(data));local=false;} catch {local=true;}
  }
  function award(ids) {
    const fresh=ids.filter(id=>!data.earned.includes(id));
    data.earned.push(...fresh);
    save();
    return fresh;
  }
  function finish(s) {
    if(s.phase!=='end' || s.practice || s.legacy || s.issued) return [];
    load();
    if(s.trial){
      const t=data.trials[s.trial];
      if(!(s.passed ?? s.hp>0))return [];
      t.wins++;
      if(!t.best || s.turn<t.best)t.best=s.turn;
      return s.issued=award([s.trial]);
    }
    if(!s.clean || !s.hp || s.page!==3) return [];
    return s.issued=award(s.hard && s.hp===NightEdit.relics.limits(s).words?['blank','perfect']:['blank']);
  }
  return {
    load,finish,temporary:()=>local,
    attempt(id){ load().trials[id].attempts++; save(); },
    select(id){ if(id && !load().earned.includes(id))return; data.active=id;save(); },
    toggle(raw){
      const a=load().prints;
      if(a.includes(raw))a.splice(a.indexOf(raw),1);
      else if(a.length<5 && read(raw))a.push(raw);
      else return false;
      save();return true;
    },
  };
};
