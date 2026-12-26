'use strict';

NightEdit.insignia = (() => {
  const designs = {
    word:['Одинокая свеча','Последнее слово','Пока в окне горит огонёк, кто-то ждёт.','#c64b39'],
    nine:['Повелитель пометок','Девять пометок','Девять отметин на одной медной пластинке.','#a04481'],
    mirror:['Разбитое зеркало','Без права на отражение','Один луч нашёл дорогу сквозь осколки.','#287b94'],
    blank:['Белое перо','Победи в «Чистом листе»','Рабочий стол был пуст. Перо ещё хранило тепло.','#477282'],
    perfect:['Без единой помарки','Идеальная победа · Чистый лист на Хардкоре','На целой странице ни единого пятна.','#923552'],
  };
  function draw(canvas,id,hidden=false) {
    canvas.width=canvas.height=48;
    const g=canvas.getContext('2d');
    const {box,oval,line,dot,glint}=NightEdit.createPixels(g);
    const {ink,brass,butter,light,ice}=NightEdit.palette;
    const c=hidden?'#635572':designs[id]?.[3] || '#453957';
    const gold=hidden?'#9a85a0':butter;
    for(const d of [-1,1]) {
      for(let j=0;j<12;j++){
        const x=24+d*(8+Math.round(j/3));
        box(x-4,33+j,9,1,ink);box(x-3,33+j,7,1,c);
        dot(x+d*2,33+j,gold);
        if(j>=9)box(x-(j-9),33+j,1+2*(j-9),1,ink);
      }
    }
    for(const [r,color] of [[21,ink],[20,brass],[19,gold],[18,c],[15,ink],[14,gold],[13,'#281733']])oval(24,21,r,r,color);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;glint(24+Math.sin(a)*17,21+Math.cos(a)*17,i%3?0:1,gold);
    }
    if(hidden || id==='lock'){
      oval(24,18,6,7,gold);oval(24,18,4,5,ink);
      box(16,18,17,12,brass);box(17,19,15,9,gold);oval(24,22,2,2,ink);box(23,23,3,4,ink);
    }else if(id==='word'){
      oval(24,30,9,2,brass);box(21,19,7,11,brass);box(21,19,5,10,light);
      oval(24,15,4,4,'#ff6428');oval(24,15,2,3,butter);line(24,16,25,11,light);
      for(const x of [16,32])glint(x,20,1,light);
    }else if(id==='nine'){
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const x=24+i*7,y=21+j*7;
        oval(x,y,3,3,c);glint(x,y,i||j?1:2,i||j?gold:light);
      }
    }else if(id==='mirror'){
      oval(24,20,9,10,brass);oval(24,20,8,9,ice);oval(24,20,6,8,'#5086ae');
      for(let j=0;j<3;j++)line(18,20+j,24,14+j,light);
      for(const [a,b,x,y] of [[27,10,22,20],[22,20,27,22],[27,22,22,31],[22,20,15,24]])line(a,b,x,y,ink);
      glint(30,25,2,light);
    }else{
      for(let i=3;i<15;i++){
        const w=Math.round(4*Math.sin((i-3)/12*Math.PI));
        for(let j=-w;j<=w;j++)if(!((i===8||i===11)&&j>1))box(16+i+j,30-i+j,2,1,j>0?ice:light);
      }
      line(15,31,31,15,brass);glint(18,14,2,gold);
      if(id==='perfect'){glint(30,26,3,light);glint(24,11,1,butter);}
    }
    return canvas;
  }
  function badge(id,size=54,hidden=false) {
    const canvas=draw(document.createElement('canvas'),id,hidden);
    canvas.className='emblem';canvas.style.width=size+'px';
    canvas.setAttribute('aria-hidden','true');return canvas;
  }
  return {designs,draw,badge};
})();
