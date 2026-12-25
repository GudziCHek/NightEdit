'use strict';

// Вставки между общими планами стола. Палитра и шаг пикселя — как у окна
// Библиотеки. Формат всех кадров 218 × 120, включая активные точки.
NightEdit.inserts = (() => {
  const { ink, butter, brass, light, garnet } = NightEdit.palette;
  const { round, sin, cos, abs } = Math;
  const wood='#803736', rim='#cf6c40', shadow='#391931', violet='#422050';

  function dream(g,t) {
    const {box,oval,line,dot,glow,glint}=NightEdit.createPixels(g);
    // Вечернее небо, два плана дальних елей и неровный берег тропы.
    const sky=['#231337','#2b1849','#372057','#492766','#64336e','#8f4875','#be626f'];
    sky.forEach((c,j)=>box(0,11*j,218,12,c));
    for (let j=0;j<90;j++) {
      const x=j*73%217,y=(j*j+13*j+9)%58;
      if(j%15===0) glint(x,y,1,butter);
      else dot(x,y,sin(j+t)>.38?'#ffcd97':'#a375b2');
    }
    glow(154,22,28,'#ffb55942');
    oval(154,22,9,9,butter);
    oval(150,19,8,9,sky[1]);
    for(const [x,y,w] of [[37,21,32],[44,23,11],[161,38,25],[172,36,22],[68,47,19]]) {
      box(x,y,w,1,'#b56384');box(x+7,y-2,round(w*.4),2,'#944677');
    }
    function pine(x,y,h,c) {
      box(x-1,y,3,h,c);
      for(let k=0;k<4;k++){
        const d=round(h*(.16+.04*k));
        for(let i=0;i<d;i++){
          const w=round(i*.65)+Number(i%4===0);
          box(x-w,y+i+round(k*h*.2),w*2+1,1,c);
        }
      }
    }
    for(let i=0;i<24;i++) pine(i*10,41+i*i%18,40,'#432553');
    box(0,73,218,47,'#382442');
    for(let i=0;i<18;i++) pine(i*13,29+i*13%32,61,'#2b193e');
    oval(111,94,83,15,'#62334e');
    oval(109,93,67,13,'#854153');
    for(let i=0;i<33;i++) {
      const x=99-round(5*sin(i/6))+round(i*.5);
      const w=7+round(i*i/41);
      box(x-w,88+i,2*w,1,['#bd6652','#994751','#b75550'][i%3]);
      line(x-w+4,88+i,x-w+round(w*1.1),88+i,'#cb7153');
      if(i%4===0) box(x+3,88+i,5,1,'#ee9459');
    }
    // Кладка и мансарда. Свет виден лишь за одним окном.
    box(72,54,76,37,ink);
    box(75,57,69,32,'#7d4149');
    for(let i=0;i<40;i++) box(76+i*17%63,61+i*i%26,4,2,i%2?'#a5564d':'#673045');
    box(121,25,11,30,shadow);
    box(123,25,3,19,'#9b4a4b');
    box(119,24,15,4,'#592b43');box(119,23,15,1,rim);
    for(let j=0;j<4;j++) oval(125+round(4*sin(t*.4+j)),19-j*5,3+j,2,'#ac78a34a');
    for(let j=0;j<32;j++) {
      const x=93-round(j*.83),w=38+round(j*1.63);
      box(x,29+j,w,2,'#321739');
      box(x+1,28+j,w-2,1,j%5===4?'#5c3152':'#4a254b');
      for(let a=4+j%3;a<w-3;a+=8) dot(x+a,28+j,'#814159');
    }
    box(90,27,42,2,'#bd6255');
    for(const x of [76,108,140]) box(x,61,3,28,shadow);
    for(let j=0;j<29;j++) {
      box(96-j,33+j,2*j+1,1,'#a45649');
      for (const d of [-1,1]) {
        box(95+d*j,31+j,3,4,shadow);
        box(95+d*j,31+j,3,1,d<0?'#f69059':'#ac5551');
      }
    }
    box(92,47,9,10,shadow);box(93,48,7,8,'#49244a');
    glint(96,52,2,'#d58052');
    box(84,64,23,27,shadow);
    box(87,66,17,24,'#572133');
    for(let j=0;j<4;j++) box(88+4*j,67,3,23,'#713238');
    box(103,67,1,23,brass);
    box(87,89,18,1,'#ffd175');dot(100,79,butter);
    for(let j=0;j<3;j++) box(84-3*j,90+2*j,24+6*j,2,j%2?'#713440':'#ab5146');
    box(114,61,23,22,shadow);
    box(116,63,19,17,'#eb833d');
    for(const x of [117,126])for(const y of [64,72]) {
      box(x,y,8,7,butter);box(x+2,y,5,7,light);
    }
    box(114,80,24,2,'#ec904e');
    glow(125,71,31+round(sin(t)),'#ff831689');glow(103,90,13,'#fa842352');
    for(const x of [14,39,174,203]) pine(x,x===39||x===174?28:3,105,ink);
    for(let i=0;i<27;i++) {
      const x=i<13?i*6:218-(i-13)*5;
      const y=95+i*7%14;
      oval(x,y,9,8,'#22132f');
      line(x-3,y-5,x+1,y-7,'#673253');
    }
    for (const s of [-1,1]) {
      const x=s<0?71:145;
      for(const y of [100,109]) line(x,y,x+51*s,y+8,'#82404c');
      for(let j=0;j<5;j++) {
        const a=x+s*13*j,b=94+2*j;
        box(a-3,b,7,21,ink);box(a-2,b,5,14,'#5d2e43');box(a-3,b,7,2,rim);
      }
    }
    for(let j=0;j<26;j++) dot(36+j*7%156,95+round(sin(j+t)*2)+j*j%19,j%4?brass:butter);
  }

  function table(g) {
    const {box,line,dot,glow}=NightEdit.createPixels(g);
    box(0,0,218,120,'#562236');
    for(let y=0;y<120;y+=16) {
      box(0,y,218,2,shadow);box(0,y+2,218,1,'#9e4440');
      for(let a=0;a<15;a++) {
        const x=(a*17+y*3)%218, row=y+4+(a*a+y)%11;
        line(x,row,x+a%8+3,row,a%2?'#78333c':'#622438');
        dot(x-2,row,rim);
      }
    }
    glow(45,28,112,'#fa79133a');
  }

  function quill(g,x,y,w) {
    const {box,line,dot}=NightEdit.createPixels(g);
    for(let i=6;i<w;i++){
      const n=round(sin((i-6)*Math.PI/(w-6))*w*.19);
      const gap=i%9===1?2:0;
      box(x+i-n,y-i,n,1,'#eba35c');
      box(x+i,y-i,Math.max(1,n+1-gap),1,i%7===2?butter:light);
      dot(x+i+1,y-i,brass);
    }
    line(x,y,x+w,y-w,light);
    line(x,y,x+3,y-3,ink);
  }

  function letter(g,t,frame) {
    table(g);
    const {box,dot,glow,glint,oval,line}=NightEdit.createPixels(g);
    const child=frame.child;
    // Расплывшиеся чернила на настоящей бумаге. У каждого штриха есть тень и след.
    box(35,21,153,87,'#35142c');
    for(let i=0;i<151;i++) {
      const top=14+round(2*sin(i*.08)),h=82+(i%21===1?1:0);
      box(33+i,top,1,h+5,'#b5633e');
      box(33+i,top,1,h+2,'#f9b561');
      box(33+i,top,1,h,i%31===3?'#ffd790':'#ffdf99');
      dot(33+i,top,light);
    }
    for(let j=0;j<37;j++) dot(40+j*7%139,18+j*j%77,'#eab16e');
    for(const x of [41,175])for(const y of [24,88]) {
      glint(x,y,2,brass);
      line(x+(x<60?4:-4),y,x+(x<60?10:-10),y,brass);
    }
    for(const [x,y,w] of [[64,32,51],[57,53,79],[66,75,60]]) {
      for(let i=0;i<w;i++) {
        const a=round(2*sin(i*.67)+sin(i*1.6));
        if(i%15<12) box(x+i,y+a,1,i%9?2:4,'#96463d');
        if(i%17===3) line(x+i,y+1,x+i+2,y-5,wood);
      }
      if(!child){
        line(x-3,y+1,x+w+3,y-2,violet);
        line(x-3,y,x+w+4,y-3,ink);
      }
    }
    if(child) {
      for (let i=0;i<34;i++) {
        const y=95-round(i*.47);
        box(i,y-13,1,29,ink);box(i,y-12,1,26,i<18?'#a95b54':'#f1a365');
        if(i===9 || i===12)box(i,y-12,1,26,'#7b3644');
      }
      oval(27,82,18,16,ink);oval(27,81,17,15,'#d57b50');oval(27,79,16,13,'#ffe7b0');
      line(37,71,33,74,'#b86947');line(42,78,38,79,'#b86947');
      quill(g,132,76,61);
      if(frame.dotted) oval(132,76,2,2,ink);
      else {glow(132,76,13,'#ff9927a6');glint(132,76,3+round(sin(5*t)),light);}
      return;
    }
    for (const [k,x,y] of [[0,127,33],[1,84,55],[2,143,77]]) {
      const a=round(sin(t*1.75+k)),b=round(2*sin(t*1.2+k));
      const cx=x+b;
      oval(x,y+6,16,3,'#da885b');
      oval(x,y+5,14,3,'#622855');
      line(x-19,y+1,cx+8,y+5,ink);
      for(let i=0;i<4;i++)oval(cx-8+5*i,y+4+i%2,3,2,ink);
      oval(cx,y-1+a,10,8,ink);oval(cx,y-2+a,9,7,'#60318c');
      oval(cx,y-1+a,8,6,'#a350b9');oval(cx,y+a,8,6,'#291436');
      line(cx-6,y-6+a,cx-3,y-8+a,'#f78ed6');
      for(const d of [-1,1]) {
        box(cx+d*3-1,y+a-2,2,4,light);
        dot(cx+d*10,y+6,'#cf60c3');
        oval(cx+d*17,y+3,1,1,violet);
      }
    }
  }

  function push(g,t,frame,candle) {
    const {box,oval,line,dot,glow,glint}=NightEdit.createPixels(g);
    box(0,0,218,120,'#190d29a3');
    box(0,86,218,34,'#35142e');
    for(let i=0;i<4;i++) {
      box(0,90+9*i,218,2,'#221530');
      box(0,92+9*i,218,1,'#763144');
    }
    for(let j=0;j<20;j++)box(j*19%218,94+j*7%25,3+j%7,1,'#52243b');
    glow(163,81,62,'#ff63283a');
    box(168,55,50,53,shadow);box(171,56,47,51,wood);box(174,65,41,38,'#531b33');
    box(162,50,56,10,ink);box(163,49,55,7,wood);box(163,49,55,2,rim);
    candle(g,183,45,20,t,true);candle(g,209,46,9,t,true);
    const x=89+frame.pull*10, lean=frame.pull===1?2:0;
    oval(x,105,73,4,'#200f24');
    // Гнутые ножки, резная поперечина и спинка второго стула в профиль.
    for(const dx of [0,30,7,39]) {
      const px=x+dx, y=dx%2===0 ? 105:99;
      box(px,72,6,y-71,ink);box(px+1,73,4,y-72,wood);
      box(px+1,73,1,y-73,rim);
      box(px,y-3,6,2,brass);
    }
    for(const i of [0,7])for(let y=21;y<=70;y++){
      const a=x-9+round((y-21)*.19)+i;
      box(a,y,6,1,shadow);box(a+1,y,4,1,i?'#6c2935':wood);
      dot(a+1,y,rim);
    }
    box(x-11,19,17,7,shadow);box(x-10,19,15,4,wood);box(x-9,19,12,1,brass);
    oval(x-7,18,3,3,brass);box(x-8,16,2,2,butter);
    for(let i=0;i<7;i++)box(x+7-i,63+i,40,1,i===0?rim:wood);
    box(x-1,70,44,7,shadow);box(x,70,42,5,wood);box(x,70,42,1,rim);
    if(frame.pull===1)glint(x-4,103,2,butter);
    const a=x-31+lean,b=64-round(sin(t*4));
    // Последовательность поз. Лапки остаются на спинке во время обоих рывков.
    const fur='#ae5b55',shade='#71394c',cream='#ffe6bc';
    for(const border of [true,false])for(let i=0;i<24;i++){
      const px=a-8-i,py=92-round(5*cos(i*.23))-round(i*.35);
      if(border)oval(px,py,4,4,ink);else oval(px,py,3,3,i>19?cream:i%9<5?shade:fur);
    }
    for(const dx of [-11-lean*2,4+lean]) {
      oval(a+dx,99,5,6,shade);oval(a+dx+2,103,5,2,cream);
    }
    oval(a-2,88,14,14,ink);oval(a-2,87,13,13,fur);
    oval(a+4,90,8,10,cream);
    for(let j=0;j<20;j++){
      const xx=a+9+j,yy=81-round(j*.62);
      oval(xx,yy,4,4,shade);oval(xx,yy-1,3,3,j>=15?cream:fur);
    }
    // Шарфик, две тёплые полоски и маленькая бахрома.
    for(let i=0;i<38;i++) {
      const yy=75+round(i*.56+2*sin(i*.2+t));
      box(a+2-i,yy,2,9,'#861d36');
      box(a+2-i,yy,2,6,i===29||i===32?butter:garnet);
      if(i===37) for(let d=0;d<6;d+=2)line(a-35,yy+d,a-39,yy+d+1,garnet);
    }
    oval(a,77,14,4,'#901839');oval(a,76,14,3,garnet);
    for (const dx of [-12,3])for(let j=0;j<13;j++){
      box(a+dx,b-19+j,2+j,1,ink);
      if(j>2)box(a+dx+1,b-19+j,j-1,1,j<7?'#d88167':fur);
    }
    oval(a,b,15,11,ink);oval(a,b,14,10,fur);
    for(let i=0;i<3;i++)line(a-6+5*i,b-9,a-4+5*i,b-5,shade);
    oval(a+9,b+4,10,6,cream);oval(a+8,b,6,6,cream);
    box(a+9,b-3,3,5,ink);box(a+11,b-1,1,2,'#55dace');
    box(a+17,b+1,3,2,ink);line(a+11,b+4,a+22,b+3,cream);
    for (const d of [-3,2])line(a-21,b-4+d,a-24,b-5+d,light);
  }

  function emptySeat(g,t,frame,skin,chair,candle) {
    const {box,oval,line,dot,glint,glow}=NightEdit.createPixels(g);
    const [fur,shade,cream,amber,cloth,fold]=skin;
    box(0,0,218,120,'#25113266');
    g.save();
    g.translate(128,18);
    g.scale(2,2);
    g.translate(-164,-84);
    chair(g,164,false,t);
    g.restore();
    // Стол от края до края, свет на спинке и карточка, скользящая из книги.
    box(0,82,218,38,shadow);
    for(let y=84;y<120;y++)box(0,y,218,1,y%9===0?'#572030':wood);
    box(0,84,218,2,rim);
    candle(g,186,95,28,t,true);
    glow(152,29,43,'#ffb74c46');
    for(let i=0;i<8;i++){
      const x=111+((i*37+round(t*3))%52),y=20+round(4*sin(i+t));
      if(i%4) dot(x,y,butter);else glint(x,y,1,light);
    }
    const p=Math.min(1,frame.elapsed/730),x=87+round(p*24),y=89+round(10*p*p);
    box(x,y+2,49,15,shadow);box(x,y,49,15,butter);box(x,y,49,13,'#ffe5a7');
    for(const dx of [5,17,31])for(let i=0;i<9;i++)box(x+dx+i,y+6+round(sin(i*1.7)),1,2,'#9f4b39');
    dot(x+42,y+8,wood);
    for(let i=0;i<54;i++) {
      const by=81+round(i*.19);
      box(56+i,by,1,33,ink);box(56+i,by,1,30,'#a64433');
      box(56+i,by,1,27,brass);box(56+i,by,1,24,butter);
      box(56+i,by,1,21,light);
      if(i%10>1)for(let k=0;k<4;k++)dot(56+i,by+5+3*k,brass);
    }
    // Котик виден из-за плеча, силуэт и одежда зависят от выбранного облика.
    oval(32,109,47,37,ink);oval(32,109,46,35,fold);oval(34,107,39,33,cloth);
    glint(62,101,4,butter);
    for(const a of [10,58])for(let i=0;i<34;i++){
      const xx=a-round(i/2);
      box(xx-1,12+i,i+3,1,ink);if(i>2)box(xx,12+i,i+1,1,shade);
      if(i>10)box(xx+4,12+i,i-6,1,fur);
    }
    oval(32,59,46,33,ink);oval(32,58,45,33,shade);
    oval(25,58,41,33,fur);oval(64,68,16,13,cream);oval(49,62,18,22,fur);
    for(const dx of [14,29,44])for(let i=0;i<17;i++)box(dx+round(i*.24),27+i,6-round(i/4),1,shade);
    line(72,68,91,66,cream);line(72,72,86,75,cream);
    if(frame.skin==='supreme'){
      box(13,16,43,13,brass);box(14,17,41,9,butter);
      for(const dx of [15,34,53])glint(dx,14,4,light);
      oval(34,23,3,3,garnet);
    }
  }

  function binding(g,t,frame) {
    table(g);
    const {box,oval,line,dot,glint,glow}=NightEdit.createPixels(g);
    box(0,0,218,34,'#1c102cc9');box(0,101,218,19,'#2b122a');box(0,101,218,2,'#a74638');
    oval(141,90,61,6,'#361029');
    box(92,75,95,16,ink);box(93,77,92,12,'#722039');
    box(102,74,81,12,'#aa6548');box(107,75,76,8,'#de9359');
    for(let y=76;y<85;y+=3)line(110+y%7,y,179,y,'#b26a4e');
    for(let i=0;i<43;i++){
      const x=105-round(.33*i),y=33+i;
      box(x-2,y,98,1,ink);box(x,y,94,1,'#84203d');box(x+1,y,4,1,'#b84337');
      if(i>2&&i<40)box(x+8,y,82,1,brass);
      if(i>3&&i<39)box(x+9,y,80,1,'#5e1b36');
      if(i%11<3)box(x+1,y,6,1,brass);
    }
    box(91,74,96,3,'#b1403a');
    for(const x of [105,169]){
      box(x,73,9,5,brass);box(x+1,74,7,1,butter);box(x,86,9,3,brass);
    }
    for(let i=0;i<12;i++){
      const w=round((11-i)*.8);
      for(const d of [-1,1]){
        dot(147-w-round(i*.3)*d,54+i*d,brass);
        dot(147+w-round(i*.3)*d,54+i*d,brass);
      }
    }
    glint(147,53,4,butter);
    for(const [x,y] of [[115,39],[189,39],[105,69],[179,69]]) glint(x,y,2,brass);
    for(let i=0;i<21;i++)dot(115+(i*39)%60,42+i*i%24,'#8e3241');
    box(95,78,11,7,'#83223a');line(98,78,98,84,brass);
    box(130,87,9,3,'#451028');
    glow(101,65,38,'#ff8b195d');glint(102,65,2,light);
    // Нитка идёт из-под обложки через кромку стола.
    for(let j=0;j<40;j++) dot(127+round(2*sin(j/6)-j*.13),78+j,j<28?butter:'#e88a69');
    // Затылок Котёнка на переднем плане.
    for(const x of [22,62]) for(let i=0;i<22;i++) {
      box(x-round(i*.5),49+i,i+2,2,ink);
      if(i>3) box(x-round(i*.5)+1,49+i,i,2,'#874453');
    }
    oval(44,88,39,30,ink);oval(44,88,37,29,'#84404d');
    oval(40,89,38,28,'#5b2b45');
    for(const x of [31,43,55])box(x,61,5,13,'#43203b');
    oval(42,114,37,9,'#921832');oval(42,111,35,6,'#c1263f');
    line(74,87,85,86,brass);line(75,90,86,92,brass);
    box(0,0,218,120,'#0c081e44');
    if(frame.fade) {
      g.save();g.globalAlpha=frame.fade;
      box(0,0,218,120,'#090611');g.restore();
    }
  }

  return {dream,letter,push,binding,quill,emptySeat};
})();
