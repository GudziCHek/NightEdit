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
        const left=x+d+round((sin(t*1.6)+.45*sin(t*2.7+y*.34))*Math.max(0,y-96)/13);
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

  function volume(g) {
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
  }

  // Две страницы перелистываются с небольшим сдвигом. Свободный край
  // изгибается вслед за корешком, в середине оборота видна складка.
  function leaves(g,turn) {
    if(!turn || turn>=1) return;
    const {box,dot}=NightEdit.createPixels(g);
    for (const p of [turn/.79,(turn-.21)/.79]) {
      if(p<=0 || p>=1) continue;
      const arc=Math.PI*p, bend=sin(arc);
      let u=110, lift=0;
      for (let j=0;j<38;j++) {
        const x=round(u), y=122+round(j*j/350-lift);
        const a=arc+.78*bend*(j/18.5-1);
        const front=cos(a)>0;
        box(x,y,1,17,front?light:'#ffe196');
        dot(x,y-1,'#b8613f');
        dot(x,y,front?'#fffada':'#ffc667');
        if(j===37) box(x,y,1,17,'#d57f48');
        dot(x,y+17,'#cc7643');
        if(j>6 && j<28 && j%5) for (const dy of [6,9,12]) dot(x,y+dy,'#d6995c');
        u+=cos(a);
        lift+=.79*sin(a);
      }
    }
  }

  function desk(g,t,frame,skin,complete) {
    const { box, dot, oval, line, glow, glint } = NightEdit.createPixels(g);
    const { child, step=0, rising=0, turn=0, pen=false } = frame;
    const lift = round(sin(t*2)*.7);
    const asleep = !child && !step && rising<.6;
    const lower = step ? 0 : 9-round(rising*9);
    const id=child?'kitten':skin || 'ginger';
    const [fur,shade,cream,amber,cloth,fold] = skins[id];
    if(!child) chair(g,164,complete,t);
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
    if (child) {
      candle(g,148,130,9,t,step>=1);
      if(step===0) {
        glow(148,117,11,'#ffb8494f');
        glint(154,115,1+round(.6+.6*sin(4*t)),butter);
      }
    }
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
    if (child || step!==1) {
      box(card-10,132,21,8,'#482034');
      box(card-10,131,21,8,'#ffdf95');
    }
    if (child || step>=2) {
      for (const x of [-7,-2,3]) box(card+x,134,3,2,'#ab6544');
      if (step>=2 && !child) dot(card+7,135,ink);
      if (child && step===1) {
        oval(card+9,136,2,2,ink);
        dot(card+8,135,'#a05893');
      }
    } else if(!step) {
      oval(card,135,2,2,ink);
      dot(card+1,134,t%5<.4?light:'#ad69b4');
    }
    const cx=child?105:101, cy=child?101:91+lower;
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
      volume(g);
    }
    // Собираем голову на отдельной сетке, иначе после поворота между точками видны швы.
    const head = portrait.getContext('2d');
    head.clearRect(0,0,34,36);
    face(head,17,18,id,asleep,t);
    g.save();
    g.translate(cx,cy+lift);
    if (!child && !step) g.rotate(-.25*(1-rising));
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
    leaves(g,turn);
    if (pen) {
      const px=134+round(turn*12),py=134-round(turn*14);
      NightEdit.inserts.quill(g,px,py,33);
      glow(px,py,15,'#ff9b35a9');
      glint(px,py,3+round(sin(t*4)),light);
      for(let j=0;j<6;j++)dot(px+round(6*sin(j*5+t)),py-1-round((j*4+t*6)%15),butter);
    }
    if (frame.rising || turn) {
      glow(110,131,12+round(22*turn),'#ffb52e6f');
      for(let i=0;i<12*turn;i++)glint(110+round(sin(i)*27),132-round((t*15+i*29)%28),1,butter);
    }
  }

  function loading(canvas,t) {
    const g=canvas.getContext('2d');
    const {glow,glint}=NightEdit.createPixels(g);
    g.clearRect(0,0,canvas.width,canvas.height);
    g.save();
    g.translate(-46,-84);
    glow(110,123,39,'#ffb13b46');
    volume(g);
    leaves(g,(t*.78)%1);
    for(let i=0;i<19;i++) {
      const x=110+round(sin(29*i)*52),y=138-round((i*37+t*12)%50);
      glint(x,y,i%4===0?1:0,i%3?brass:butter);
    }
    g.restore();
  }

  let backdrop, portrait, tabletop;
  function paint(canvas,t,frame={},skin='',complete=false) {
    if(!backdrop) {
      backdrop=plate(218,174);
      portrait=plate(34,36);
      tabletop=plate(218,174);
      library(backdrop.getContext('2d'));
    }
    const shots=NightEdit.inserts, dest=canvas.getContext('2d');
    if(frame.dream) return shots.dream(dest,t);
    if(frame.night || (frame.child && frame.step===2)) return shots.letter(dest,t,frame);
    if(frame.child && frame.step>=4) return shots.binding(dest,t,frame);
    if(!frame.child && frame.step===2) {
      dest.drawImage(backdrop,0,-12);
      return shots.emptySeat(dest,t,{...frame,skin},skins[skin] || skins.ginger,chair,candle);
    }
    if(frame.child && frame.step===3) {
      dest.drawImage(backdrop,0,-18);
      return shots.push(dest,t,frame,candle);
    }
    const g=tabletop.getContext('2d');
    g.drawImage(backdrop,0,0);
    const { glint, dot }=NightEdit.createPixels(g);
    for(let j=1;j<=27;j++) {
      const x=18+(j*79)%182+round(2*sin(j+t/2)), y=13+(j*63%95)+round(3*sin(t*.4+j));
      if(j%5===1) glint(x,y,1,butter);
      else dot(x,y,sin(t*2+j)>.35?gold:'#8d4661');
    }
    desk(g,t,frame,skin,complete);
    dest.imageSmoothingEnabled=false;
    if(canvas.width===116) dest.drawImage(tabletop,-49,-26);
    else if (canvas.height===174) dest.drawImage(tabletop,0,0);
    else dest.drawImage(tabletop,0,-42);
  }
  // Портрет на полях. Та же мордочка, что в меню, в рамке 64×50.
  function bust(canvas,skin,mood,t=0){
    const g=canvas.getContext('2d');
    const {box,glint,line,glow,oval,dot}=NightEdit.createPixels(g);
    const id=skin||'ginger', [fur,shade,cream,amber,cloth,fold]=skins[id];
    const last=mood==='last', alert=mood==='alert', down=mood==='lost', won=mood==='won';
    const x=32, y=25+(down?4:alert?2:0)+round(sin(t*(last?3.7:1.9))*.6);
    box(0,0,64,50,'#22132b');
    oval(32,23,19,24,'#8e483e');oval(32,23,18,23,'#261452');
    for(let i=0;i<22;i++)dot(15+(i*29)%34,(i*13)%26,'#875589');
    oval(32,5,4,4,butter);oval(30,4,4,4,'#261452');
    for(let i=0;i<7;i++)box(15+i*5,13+i%4,5,13,'#160e2b');
    for(const d of [-1,1]){
      const shelf=d<0?0:50;
      for(let j=0;j<3;j++){
        for(let i=0;i<4;i++){
          const l=shelf+4*i, c=j*14+2;
          box(l,c,3,11,['#79394b','#a24542','#2e4d58','#765078'][(i+j)%4]);
          box(l,c+2,3,1,brass);
        }
        box(shelf,j*14+13,14,2,'#9b5543');
      }
      box(x+d*16,13,1,25,ink);
      glint(x+d*13,9,1,light);
    }
    glow(32,35,30,last?'#ef441756':'#ffb35a45');
    box(0,41,64,9,'#803731');box(0,44,64,1,'#c96f41');
    for(let i=0;i<=12;i++){
      const a=i/12;
      const cy=39-round(a*(10+sin(t*2)*3));
      const cx=42+round(10*sin(a*2));
      oval(cx,cy,4,4,ink);oval(cx,cy,3,3,i>10?cream:i%5>2?shade:fur);
    }
    oval(x,38,12,8,ink);oval(x,38,11,7,cloth);
    line(23,36,32,41,fold);line(32,41,40,36,fold);
    glint(32,39,2,butter);
    face(g,x,y,id,down || won,t);
    if(last || alert || down){
      for(const d of [-1,1]){
        if(!down)line(x+d*4,y-(last?1:3),x+d*8,y-(last?3:1),plum);
        box(x+2*d,y+5,1,2,cream);
      }
      box(x-1,y+6,3,1,plum);box(x,y+5,1,1,cream);
    }
    if(last)glint(49,16,2+round(sin(t*4)),cherry);
    if(down)dot(x+6,y+3,'#9edeff');
    for(const d of [-1,1]){
      const a=d<0?17:33;
      box(a-1,43,17,7,ink);box(a,43,15,6,butter);
      box(a,43,15,4,light);line(a+3,45,a+11,45,brass);
      oval(x+d*8,42,4,3,ink);oval(x+d*8,41,4,3,cream);
      for(const j of [-1,1])dot(x+d*8+j,43,amber);
      if(won)glint(x+18*d,22+round(sin(t)*2),2,butter);
    }
    candle(g,8,44,12,t,!down);
    box(52,41,9,7,ink);box(53,42,7,4,'#683589');
    glint(56,44,1,butter);line(56,41,62,31,light);
  }
  return { paint, loading, bust };
})();
