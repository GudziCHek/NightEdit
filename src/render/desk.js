'use strict';

// Одна сцена для заставки, пролога и уроков. Внутренние координаты 218 × 174.
// Неподвижные полки и окно рисуем один раз.
NightEdit.desk = (() => {
  const { ink, butter, brass, light } = NightEdit.palette;
  const { round, sin, cos, abs } = Math;
  const cherry = '#d63149', plum = '#32162e', gold = '#ffb859';
  const skins = {
    kitten: ['#aa6159','#71394c','#ffe6bc','#db8861',cherry,'#7b1832'],
    keeper: ['#8889ce','#484175','#ede8ff','#b4c3f6','#8c4497','#492352'],
    supreme: ['#74344b','#411632','#ffdaab','#bb5763','#b4203c','#601530'],
    ginger: ['#ed8438','#953526','#ffe5ae','#ffbe58','#22616b','#123443'],
  };

  function plate(w, h) {
    const node = document.createElement('canvas');
    node.width = w;
    node.height = h;
    return node;
  }

  function library(g) {
    const { box, line, dot, oval, glint, glow } = NightEdit.createPixels(g);
    box(0,0,218,174,'#170c25');
    // Книжные шкафы, уходящие в тень, и свод окна.
    for (const x of [0,32,158,190]) {
      NightEdit.storyArt.shelves(g,x,-3,31,10,'reading');
      for (let j = 0; j < 10; j++) {
        const y = 9 + j*13;
        box(x,y,31,3,'#28102a');
        line(x,y,x+30,y,'#995039');
      }
    }
    box(0,0,218,131,'#1b0828a9');
    for (const x of [0,31,60,155,187,216]) {
      box(x-1,0,5,129,'#1c0c2b');
      line(x,0,x,128,'#512341');
      box(x-2,33,8,2,'#733046');
    }
    for (let x = -47; x <= 47; x++) {
      const top = 1 + round(41*(1-Math.sqrt(1-(x/48)**2)));
      box(110+x,top,1,118,'#542048');
      box(110+x,top+2,1,118,'#180b27');
      if (abs(x) > 42) continue;
      const y = top + 8;
      box(110+x,y,1,108,'#361359');
      box(110+x,Math.max(33,y),1,86,'#4c1f76');
      box(110+x,54,1,66,'#602782');
    }
    for (let j = 0; j < 37; j++) {
      dot(70+j*39%80, 27+j*j*7%40, j%4 ? '#b367cf' : butter);
    }
    glow(114,25,24,'#fc7dac44');
    oval(114,25,9,9,butter);
    oval(110,22,8,9,'#3c165e');
    glint(124,17,1,light);
    for (let x=68; x<152; x+=6) {
      const y = 59 + (x*7%16);
      box(x,y,6,54,'#2d1149');
      box(x+1,y-2,2,4,'#2d1149');
    }
    for (const [x,y,w] of [[74,54,8],[82,61,7],[92,47,9],[106,63,5],[120,56,7],[136,49,10],[148,59,6]]) {
      box(x-w/2,y,w,70,'#1b0c34');
      for (let k=0;k<14;k++) line(x,y-k,x+round((13-k)/4),y-k,'#1b0c34');
      line(x,y-16,x-3,y,'#1b0c34');
      box(x-2,y+4,1,3,gold);
      box(x+1,y+10,1,2,'#be5d88');
    }
    for (const x of [67,87,132,151]) {
      const y = abs(x-110)>30 ? 34 : 18;
      box(x,y,3,111,'#180b2d');
      line(x+1,y,x+(x<110?13:-11),y-13,'#180b2d');
      line(x+2,y,x+(x<110?14:-10),y-13,'#180b2d');
    }
    for (const y of [41,76]) box(67,y,87,2,'#1c0c34');
    for (const x of [46,173]) {
      for (let n=0;n<6;n++) box(x-6+n,0,13-2*n,36+n,'#682039');
      line(x-6,0,x-6,36,brass);
      line(x+6,0,x+6,36,brass);
      line(x-6,36,x,42,brass);
      line(x,42,x+6,36,brass);
      glint(x,26,3,gold);
      for (const d of [-1,1]) {
        line(x+d,25,x+d,27,gold);
        dot(x+d*2,26,butter);
      }
      dot(x,26,light);
    }
    for (const x of [26,194]) {
      line(x,0,x,29,'#7a3a37');
      for (let y=1;y<28;y+=4) box(x-1,y,3,2,'#985339');
      box(x-5,30,11,14,ink);
      oval(x,31,5,3,'#8e3f2a');
      box(x-4,33,9,9,'#e37b33');
      box(x-3,34,7,7,butter);
      box(x,33,1,9,'#9b3b29');
      box(x-3,43,7,1,gold);
      glow(x,37,21,'#ff791f55');
    }
    box(0,81,218,49,'#1c0a293e');
  }

  function chair(g,x,scarf,t) {
    const { box, line, oval } = NightEdit.createPixels(g);
    oval(x,90,16,6,'#511e29');
    oval(x,89,16,5,'#893832');
    oval(x,91,16,5,'#582029');
    for (const d of [-15,-5,4,14]) {
      box(x+d-1,91,5,32,ink);
      box(x+d,90,3,31,'#632332');
      box(x+d,90,1,30,'#a04c36');
      if (abs(d)>10) {
        oval(x+d+1,88,2,2,brass);
        box(x+d,86,2,2,butter);
      }
    }
    box(x-14,114,29,3,'#773132');
    if (!scarf) return;
    for (let i=0;i<16;i++) {
      const y=85+round(sin(i/5)*3);
      box(x-8+i,y,1,7,'#781635');
      box(x-8+i,y-1,1,5,cherry);
      if (i<12) box(x-8+i,y,1,1,'#ff7850');
    }
    for (const d of [-7,3]) {
      const end = d<0 ? 105 : 111;
      for (let y=91;y<=end+3;y++) {
        const left=x+d+round(sin(t*1.6)*Math.max(0,y-96)/13);
        const w = d>0 && y>end-2 ? 4 : 6;
        if (y>end) { for(let k=0;k<w;k+=2) box(left+k,y,1,1,cherry); continue; }
        box(left,y,w,1,'#891732');
        box(left,y,w-1,1,y===end-3||y===end-5 ? gold : '#c6273d');
      }
    }
  }

  function candle(g,x,y,h,t,on) {
    const { box, oval, glow, line } = NightEdit.createPixels(g);
    oval(x,y+3,12,2,'#371326');
    oval(x,y+1,10,3,'#904024');
    oval(x,y,10,2,brass);
    line(x-7,y+1,x+6,y+1,butter);
    oval(x-10,y-4,4,4,brass);
    oval(x-10,y-4,3,3,plum);
    box(x-3,y-h,7,h,'#dc8143');
    box(x-3,y-h,5,h,'#ffce80');
    box(x-2,y-h,2,h-2,light);
    box(x-4,y-h,9,2,light);
    box(x+2,y-h,1,4,light);
    const top = y-h;
    line(x,top-3,x,top,plum);
    if(!on) return;
    const k=round(sin(4*t)+.4*sin(11*t));
    glow(x,top-3,33+k*2,'#ff70115e');
    oval(x,top-6,3,5,'#f28a36');
    line(x,top-6,x+k,top-12,gold);
    oval(x+k,top-8,2,3,gold);
    oval(x,top-5,2,3,light);
    glow(x,top-6,12+k,'#ffbe4448');
  }

  // Сетка мордочки общая для всех кадров. Поворот во сне тоже по целым точкам.
  function face(g, x, y, id, asleep, t) {
    const [fur,shade,cream,amber] = skins[id];
    const { box, oval, line, dot } = NightEdit.createPixels(g);
    const young = id==='kitten';
    const ear = t%7 > 6.7 ? 1 : 0;
    for (const d of [-1,1]) {
      const ex = x+10*d, ey=y-9+(d===-1?ear:0);
      for (let j=0;j<10;j++) {
        const w = 2+Math.floor(j*.65);
        const a = d<0 ? ex : ex-w+1;
        box(a-1,ey-4+j,w+2,2,ink);
        box(a,ey-4+j,w,2,shade);
        if (j>=3) box(a+1,ey-4+j,w-1,1,'#ef9381');
      }
    }
    oval(x,y,13,10,ink);
    oval(x,y,12,9,shade);
    oval(x,y-1,12,8,fur);
    box(x-10,y-7,21,5,fur);
    line(x-7,y-8,x+6,y-8,amber);
    for (const d of [-1,0,1]) {
      const n = d ? 4 : 5;
      for (let j=0;j<n;j++) box(x-1+d*(j<2?5:4),y-8+j,j===n-1?1:2,1,shade);
    }
    oval(x,y+5,9,4,cream);
    for (const d of [-1,1]) {
      oval(x+d*6,y+2,4,4,cream);
      box(x+d*6-1,y+3,3,3,cream);
      line(x+d*9,y+3,x+d*14,y+2,cream);
      line(x+d*9,y+4,x+d*14,y+5,cream);
      if (asleep || t%5>4.8) {
        line(x+d*4,y+1,x+d*7,y+1,ink);
        dot(x+d*8,y,ink);
      } else {
        box(x+d*6-1,y,2,3,ink);
        if(young) dot(x+d*6,y+1,'#55dace');
      }
    }
    box(x-1,y+3,3,1,plum);
    box(x,y+4,1,2,plum);
    if(!young) for (const d of [-1,1]) {
      line(x,y+5,x+d,y+6,plum);
      box(x+d*2,y+5,1,2,plum);
    }
    if(id==='keeper') {
      for (const d of [-1,1]) {
        const a=x+d*6;
        for (const i of [-4,4]) {
          line(a-3,y+1+i,a+3,y+1+i,'#6adde0');
          line(a+i,y-2,a+i,y+4,'#40a6c2');
        }
      }
      box(x-1,y+1,3,1,'#6adde0');
    } else if(id==='supreme') {
      box(x-6,y-12,13,5,brass);
      for (const d of [-5,0,5]) {
        line(x+d,y-11,x+d,y-15,butter);
        oval(x+d,y-15,1,1,gold);
      }
      box(x-6,y-10,13,2,butter);
      box(x-1,y-12,3,3,cherry);
    }
  }

  function volume(g,p) {
    const { box, line, dot } = NightEdit.createPixels(g);
    for (const s of [1,-1]) {
      for (let j=0;j<39;j++) {
        const x=110+j*s, y=121+round(j*j/350);
        const bottom=140-round(3*sin(j/12));
        box(x,y,1,bottom-y+6,ink);
        box(x,y,1,bottom-y+4,'#a13430');
        box(x,y,1,bottom-y+2,'#cc7643');
        box(x,y,1,bottom-y,j<2?'#e49545':j<5?'#ffcd79':'#ffe6a1');
        dot(x,y,light);
        dot(x,bottom-1,light);
        dot(x,bottom+1,butter);
      }
      for (let j=0;j<4;j++) {
        const x=110+s*(33-j);
        line(x,128+j,x-s*4,128+j,brass);
        line(x,128+j,x,131+j,brass);
      }
      for(let j=0;j<3;j++) {
        const end=18+j*4;
        for(let k=6;k<end;k++) if ((k+j*3)%7!==0) dot(110+s*k,130+j*2-round(sin(k/12)),'#d79854');
      }
      for(let k=0;k<4;k++) {
        const x=110+s*(26+k);
        dot(x,132-k,'#d88d47');
        dot(x,132+k,'#d88d47');
      }
    }
    box(109,139,5,14,'#821634');
    box(110,139,3,12,cherry);
    if(p) {
      const w=round(34*cos(p*Math.PI));
      for(let i=0;i<=abs(w);i++){
        const d=1-i/abs(w||1);
        box(110+i*Math.sign(w),round(104+17*d+16*abs(w)/34),1,19,light);
      }
    }
  }

  function desk(g,t,frame,skin,complete) {
    const { box, dot, oval, line, glow, glint } = NightEdit.createPixels(g);
    const { child, step=0, rising=0, turn=0, night=false, pen=false } = frame;
    const lift = round(sin(t*2)*.7);
    const asleep = !child && !step && rising<.6;
    const lower = asleep ? 9-round(rising*10) : 0;
    const id=child?'kitten':skin || 'ginger';
    const [fur,shade,cream,amber,cloth,fold] = skins[id];
    const book = child && step>=4;
    const pull = frame.pull ?? (step>=3 ? 2 : 0);
    chair(g,child ? 176-6*pull : 164,!child && complete,t);
    if (!child) {
      oval(130,113+lift,18,16,ink);
      oval(130,112+lift,17,15,fold);
      oval(129,109+lift,15,12,cloth);
      for(let j=0;j<22;j++){
        const a=-1.5+j*.17;
        const x=134+round(10*cos(a)), y=114+round(10*sin(a))+lift;
        oval(x,y,6,6,j%7<3?shade:fur);
      }
    }
    // Резьба стола.
    box(0,122,218,52,'#401627');
    for(let i=0;i<16;i++) box(0,123+i,218,1,i%4?'#853734':'#763136');
    box(0,139,218,3,'#b25532');
    box(0,142,218,2,'#240f22');
    box(0,146,218,1,'#793136');
    for(let x=8;x<218;x+=26){
      box(x,148,23,26,'#281026');
      oval(x+11,160,9,11,'#48142b');
      glint(x+11,160,3,'#90432e');
      box(x+10,159,3,3,'#90432e');
      dot(x+11,160,brass);
    }
    glow(58,126,37,'#ff8b193a');
    candle(g,child?65:55,131,20,t,true);
    if (child) candle(g,148,130,9,t,step>=1);
    // Пузырёк, перо и карточка.
    oval(181,131,12,3,'#2c1631');
    box(172,119,18,12,ink);
    box(173,120,16,10,'#753769');
    box(174,121,14,8,'#2d1447');
    box(177,116,8,4,ink);
    box(176,117,10,1,gold);
    glint(181,125,2,butter);
    if (!pen) {
      for (let j=1;j<=23;j++) {
        const w = round(sin(j*.13)*5);
        box(181+j-w,114-j,w*2+1,1,j%5===1?'#e29561':'#ffd593');
      }
      line(181,117,205,90,light);
    }
    const card = child ? 109 : step>=2 ? 160 : 199;
    box(card-10,132,21,8,'#482034');
    box(card-10,131,21,8,'#ffdf95');
    if (child || step>=2) {
      for (const x of [-7,-2,3]) box(card+x,134,3,2,'#ab6544');
      if (step>=3) dot(card+7,135,ink);
    } else {
      oval(card,135,2,2,ink);
      dot(card+1,134,t%5<.4?light:'#ad69b4');
    }
    const cx=book?116:child?105:101, cy=child?101:91+lower;
    oval(cx+5,117+lift,21,10,fold);
    oval(cx+5,116+lift,17,9,cloth);
    if (child) {
      for(let i=0;i<28;i++){
        const y=117+round(7*sin(i/17));
        box(cx-i,y,2,7,'#861d36');
        box(cx-i,y,1,5,i===21 || i===24?butter:cherry);
      }
      for(let i=0;i<3;i++) line(cx-27,125+i*2,cx-32,125+i*2,cherry);
    } else {
      glint(123,115,3,gold);
      volume(g,turn);
    }
    // Собираем голову на отдельной сетке, иначе после поворота между точками видны швы.
    const head = portrait.getContext('2d');
    head.clearRect(0,0,34,36);
    face(head,17,18,id,asleep,t);
    g.save();
    g.translate(cx,cy+lift);
    if (asleep) g.rotate(-.25*(1-rising));
    g.imageSmoothingEnabled=false;
    g.drawImage(portrait,-34,-36,68,72);
    g.restore();
    // Лапки и тени.
    for (const d of [-1,1]) {
      const reach=child && d===1 && step!==1;
      const x=reach?cx+28:cx+3+d*8;
      const y=reach?111+lift:122;
      if(reach) for(let j=0;j<5;j++) oval(x-j*2,y+2*j,5,4,fur);
      oval(x,y+1,7,5,ink);
      oval(x,y,6,5,amber);
      oval(x,y-1,6,4,cream);
      for(const k of [-2,2])line(x+k,y+1,x+k,y+3,'#b96849');
    }
    if (pen) {
      line(child?116:110,134,144,97,butter);
      for(let i=0;i<11;i++) line(133+i,108-i,133+i,104-i,light);
      if(!child) {
        glow(110,134,18,'#ff9b35a9');
        glint(110,134,3+round(sin(t*4)),light);
      }
    }
    if (book) {
      box(152,118,52,15,ink);
      box(154,119,48,13,'#672441');
      box(155,123,45,6,'#bc794e');
      box(160,119,4,13,'#922b2d');
      box(185,119,4,13,'#922b2d');
      line(180,126,184,137,cherry);
      line(184,137,190,136,cherry);
      for(let j=0;j<4;j++) dot(176+j*2,121,brass);
      if(step>4) {
        g.save();
        g.globalAlpha=frame.fade ?? 1;
        box(0,0,218,174,'#07040b');
        g.restore();
      }
    }
    if (frame.dream) {
      // Дом в полусне. Тёплое окно остаётся единственным источником света.
      box(0,0,218,174,'#100a22c9');
      glow(109,86,44,'#7648975e');
      oval(109,110,40,4,'#100a22');
      box(87,79,45,32,'#160d28');
      box(121,61,6,16,'#160d28');
      for(let n=0;n<27;n++) box(109-n,55+n,1+n*2,2,'#160d28');
      line(82,81,109,54,'#986095');
      line(109,54,136,81,'#5e3a79');
      box(94,89,9,22,'#351933');
      dot(101,100,brass);
      glow(117,91,18,'#ff841f89');
      for(const x of [112,118]) for(const y of [86,92]) box(x,y,5,5,butter);
    }
    if (night) {
      box(0,0,218,174,'#0d071eaa');
      for(let i=0;i<4;i++) {
        const x=62+29*i, y=88+round(7*sin(i+t));
        oval(x,y,7,5,ink);
        for (const d of [-2,2]) box(x+d,y-1,1,2,butter);
      }
    }
  }

  let backdrop, portrait;
  function paint(canvas,t,frame={},skin='',complete=false) {
    if(!backdrop) {
      backdrop=plate(218,174);
      portrait=plate(34,36);
      library(backdrop.getContext('2d'));
    }
    const g=canvas.getContext('2d');
    g.save();
    if(canvas.width===116) g.translate(-49,-26);
    g.drawImage(backdrop,0,0);
    const { glint, dot }=NightEdit.createPixels(g);
    for(let j=1;j<=27;j++) {
      const x=18+(j*79)%182+round(2*sin(j+t/2)), y=13+(j*63%95)+round(3*sin(t*.4+j));
      if(j%5===1) glint(x,y,1,butter);
      else dot(x,y,sin(t*2+j)>.35?gold:'#8d4661');
    }
    desk(g,t,frame,skin,complete);
    g.restore();
  }
  return { paint };
})();
